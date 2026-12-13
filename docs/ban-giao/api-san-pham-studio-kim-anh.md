# Bàn giao API sản phẩm → Sáng tạo (Kim Anh → Vanh)

Cập nhật: 13/12/2026  
Phạm vi: hợp đồng dữ liệu sản phẩm cho Studio và các luồng sáng tạo theo thành phần. Tài liệu này là nguồn đối chiếu chung; không thay thế engine/công cụ thiết kế do Vanh phụ trách.

## 1. API nguồn dữ liệu

Studio lấy dữ liệu từ API backend, không tự khai báo lại tên sản phẩm, giá, lựa chọn hoặc số ảnh:

- Danh sách: `GET /api/products` — dùng để hiển thị/chọn sản phẩm và thông tin catalog cơ bản.
- Chi tiết: `GET /api/products/:productId` — dùng sau khi chọn sản phẩm để lấy mô tả, giá, tùy chọn, quy cách ảnh và template được gắn với từng thành phần.

Response dùng envelope chung:

```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "Photostrip 1×3 – Hàn Quốc",
    "price": 89000,
    "category": "photostrip",
    "image": "images/products/gallery/photostrip-overview.webp",
    "gallery": [],
    "options": [],
    "photoUploadGroups": [],
    "studioTemplates": []
  }
}
```

Các trường liên quan đến sáng tạo:

| Trường | Kiểu | Ý nghĩa |
| --- | --- | --- |
| `id` | number | Mã sản phẩm, giữ nguyên 1–8 |
| `name` | string | Tên hiển thị chính thức |
| `price` | integer | Giá gốc VND, không gồm phụ thu |
| `image`, `gallery` | string / string[] | Đường dẫn ảnh sản phẩm |
| `specs` | object | Kích thước vật lý, chất liệu, bố cục và mô tả |
| `options` | array | `code`, `group`, `optionLabel`, `label`, `surcharge` |
| `photoUploadGroups` | array | `componentNo`, `physicalSize`, `label`, `count`, `layout`, `allowMore`, `maxCount`, `hasQr`; mỗi phần tử là một thành phần vật lý |
| `studioTemplates` | array | Template gắn với thành phần: `templateId`, `templateCode`, `templateVersion`, `name`, `physicalSize`, `componentNo`, `config` |

`studioTemplates[].config` là JSON cấu hình template từ `templates.config_json`, gồm vùng ảnh, tọa độ, nền, vùng khóa và vùng QR nếu có. Không tự dựng lại tọa độ từ số ảnh nếu API đã trả cấu hình template.

Giá trong API là giá gốc. Phụ thu trong `options` chỉ dùng để hiển thị/tính tạm ở UI; backend checkout phải tự đọc lại lựa chọn hợp lệ và tính tiền. Không gửi tổng tiền do trình duyệt tự tính làm giá chuẩn.

## 2. Bảng sản phẩm, giá, ảnh và thành phần

Giá dưới đây là giá gốc demo theo seed dùng chung. Số ảnh là số ảnh bắt buộc theo từng thành phần, không phải số ảnh gallery minh họa.

| SP | Tên | Giá gốc | Quy cách | Thành phần ảnh bắt buộc | Luồng |
| --- | --- | ---: | --- | --- | --- |
| 1 | Photostrip 1×3 – Hàn Quốc | 89.000đ | 5 × 15 cm; dải 1×3 | 3 ảnh, `strip-3` | Studio |
| 2 | Photostrip 1×4 – Vintage | 99.000đ | 5 × 15 cm; dải 1×4 | 4 ảnh, `strip-4` | Studio |
| 3 | Postcard 2×2 – Y2K | 129.000đ | 10 × 15 cm; lưới 2×2 | 4 ảnh, `grid-2` | Studio |
| 4 | Khung tranh Desktop Custom | 159.000đ | 10 × 15 cm | 1 ảnh, `single` | Upload riêng |
| 5 | Thiệp kỷ niệm cá nhân hóa | 69.000đ | A5, một mặt | 1 ảnh, `single` | Studio |
| 6 | Scrapbook để bàn | 149.000đ | A5, một mặt | 3 ảnh, `stack-3` | Upload riêng |
| 7 | Dải ảnh + QR Digital Keepsake | 119.000đ | 5 × 15 cm, có QR | 3 ảnh, `strip-3`, `hasQr=true` | Upload riêng + trang kỷ niệm |
| 8 | Set quà combo Photostrip + Frame | 249.000đ | Photostrip 5 × 15 cm + khung 10 × 15 cm | Thành phần 1: 3 ảnh `strip-3`; thành phần 2: 1 ảnh `single` | Hai thành phần riêng |

Quy tắc không được làm mất khi tích hợp:

- SP8 là một sản phẩm combo duy nhất, có hai thành phần (`componentNo=1` và `componentNo=2`), không tách thành hai dòng sản phẩm.
- SP4 luôn đúng 1 ảnh; SP6 luôn đúng 3 ảnh theo cấu hình hiện hành.
- SP7 có 3 ảnh và một vùng QR khóa theo template; không tự tính QR thành ảnh upload thứ tư.
- Luồng Studio của phạm vi hiện tại chỉ gồm SP1, SP2, SP3, SP5. SP4, SP6, SP7, SP8 không được tự đưa vào danh sách chọn Studio; dùng luồng upload/thành phần tương ứng.
- Không lấy số ảnh từ số lượng đặt hàng. Số ảnh lấy từ `photoUploadGroups` theo sản phẩm/thành phần.

## 3. Template và quy cách xuất

Các mapping hiện hành theo `template_products` và migration template:

| Sản phẩm / thành phần | Mã template | Phiên bản | Khổ vật lý | Canvas ở 300 ppi |
| --- | --- | ---: | --- | --- |
| SP1 / 1 | `TPL-PS-01` | 1 | 5 × 15 cm | 591 × 1772 px |
| SP2 / 1 | `TPL-PS-02` | 1 | 5 × 15 cm | 591 × 1772 px |
| SP3 / 1 | `TPL-PC-01` | 1 | 10 × 15 cm | 1181 × 1772 px |
| SP4 / 1 | `TPL-FR-01` | 1 | 10 × 15 cm | 1181 × 1772 px |
| SP5 / 1 | `TPL-CD-01` | 1 | A5 | 1748 × 2480 px |
| SP6 / 1 | `TPL-SB-01` | 2 | A5 | 1748 × 2480 px |
| SP7 / 1 | `TPL-QR-01` | 1 | 5 × 15 cm | 591 × 1772 px |
| SP8 / 1 | `TPL-PS-01` | 1 | 5 × 15 cm | 591 × 1772 px |
| SP8 / 2 | `TPL-FR-01` | 1 | 10 × 15 cm | 1181 × 1772 px |

SP6 v1 là template lịch sử; phiên bản hiện hành là `TPL-SB-01` v2 với ba vùng ảnh xếp dọc trên A5. Không ghi đè cấu hình v1 vì thiết kế cũ có thể tham chiếu phiên bản đó.

Các template in dùng 300 ppi và lề an toàn 3 mm (tương đương xấp xỉ 36 px). Dữ liệu chính xác về vùng ảnh/QR nằm trong `studioTemplates[].config` và các tệp cấu hình trong `assets/studio/templates/`. Preview chỉ để xem bố cục, không dùng thay file in.

## 4. Tùy chọn và phụ thu

| SP | Nhóm | Mã lựa chọn | Nhãn | Phụ thu |
| --- | --- | --- | --- | ---: |
| 1 | `material` | `MATERIAL_GLOSSY` | Giấy ảnh bóng | 0đ |
| 1 | `material` | `MATERIAL_MATTE` | Giấy mỹ thuật nhám | 0đ |
| 5 | `envelope` | `CARD_ENVELOPE_NONE` | Không thêm phong bì | 0đ |
| 5 | `envelope` | `CARD_ENVELOPE_KRAFT` | Thêm phong bì giấy kraft | 5.000đ |
| 8 | `gift_box` | `COMBO_GIFTBOX_NONE` | Không thêm hộp quà | 0đ |
| 8 | `gift_box` | `COMBO_GIFTBOX_KRAFT` | Thêm hộp giấy kraft | 20.000đ |

Studio/preview cần giữ cả mã lựa chọn và nhãn hiển thị. Khi lưu giỏ/đơn, ưu tiên lưu mã `value_code`; không dùng nhãn tự do làm định danh lựa chọn.

## 5. Cách Vanh tích hợp

1. Nạp `js/core/products-api.js`; gọi `MemoriaProductApi.list()` để lấy catalog và hiển thị danh sách sản phẩm phù hợp với luồng.
2. Khi người dùng chọn sản phẩm, gọi `MemoriaProductApi.detail(productId)`; không copy tên, giá, ảnh, options hoặc photo count vào một catalog tĩnh thứ hai.
3. Với sản phẩm Studio (1, 2, 3, 5), lấy template phù hợp từ `studioTemplates` theo `componentNo`; dùng `config` làm cấu hình canvas và giữ `templateId` của mẫu đã chọn và gửi `template_id` khi lưu thiết kế. `templateCode` + `templateVersion` dùng hiển thị/đối chiếu, không thay thế ID khi lưu.
4. Với sản phẩm upload riêng (4, 6, 7, 8), dùng `photoUploadGroups` để dựng đúng số nhóm/ô ảnh. SP8 phải xử lý cả hai component.
5. Với SP7, vùng QR phải lấy từ cấu hình template và giữ khóa; QR cuối cùng phải được tạo theo luồng trang kỷ niệm, không lấy một ảnh người dùng làm QR.
6. Giá và lựa chọn hiển thị lấy từ API. Không thay đổi giá gốc hoặc phụ thu ở Studio; checkout server xác thực lại.

Ví dụ:

```js
const product = await window.MemoriaProductApi.detail(productId);
const components = product.photoUploadGroups || [];
const templates = product.studioTemplates || [];
const templateForComponent = (componentNo) =>
  templates.find((item) => item.componentNo === componentNo) || null;
```

## 6. Trạng thái và giới hạn bàn giao

- API danh sách/chi tiết sản phẩm đã có code. Unit/service tests dùng mock không chứng minh SQL Server/Azure đã được kiểm thử; kiểm thử SQL tích hợp cần cấu hình môi trường riêng.
- `studioTemplates` được đọc từ `template_products` + phiên bản active mới nhất của `templates` được liên kết đúng sản phẩm và thành phần. Nếu DB chưa chạy seed/migration template tương ứng, mảng có thể rỗng; không tự bịa template hoặc tự chuyển sang template khác khổ.
- API hiện tại không trả template trong endpoint danh sách; gọi endpoint chi tiết sau khi chọn sản phẩm.
- Bàn giao này cung cấp hợp đồng dữ liệu. Engine Studio, camera/Photobooth, upload/R2, crop/export và quản lý tài nguyên Admin vẫn do thành viên phụ trách các module đó thực hiện.
- Tài liệu nguồn: `docs/api/README.md`, `backend/database/seed.sql`, `backend/database/migrations/007-studio-template-seed.sql`, `backend/database/migrations/012-product-photo-scope.sql`, `assets/studio/templates/README.md`, `js/studio/state.js`.

## 7. Sửa sau review PR #71

- Chọn bản active mới nhất theo cùng template_code **và cùng product_id/component_no**. Một bản mới gắn sản phẩm khác hoặc thành phần khác không được loại mẫu hợp lệ của thành phần hiện tại. Ví dụ mã TPL-FR-01 v2 chỉ gắn SP4 không làm mất v1 vẫn gắn SP8 thành phần 2.
- API trả thêm templateId (INT từ templates.template_id). Studio giữ ID từ lúc chọn đến lúc lưu; API thiết kế hiện nhận template_id và tự kiểm tra mapping. Không gửi template_version như một trường body mới; API hiện không nhận trường này. Nếu mẫu đã ngừng active khi đang chỉnh, backend có thể từ chối và UI cần yêu cầu chọn lại, không tự chuyển sang bản mới.
- Trên main đối chiếu ngày 13/12, Studio hiện vẫn đọc window.products và STUDIO_PRODUCTS trong state.js; chưa có consumer studioTemplates. PR này bàn giao dữ liệu, không tự chuyển Studio sang nguồn mới hoặc tuyên bố đã nối. Vanh cần bàn điểm tích hợp trước khi thay catalog/layout; giữ config và templateId đi cùng nhau, không chỉ thay ID trên cấu hình tĩnh cũ.
- Không thêm schema/migration. Unit tests dùng mock xác minh truy vấn có scope mapping và response giữ ID. Chưa thử truy vấn trên Azure/SQL Server thật hoặc luồng Studio đọc API mới.
