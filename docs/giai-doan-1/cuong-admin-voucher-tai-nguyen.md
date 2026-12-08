# Cường — Đầu vào giai đoạn 1

Trạng thái: đã điền đủ mục 1-5 (mục 5 đã chốt để Vanh, Quyên, Vũ Huy, Quang đối chiếu).

## 1. Voucher
Loại: GitHub · DL: 02/12 · Bàn giao: Quyên, Yến, Vũ Huy

Bảng mã/loại/giá trị/đơn tối thiểu/trần/thời gian/sản phẩm/lượt/giới hạn khách/cộng dồn. Ghi lúc giữ/trừ/hoàn lượt, áp dụng lên khoản nào và hủy đơn. Chưa duyệt số nào thì đánh dấu, không tự chốt.

**Kết quả cần điền:**

### Bảng trường dữ liệu (đề xuất)

| Tên trường | Nghĩa | Kiểu dự kiến | Bắt buộc | Kiểm tra | Ví dụ |
|---|---|---|---|---|---|
| code | Mã khách nhập | chuỗi | Có | Duy nhất, không phân biệt hoa thường | `MEMORIA10` |
| type | Loại giảm | percent / fixed | Có | Chỉ hai giá trị này | `percent` |
| value | Giá trị giảm | số | Có | > 0; percent ≤ 100 | `10` |
| min_order | Tiền hàng tối thiểu | số tiền | Không | ≥ 0 | `200000` |
| max_discount | Trần giảm (cho percent) | số tiền | Không | > 0 nếu có | `50000` |
| start_at / end_at | Thời gian hiệu lực | ngày giờ | Có | end_at > start_at | `01/12 - 31/12` |
| scope | Phạm vi áp dụng | all / theo sản phẩm | Có | Mã sản phẩm phải tồn tại (1-8) | `all` |
| usage_limit | Tổng lượt dùng | số nguyên | Không | ≥ 1 | `100` |
| per_user_limit | Lượt tối đa mỗi khách | số nguyên | Không | ≥ 1 | `1` |
| stackable | Cho cộng dồn | đúng/sai | Có | | `false` |
| status | Trạng thái | active / paused / expired | Có | | `active` |

### Quy tắc nghiệp vụ (đề xuất, cần Huy chốt)

| Nội dung | Đề xuất |
|---|---|
| Áp dụng lên khoản nào | Chỉ tiền hàng (sau phụ thu, trước phí giao hàng); không giảm phí giao hàng |
| Áp dụng cho combo | Có, combo được tính như SP8 (theo Quyên mục 3) |
| Cộng dồn | Không, mỗi đơn một voucher |
| Giữ lượt | Khi tạo đơn |
| Trừ lượt | COD: khi tạo đơn thành công. VNPay: khi thanh toán thành công |
| Trả lượt | Khi đơn bị hủy trước sản xuất hoặc hết hạn chờ thanh toán. Một lần VNPay thất bại, bị hủy tại cổng hoặc hết hạn vẫn giữ chỗ nếu đơn còn được thử lại. Lần thử lại dùng cùng lượt đã giữ của đơn. |
| Hủy sau khi vào sản xuất | Không được hủy đơn sau khi vào sản xuất (`in_production`), nên không phát sinh hoàn lượt voucher (theo Quyên mục 4.4) |
| Tính lại | Backend tính lại giảm giá khi checkout, không tin số từ giao diện |

**Cần chốt:** mức giảm và trần cụ thể.
## 2. Chức năng Admin
Loại: GitHub · DL: 02/12 · Bàn giao: Yến, Quang và chủ module

Bảng màn hình/thông tin/nút/điều kiện/quyền/API-người cung cấp. Đủ sản phẩm/tài nguyên/users/đơn/duyệt/payment/ship/voucher/review. Ghi duyệt phiên bản nào, yêu cầu sửa có lý do, duyệt lại và tải đúng file; dùng service của chủ module.

**Kết quả cần điền:**

| Màn hình | Thông tin hiển thị | Nút / thao tác | Điều kiện | Quyền | Chủ API (service) |
|---|---|---|---|---|---|
| Dashboard | Xem mục 3 — Định nghĩa chỉ số Dashboard | Lọc theo thời gian (hôm nay/7 ngày/30 ngày/tùy chọn) | — | Admin | Cường, nhận dữ liệu từ Quyên/Vũ Huy |
| Quản lý sản phẩm | Danh sách 8 sản phẩm: mã, tên, loại, khổ, giá, biến thể, trạng thái ẩn/hiện | Thêm/sửa/ẩn sản phẩm, sửa giá/biến thể | Không xóa sản phẩm đã có trong đơn, chỉ ẩn | Admin | Kim Anh |
| Quản lý tài nguyên Studio | Danh sách template/sticker/nền/font, preview, trạng thái dùng được | Thêm/sửa/gỡ tài nguyên | Gỡ tài nguyên đang dùng trong thiết kế đã lưu phải cảnh báo | Admin | Vanh + Cường |
| Quản lý người dùng | Danh sách tài khoản, email, vai trò, trạng thái khóa | Khóa/mở tài khoản | Không tự khóa chính mình | Admin | Quang |
| Quản lý đơn hàng | Danh sách đơn: mã đơn, khách, tổng tiền, trạng thái đơn/payment/ship, ngày tạo | Xem chi tiết, lọc theo trạng thái/ngày | Cập nhật trạng thái theo đúng luồng mục 5, không nhảy bước | Admin | Quyên |
| Chi tiết đơn | Dòng đơn, sản phẩm, biến thể, bản thiết kế, địa chỉ, lịch sử trạng thái | Hủy đơn (có lý do), xác nhận thu COD | Hủy khi đã sản xuất cần chính sách riêng (xem mục 1) | Admin | Quyên + Vũ Huy |
| Duyệt thiết kế | Ảnh thiết kế, phiên bản, đơn liên quan, trạng thái chờ duyệt | Duyệt / Yêu cầu sửa (nhập lý do) / Duyệt lại | Chỉ duyệt khi đủ điều kiện hoàn thiện | Admin | Vanh |
| Tải file in | Danh sách file in theo đơn đã duyệt | Tải file in | Chỉ tải đúng bản đã duyệt | Admin | Vanh |
| Thanh toán & vận chuyển | Trạng thái VNPay/COD, mã vận đơn, phí | Đánh dấu đã giao, ghi nhận giao thất bại | Không tự sửa số tiền thủ công, chỉ đọc | Admin | Vũ Huy |
| Quản lý voucher | Danh sách mã, loại, giá trị, lượt đã dùng/còn lại, trạng thái | Thêm/sửa/tắt voucher | Không xóa voucher đã dùng, chỉ tắt | Admin | Cường |
| Quản lý đánh giá | Danh sách review theo sản phẩm, khách, nội dung, trạng thái ẩn/hiện | Ẩn/hiện review vi phạm | Chỉ review của khách đã mua mới hiển thị công khai | Admin | Quang + Kim Anh |

**Quy trình duyệt thiết kế:**
1. Khách gửi thiết kế → trạng thái "chờ duyệt".
2. Admin xem → **Duyệt** (chuyển "đủ điều kiện sản xuất") hoặc **Yêu cầu sửa** (bắt buộc nhập lý do).
3. Khách sửa, gửi lại → "chờ duyệt lại".
4. Admin duyệt lại → chỉ bản mới nhất được duyệt mới cho tải file in.
5. File in luôn gắn đúng phiên bản thiết kế đã duyệt.

**Cần chốt/đợi input:** tên trạng thái đơn/thiết kế/payment/ship chính xác (chờ Quyên/Vanh/Vũ Huy, mục 5); quyền chi tiết theo vai trò (chờ Quang).
## 3. Định nghĩa chỉ số Dashboard
Loại: GitHub · DL: 02/12 · Bàn giao: Yến, Quyên, Vũ Huy

Mỗi chỉ số có công thức, nguồn, thời gian, trạng thái tính/loại. Tách giá trị đơn, tiền thu và Sandbox; không cộng toàn bộ trạng thái thành doanh thu.

**Kết quả cần điền:**

| Nhóm | Chỉ số | Công thức | Nguồn | Thời gian | Trạng thái tính / loại |
|---|---|---|---|---|---|
| Đơn hàng | Tổng số đơn | Đếm đơn tạo trong kỳ | đơn | Ngày/tuần/tháng | Gồm mọi trạng thái, hiển thị riêng số đơn hủy |
| | Đơn theo trạng thái | Đếm nhóm theo trạng thái đơn | đơn | Hiện tại | Biểu đồ cột |
| | Tỷ lệ hủy | Đơn hủy / tổng đơn | đơn | Theo kỳ | |
| Tiền | Giá trị đơn | Tổng tiền phải trả | đơn | Theo kỳ | Đơn chưa hủy; không gọi là doanh thu |
| | Tiền đã thu (VNPay) | Tổng payment thành công | payment | Theo kỳ | Loại trừ Sandbox |
| | Tiền COD đã thu | Tổng COD xác nhận thu | payment/ship | Theo kỳ | Chỉ sau khi xác nhận |
| | COD chờ thu | Tổng COD đã giao, chưa xác nhận | payment/ship | Theo kỳ | Hiển thị riêng |
| | Giao dịch Sandbox | Tổng VNPay Sandbox | payment | Theo kỳ | Tách riêng, không cộng vào tiền thu |
| | Tổng giảm giá | Tổng tiền voucher đã áp | đơn + voucher | Theo kỳ | Đơn chưa hủy |
| | Giá trị đơn trung bình | Giá trị đơn / số đơn | đơn | Theo kỳ | Đơn chưa hủy |
| Thiết kế | Chờ duyệt thiết kế | Đếm thiết kế chờ duyệt | thiết kế | Hiện tại | Chờ Vanh |
| | Đang yêu cầu sửa | Đếm thiết kế đã yêu cầu sửa, chưa gửi lại | thiết kế | Hiện tại | Chờ Vanh |
| | Sẵn sàng sản xuất | Đơn đủ điều kiện, file in đúng bản duyệt | đơn + thiết kế | Hiện tại | Phân biệt "đủ điều kiện" với "đã thu tiền" |
| Giao hàng | Chờ giao / đang giao / giao thất bại | Đếm theo trạng thái ship | ship | Hiện tại | Chờ Vũ Huy |
| Sản phẩm | Bán chạy | Tổng số lượng theo sản phẩm | dòng đơn | Theo kỳ | Đơn chưa hủy; combo tính theo thành phần hay cả combo cần chốt |
| | Tỷ lệ đơn có QR | Đơn có sản phẩm 7 / tổng đơn | dòng đơn | Theo kỳ | Tùy chọn |
| Voucher | Lượt dùng | Số lượt đã trừ theo mã | voucher | Theo kỳ | Không tính lượt đã hoàn |
| Khách | Khách mới | Tài khoản tạo trong kỳ | tài khoản | Theo kỳ | Chỉ role khách hàng |

Bộ lọc thời gian: hôm nay, 7 ngày, 30 ngày, tùy chọn — cố định mốc ngày (ngày tạo đơn hay ngày thanh toán) cho từng chỉ số.
## 4. Danh sách mẫu, sticker, nền và phông chữ
Loại: GitHub · DL: 02-03/12 · Bàn giao: Vanh, Kim Anh

Ngày 02 lập mã/tên/loại/sản phẩm/đường dẫn/nguồn/người chuẩn bị; ngày 03 đối chiếu định dạng/khổ/vùng theo Vanh. Tài nguyên thật có manifest/preview/cấu hình/nguồn giao 05/12 cho Studio 06; không dùng gallery thay mẫu chỉnh sửa.

**Kết quả cần điền:**

### Template (mẫu chỉnh sửa được)

| Mã | Tên | Sản phẩm áp dụng | Đường dẫn dự kiến | Nguồn | Người chuẩn bị |
|---|---|---|---|---|---|
| TPL-PS-01 | Photostrip cơ bản (không QR) | Sản phẩm 1 | `assets/studio/templates/ps-01.json` | Tự thiết kế | Cường |
| TPL-PS-02 | Photostrip chủ đề | Photostrip | `.../ps-02.json` | Tự thiết kế | Cường |
| TPL-QR-01 | Photostrip kèm vùng QR | Sản phẩm 7 | `.../qr-01.json` | Tự thiết kế, vùng QR bị khóa | Cường + Vanh |
| TPL-SB-01 | Scrapbook A5 một mặt | Scrapbook | `.../sb-01.json` | Tự thiết kế | Cường |
| TPL-FR-01 | Ảnh trong khung | Khung ảnh (thành phần combo) | `.../fr-01.json` | Tự thiết kế | Cường |

### Sticker, nền, phông

| Mã | Loại | Nội dung | Định dạng | Đường dẫn dự kiến | Nguồn |
|---|---|---|---|---|---|
| STK-01..n | Sticker | Trái tim, ngôi sao, hoa, chữ trang trí | PNG trong suốt / SVG | `assets/studio/stickers/` | Cần ghi giấy phép |
| BG-01..n | Nền | Màu trơn, họa tiết giấy, gradient | PNG/JPG đúng khổ in | `assets/studio/backgrounds/` | Cần ghi giấy phép |
| FNT-01..n | Phông | Phông có dấu tiếng Việt | WOFF2/TTF | `assets/studio/fonts/` | Google Fonts (ghi giấy phép) |

**Chưa thiếu:** khổ vật lý chính xác (chờ Vanh), mã sản phẩm 1-8 chuẩn (chờ Kim Anh), file thật (manifest/preview) — bàn giao 05/12.
## 5. Đối chiếu trạng thái trong Admin
Loại: GitHub · DL: 03/12 · Bàn giao: Yến, Quyên, Vanh, Vũ Huy, Huy

Nhận trạng thái đơn từ Quyên, thiết kế từ Vanh, payment/ship từ Vũ Huy, QR từ Huy. Tổng hợp cách hiển thị/nút mà không tạo quy trình khác. Gửi bảng hạn chế chức năng/dữ liệu cho Quang viết 2.4.2.

**Kết quả cần điền:**

### 5.1. Tổng hợp mã trạng thái theo 4 nhóm nghiệp vụ

| Nhóm trạng thái | Mã trạng thái | Ý nghĩa | Nguồn dữ liệu / Chủ nghiệp vụ |
| :--- | :--- | :--- | :--- |
| **Đơn hàng** | `awaiting_payment` | Chờ thanh toán (áp dụng cho đơn VNPay chưa xác thực `paid`) | Quyên (`quyen-gio-hang-don-hang.md`) |
| | `pending_review` | Chờ Admin duyệt thiết kế (COD mới tạo hoặc VNPay đã `paid`) | Quyên |
| | `needs_revision` | Có ít nhất 1 thiết kế trong đơn bị yêu cầu chỉnh sửa | Quyên |
| | `approved` | Toàn bộ thiết kế trong đơn đã được duyệt, chờ chuyển sản xuất | Quyên |
| | `in_production` | Đang sản xuất (đã bàn giao file in chuẩn; khách không được hủy) | Quyên |
| | `handed_over` | Đã bàn giao cho đơn vị vận chuyển | Quyên |
| | `completed` | Đơn hoàn tất | Quyên |
| | `cancelled` | Đơn đã hủy | Quyên |
| **Duyệt thiết kế** | *(Chưa vào luồng duyệt)* | Bản nháp/trong giỏ hoặc thuộc đơn VNPay đang `awaiting_payment` | Cường chốt (Vanh follow) |
| | `pending_review` | Đã vào hàng đợi chờ Admin kiểm duyệt | Cường chốt (Vanh follow) |
| | `needs_revision` | Admin yêu cầu khách sửa (bắt buộc có `admin_feedback`) | Cường chốt (Vanh follow) |
| | `approved` | Thiết kế đạt yêu cầu, được phép xuất/tải file in | Cường chốt (Vanh follow) |
| **Thanh toán đơn (`orders.payment_status`)** | `unpaid` | Chưa thanh toán (đơn VNPay chưa trả) | Vũ Huy (`vu-huy-thanh-toan-van-chuyen.md`) |
| | `paid` | Đã thanh toán thành công qua VNPay (IPN/Return hợp lệ) | Vũ Huy |
| | `cod_pending` | Đơn COD chưa thu tiền | Vũ Huy |
| | `cod_collected` | Đơn COD đã xác nhận thu đủ tiền | Vũ Huy |
| | `needs_review` | Giao dịch cần đối soát (ví dụ thanh toán về sau khi đơn đã hủy hoặc lệch số tiền) | Vũ Huy |
| | `refund_requested` | Đang yêu cầu / chờ xử lý hoàn tiền | Vũ Huy |
| | `refunded` | Đã hoàn tiền thực tế (có chứng từ/mã đối soát) | Vũ Huy |
| **Lần thanh toán (`payment_attempts`)** | `pending` | Đang chờ cổng VNPay phản hồi | Vũ Huy (`vu-huy-thanh-toan-van-chuyen.md`) |
| | `succeeded` | Lần giao dịch VNPay thành công | Vũ Huy |
| | `failed` | Giao dịch VNPay thất bại | Vũ Huy |
| | `cancelled` | Khách hủy giao dịch tại cổng VNPay | Vũ Huy |
| | `expired` | Quá hạn giao dịch VNPay | Vũ Huy |
| | `needs_review` | Giao dịch cần đối soát | Vũ Huy |
| **Vận chuyển** | `not_ready` | Chưa sẵn sàng giao (đang chờ duyệt/sản xuất) | Vũ Huy |
| | `ready_to_ship` | Đã sản xuất xong, sẵn sàng giao hàng | Vũ Huy |
| | `shipping` | Đang vận chuyển | Vũ Huy |
| | `delivered` | Giao thành công (không tự động chuyển `cod_pending` thành `cod_collected`) | Vũ Huy |
| | `delivery_failed` | Giao thất bại (ghi nhận lý do và lần giao) | Vũ Huy |
| | `returning` | Đang hoàn hàng (kích hoạt khi quy trình hoàn hàng được chốt) | Vũ Huy |
| | `returned` | Đã hoàn hàng về cửa hàng | Vũ Huy |
| **Trang kỷ niệm QR** | `draft` | Bản nháp chưa kích hoạt chia sẻ công khai | Huy (`huy-qr-trien-khai.md`) |
| | `active` | Đang mở chia sẻ công khai qua link/QR | Huy |
| | `disabled` | Đã tắt chia sẻ (do chủ trang tắt hoặc đơn bị hủy theo Q06-Q07) | Huy |

### 5.2. Quy tắc hiển thị và nút thao tác trong Admin

| Nhóm / Màn hình | Trạng thái đầu vào | Nút thao tác hiển thị trên Admin | Điều kiện & Quyền thực hiện (kiểm tra ở server) |
| :--- | :--- | :--- | :--- |
| **Danh sách chờ duyệt** | Đơn `awaiting_payment` | **Ẩn khỏi hàng đợi duyệt** (chỉ xem ở danh sách đơn) | Không cho Admin duyệt thiết kế khi đơn VNPay chưa `paid`. |
| **Duyệt thiết kế** | Dòng đơn / thành phần `pending_review` | **Duyệt (`approved`)** / **Yêu cầu sửa (`needs_revision`)** | Vai trò `Admin` (`requireRole('admin')`). Chọn `needs_revision` bắt buộc nhập `admin_feedback` khác rỗng; lưu `reviewed_by`, `reviewed_at`. |
| **Chuyển sản xuất & Tải file in** | Đơn `approved` (mọi thành phần đã `approved`) | **Tải file in PNG** / **Chuyển sang `in_production`** | Chỉ lấy `print_file_url` của đúng `version_id` đã `approved`. Với VNPay bắt buộc đã `paid`; với COD (`cod_pending`) không cần thu tiền trước. |
| **Vận chuyển** | Đơn `in_production` → `ready_to_ship` → `shipping` | **Cập nhật vận đơn & trạng thái giao** | Vai trò `Admin`. Nhập đơn vị vận chuyển, mã vận đơn, ghi nhận lý do nếu `delivery_failed`. |
| **Xác nhận thu COD** | Đơn COD và thanh toán `cod_pending` | **Xác nhận đã thu COD (`cod_collected`)** | **Admin được giao tác vụ thanh toán/đơn** (theo chốt quyền của Quang tại commit `0c7705d`). Bắt buộc nhập số tiền thực thu và căn cứ/mã đối soát; giao `delivered` không tự chuyển `cod_collected`. |
| **Hủy đơn & Hoàn tiền** | Trước `in_production` (hoặc theo Q11) | **Hủy đơn** / **Tạo yêu cầu hoàn tiền** / **Xác nhận đã hoàn** | `refund_requested` → `refunded` chỉ thực hiện khi có chứng từ/mã hoàn thực tế. |
| **Trang kỷ niệm QR (SP7)** | `draft` / `active` / `disabled` | **Chỉ xem trạng thái liên kết** (không có nút bật/tắt) | Admin không có thao tác bật/tắt QR thủ công ở bản đầu; quyền bật/tắt thuộc chủ trang hoặc tự khóa khi hủy đơn. |

### 5.3. Quy tắc bổ sung cho duyệt thiết kế & Combo SP8 (Cường chốt cho Vanh & Quyên)

* **Kích hoạt duyệt:** Dòng đơn chỉ chuyển sang `pending_review` khi đơn COD hợp lệ được tạo hoặc đơn VNPay đã nhận kết quả `paid`.
* **Phản hồi sửa lỗi (`admin_feedback`):** Bắt buộc nhập lý do khi chuyển sang `needs_revision`; xóa trống hoặc không bắt buộc khi `approved`. Studio của Vanh đọc trạng thái `needs_revision` và `admin_feedback` mới nhất để hiển thị cảnh báo lỗi cho khách; khách chỉ được gửi bản sửa mới khi dòng đơn ở trạng thái `needs_revision`.
* **Duyệt và sửa từng phần đối với Combo (SP8):** Admin duyệt độc lập từng thành phần (`design_id_1`, `design_id_2` trong `combo_group_id`). Nếu chỉ 1 thành phần bị đánh `needs_revision`, thành phần còn lại giữ nguyên `approved` và khóa chỉnh sửa; đơn chỉ chuyển sang `approved` khi cả 2 thành phần đều đạt.

### 5.4. Bảng hạn chế chức năng/dữ liệu bàn giao Quang viết mục 2.4.2

| Hạng mục | Hiện trạng bản nền (`e2ed963`) | Ảnh hưởng & Hướng khắc phục ở phiên bản mới |
| :--- | :--- | :--- |
| **Xác thực & phân quyền** | Chưa có tài khoản, đăng nhập hay phân vai Admin/Customer. | Xây dựng auth/role middleware trên SQL Server; kiểm tra quyền sở hữu và vai trò tại API. |
| **Lưu trữ dữ liệu nghiệp vụ** | Sản phẩm đọc từ mảng JS (`window.products`); giỏ hàng lưu `localStorage`. | Chuyển toàn bộ dữ liệu sản phẩm, giỏ, thiết kế, đơn, thanh toán sang SQL Server qua `mssql`. |
| **Công cụ cá nhân hóa & QR** | Chưa có Photobooth, Custom Studio, quản lý phiên bản và trang kỷ niệm QR. | Xây Photobooth + Studio Konva.js, quản lý `version_id` bất biến và luồng trang QR cho SP7. |
| **Đặt hàng, thanh toán & Admin** | Chưa có checkout, VNPay/COD, vận chuyển, voucher và khu vực quản trị. | Xây checkout tính tiền ở server, tích hợp VNPay Sandbox/COD, voucher và trang quản trị duyệt mẫu/đơn. |
| **Điểm chính sách còn chờ chốt** | Chưa có quy định chi tiết cho hoàn hàng, thu/đối soát COD (Q10-Q11) và thời hạn phiên/QR (Q06-Q07) (giới hạn file ảnh đầu vào đã chốt 10 MB/ảnh theo Vanh). | Ghi nhận rõ phạm vi chờ quyết định trong tài liệu để kiểm thử và cập nhật ở giai đoạn 2-3. |
## Nội dung báo cáo riêng
Loại: Báo cáo · DL: 03/12

Viết 2.6.7; đầu vào 2.4.2 cho Quang trong [tài liệu nhóm](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvK03G6dSDFcY-z3MUUBN4w/edit).

**Trạng thái:** Đã viết 2.6.7, bảng hiện trạng/hạn chế cho Quang viết 2.4.2 đã có tại 5.4.
## Xác nhận bàn giao

| Sản phẩm | Link/commit | Người nhận | Dùng từ ngày | Phần còn thiếu |
|---|---|---|---|---|
| Mục 1 — Voucher | *[link commit](https://github.com/huytran31241023748-code/Memoria-Lab/blob/main/docs/giai-doan-1/cuong-admin-voucher-tai-nguyen.md)* | Quyên, Yến, Vũ Huy | 03/12 | Mức giảm/trần cụ thể |
| Mục 2 — Admin | *[link commit](https://github.com/huytran31241023748-code/Memoria-Lab/blob/main/docs/giai-doan-1/cuong-admin-voucher-tai-nguyen.md)* | Yến, Quang | 03/12 | Đã chốt theo mục 5 |
| Mục 3 — Dashboard | *[link commit](https://github.com/huytran31241023748-code/Memoria-Lab/blob/main/docs/giai-doan-1/cuong-admin-voucher-tai-nguyen.md)* | Yến, Quyên, Vũ Huy | 03/12 | Đã chốt theo mục 5 |
| Mục 4 — Tài nguyên Studio | *[link commit](https://github.com/huytran31241023748-code/Memoria-Lab/blob/main/docs/giai-doan-1/cuong-admin-voucher-tai-nguyen.md)* | Vanh, Kim Anh | 03/12 | Khổ vật lý, mã sản phẩm chuẩn, file thật (05/12) |
| Mục 5 — Đối chiếu trạng thái | *[link commit](https://github.com/huytran31241023748-code/Memoria-Lab/blob/main/docs/giai-doan-1/cuong-admin-voucher-tai-nguyen.md)* | Yến, Quyên, Vanh, Vũ Huy, Huy | 08/12 | Đã đối chiếu khớp với Quyên, Vanh, Vũ Huy, Huy, Quang |

## Nơi lập trình sau khi bàn giao đặc tả

Đọc [bản đồ file mới](https://github.com/huytran31241023748-code/Memoria-Lab/blob/main/docs/architecture/file-map.md). Các điểm nối đã ghi vẫn giữ; xử lý đặt ở tệp con theo trách nhiệm. Người nhận đặc tả không tự đổi cấu trúc dữ liệu/API khi tách file. Hạn và mục báo cáo giữ theo phân công.
