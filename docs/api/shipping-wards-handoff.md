# Bàn giao: chọn Phường/Xã theo 34 tỉnh (Vũ Huy, 13/12/2026)

Phản hồi của leader: "giữ 34 tỉnh, bỏ quận, thêm phường xã và cho chọn được". Vũ Huy làm phần dữ liệu, SQL, API và module chọn phường/xã. Form thanh toán thuộc Quyên, sổ địa chỉ thuộc Quang. Vũ Huy **không sửa** các tệp của hai bạn; phần cần đổi ở đó được gửi dưới dạng bản vá đề xuất (mục 4).

## 1. Dữ liệu

- Nguồn: Cục Thống kê, `https://danhmuchanhchinh.nso.gov.vn/DMDVHC.asmx` (`DanhMucTinh`, `DanhMucPhuongXa`, DenNgay 13/12/2026). Phiên bản `NSO-2026-12-13`.
- Gồm 34 tỉnh/thành (25 tỉnh, 9 thành phố trung ương) và 3.321 đơn vị cấp xã (709 phường, 2.599 xã, 13 đặc khu).
- Mã tỉnh có 2 chữ số, mã xã 5 chữ số. Mã luôn là **chuỗi**, giữ số 0 đầu (ví dụ `"00004"` là Phường Ba Đình, Hà Nội).
- Không còn cấp quận/huyện. Cột `district` được giữ lại cho đơn cũ.

## 2. SQL (migration 025)

Chạy theo thứ tự, trên database đã có baseline và `seed.sql` (34 tỉnh, vùng Z1/Z2/Z3):

1. `backend/database/migrations/025-administrative-wards.sql`: cấu trúc (`dbo.wards`, `provinces.official_name`/`unit_type`, `orders.ward_code`).
2. `backend/database/migrations/025-administrative-wards-seed.sql`: 3.321 phường/xã/đặc khu và tên chính thức 34 tỉnh. Chạy lại không nhân đôi dữ liệu.
3. `backend/database/migrations/025-administrative-wards-verify.sql`: chỉ đọc, mong đợi mọi dòng `problem_rows = 0`.

Tệp là UTF-8 không BOM; chạy bằng sqlcmd phải thêm `-f 65001`. Đọc sai bảng mã thì script dừng trước khi ghi (mã 52500/52510/52520). Phải chạy **trước** khi triển khai bản vá checkout của Quyên. Chỉ Huy leader chạy trên Azure. Mục 025 trong `backend/database/migrations/README.md` (đang chờ leader xác nhận) có thêm kết quả chạy local.

## 3. API và module của Vũ Huy

`GET /api/shipping/wards?province_code=79`: công khai, chỉ đọc, `Cache-Control: max-age=3600`.

```json
{ "success": true, "data": { "province_code": "79", "province_name": "TP. Hồ Chí Minh",
  "items": [{ "ward_code": "26740", "name": "Phường Sài Gòn", "unit_type": "Phường" }] } }
```

| Lỗi | Khi nào |
|---|---|
| 400 `PROVINCE_REQUIRED` / `PROVINCE_INVALID` | Thiếu mã tỉnh, hoặc mã không phải 2 chữ số |
| 404 `PROVINCE_NOT_FOUND` | Mã tỉnh không có trong `provinces` |

**`resolveWard({ provinceCode, wardCode }, transaction)`** (`backend/src/services/shipping/ward.service.js`) dùng trong transaction tạo đơn hoặc lưu địa chỉ.

- Trả về `{ province_code, ward_code, ward_name, unit_type }`. `ward_name` là tên chính thức đọc từ database, không lấy từ trình duyệt.
- Lỗi 400 `WARD_REQUIRED` hoặc `WARD_INVALID`: thiếu mã, hoặc mã sai định dạng (kiểu số cũng bị từ chối vì làm mất số 0 đầu).
- Lỗi 400 `WARD_NOT_FOUND`: mã không tồn tại hoặc đã ngừng dùng.
- Lỗi 400 `WARD_PROVINCE_MISMATCH`: xã không thuộc tỉnh đã chọn.

**`mountWardSelect({ province, ward, search, status })`** (`js/shipping/ward-select.js`):

- Ô phường/xã bị khóa khi chưa chọn tỉnh. Khi đổi tỉnh, lựa chọn cũ bị xóa.
- Có trạng thái đang tải, rỗng và lỗi (lỗi kèm nút Thử lại).
- Tìm nhanh theo tên, không phân biệt dấu. Danh sách đã tải được lưu tạm theo tỉnh.
- Bỏ qua phản hồi chậm của tỉnh cũ.
- Các hàm trả về: `error()`, `selected()`, `select(code)`, `selectByName(name)` (chỉ chọn khi khớp đúng một tên trong tỉnh), `ready`.
- Ô bị khóa (`disabled`) không nằm trong FormData và không được trình duyệt kiểm tra `required`. Vì vậy form phải gọi `error()` trước khi gửi.

## 4. Bản vá đề xuất cho Quyên (chưa áp dụng)

Tệp: `QUYEN_checkout_ward_select.patch` nằm trong gói bàn giao. Áp dụng từ gốc repo bằng `git apply --check` rồi `git apply`.

| Tệp | Thay đổi |
|---|---|
| `checkout.html`, `css/checkout.css` | Bỏ ô Quận/Huyện. Ô nhập tay Phường/Xã thành `<select name="ward_code">`, thêm ô tìm nhanh và dòng trạng thái |
| `js/checkout/address.js` | Bắt buộc `ward_code` gồm 5 chữ số; bỏ `district`/`ward` nhập tay |
| `js/checkout/page.js` | Gắn `mountWardSelect`. Địa chỉ đã lưu chỉ được chọn sẵn khi khớp mã hoặc đúng tên, không thì nhắc khách chọn lại. Kiểm tra `error()` khi gửi |
| `checkout.validator.js` | Đọc `ward_code` (lỗi trả `ORDER_ADDRESS_INVALID`) |
| `checkout.service.js` | Gọi `resolveWard` trong transaction tạo đơn; lưu `ward` bằng tên chính thức và `wardCode` |
| `order.model.js` | INSERT/SELECT thêm `ward_code` |
| `tests/checkout.test.js`, `tests/cart-ui.test.js` | Đổi dữ liệu thử từ phường nhập tay sang mã. Thêm test: xã khác tỉnh, mã không tồn tại, lưu tên chính thức |

Bản vá được kiểm thử trên **bản sao** `main` `7a6151a` + gói này (kịch bản tham khảo 4 trong `KET_QUA_KIEM_THU_UPLOAD.txt` của gói upload Vũ Huy). Toàn bộ là test mock, không chạy SQL thật.

Hành vi sau khi áp bản vá:

- Client cũ chỉ gửi `ward` dạng chữ sẽ bị từ chối với 400. Đây là chủ đích: phường/xã phải chọn từ danh mục.
- Phí giao vẫn chỉ tính theo `province_code`, không đổi Z1/Z2/Z3 hay ngưỡng 300.000đ.
- Đơn cũ vẫn hiển thị `ward`/`district` dạng chữ như trước (`js/checkout/result.js` không đổi).

## 5. Ghi chú cho Quang (sổ địa chỉ)

Lượt này không sửa sổ địa chỉ. Khi cập nhật, sổ địa chỉ có thể dùng chung `mountWardSelect`, `GET /api/shipping/wards` và `resolveWard`. Bảng `addresses` hiện chưa có cột `ward_code`; nếu cần thì thêm bằng một migration riêng (Quang chủ trì). Địa chỉ cũ chỉ lưu tên: checkout sẽ nhắc khách chọn lại khi tên không khớp danh mục mới.
