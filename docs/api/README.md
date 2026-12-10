# API nền tảng và hợp đồng cần hoàn thiện

Đọc [điểm nối và trách nhiệm](../quyet-dinh-ky-thuat.md). Danh mục bên dưới mô tả route hiện có; không tự thêm endpoint chỉ vì một ví dụ trong đặc tả thành viên khác dùng tên khác. Chủ module chốt hợp đồng API với người sử dụng; Huy kiểm soát tên bảng/cột/quan hệ, Yến chuẩn bị mã lớp kết nối mssql, Huy cấu hình kết nối thực tế. Chủ module tự cập nhật đúng phần của mình trong tài liệu này; Huy điều phối merge khi nhiều PR đụng cùng đoạn, không ghi đè hợp đồng của nhau. Các kết quả/endpoint đã chạy phải được giữ nguyên khi cập nhật tài liệu.

Thành công JSON `{success:true,data:...}`; lỗi `{success:false,error:{code,message},requestId}`. Riêng endpoint tài sản thiết kế trả binary PNG sau khi xác thực quyền.
Tiền VND là số nguyên, không nhận tổng tiền client làm giá chuẩn. Tên trường cuối phải khớp đặc tả và từ điển SQL.
`401` chưa xác thực, `403` sai quyền, `400` đầu vào sai, `404` không tồn tại, `501` chưa triển khai, `503` dịch vụ chưa sẵn sàng.

`GET /api/health`: chỉ server. `GET /api/ready`: truy vấn SQL thật, không kiểm chứng schema nghiệp vụ.
Đăng ký/login/logout, phiên và đọc danh tính đã có code, thử với storage giả lập và HTTP/T-SQL thật trên SQL Server riêng MemoriaLab_AuthTest; giao diện đã nối API và thử trình duyệt local. Azure/Vercel chưa nghiệm thu. Các nghiệp vụ chưa triển khai vẫn trả 501; đường riêng tư yêu cầu phiên server hợp lệ.
Upload hỗ trợ ảnh nguồn và PNG xuất Studio theo hai pha; chưa nghiệm thu kho R2 và luồng đăng nhập/upload thật trên môi trường triển khai.
Callback VNPay không yêu cầu đăng nhập nhưng khi triển khai **bắt buộc** xác minh chữ ký/số tiền/mã đơn và chống lặp.

**Auth GĐ2 mốc 18h:** đăng ký/login/logout, phiên, đọc danh tính và quyền; xem [module auth](../architecture/modules/auth.md#chuẩn-bị-triển-khai-gđ2). Hồ sơ/địa chỉ/đổi hoặc khôi phục mật khẩu và email thuộc task 08:30, các khung main giữ chưa triển khai. Kết quả SQL riêng không xác nhận Azure/Render. Đặc tả GĐ1 giữ tại [tài khoản và quyền](../giai-doan-1/quang-tai-khoan-phan-quyen.md).

| Phương thức | Đường dẫn | Chủ module | Trạng thái |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Quang | Đã viết và thử SQL riêng; cần Origin/Referer tin cậy; Azure chưa nghiệm thu |
| POST | `/api/auth/login` | Quang | Đã viết và thử SQL riêng; cần Origin/Referer, cấu hình auth và SQL; Azure chưa nghiệm thu |
| POST | `/api/auth/logout` | Quang | Đã thử thu hồi phiên/cookie trên SQL riêng; cần xác thực và Origin/Referer tin cậy; Azure chưa nghiệm thu |
| POST | `/api/auth/password-reset` | Quang | Khung main chưa triển khai; task 08:30, ngoài bàn giao 18h |
| GET | `/api/auth/me` | Quang | Đã thử đọc phiên/danh tính trên SQL riêng; cần xác thực; Azure chưa nghiệm thu |
| PATCH | `/api/auth/me` | Quang | Chưa triển khai; cần xác thực |
| GET | `/api/auth/addresses` | Quang | Chưa triển khai; cần xác thực |
| POST | `/api/auth/addresses` | Quang | Chưa triển khai; cần xác thực |
| GET | `/api/products` | Kim Anh | Chưa triển khai; công khai/callback |
| GET | `/api/products/:productId` | Kim Anh | Chưa triển khai; công khai/callback |
| POST | `/api/designs` | Vanh | Đã có persistence SQL và transaction; cần xác thực, sản phẩm/template/file hợp lệ; chưa nghiệm thu ghi Azure |
| GET | `/api/designs` | Vanh | Đã có truy vấn SQL; liệt kê thiết kế của tài khoản hiện tại; chưa nghiệm thu Azure |
| GET | `/api/designs/:designId` | Vanh | Đã có truy vấn SQL theo chủ sở hữu; chưa nghiệm thu Azure |
| PUT | `/api/designs/:designId` | Vanh | Đã có persistence phiên bản SQL; cần cặp version hiện hành; chưa nghiệm thu Azure |
| GET | `/api/designs/:designId/assets/:versionId/:kind` | Vanh | Stream PNG riêng tư sau khi kiểm tra chủ thiết kế, phiên bản và Files metadata; cần R2 |
| POST | `/api/designs/:designId/versions` | Vanh | Route có nhưng service hiện trả `501 NOT_IMPLEMENTED`; cần xác thực |
| POST | `/api/designs/:designId/export` | Vanh | Gắn preview/PNG in đã xác minh vào đúng phiên bản trong transaction; không duyệt sản xuất |
| GET | `/api/cart` | Quyên | Đã code, thử trên SQL local (PR #32, chờ merge); cần xác thực |
| POST | `/api/cart/items` | Quyên | Đã code, thử trên SQL local (PR #32, chờ merge); cần xác thực |
| PATCH | `/api/cart/items/:itemId` | Quyên | Đã code, thử trên SQL local (PR #32, chờ merge); cần xác thực |
| DELETE | `/api/cart/items/:itemId` | Quyên | Đã code, thử trên SQL local (PR #32, chờ merge); cần xác thực |
| GET | `/api/orders` | Quyên | Đã code, thử trên SQL local (PR #32, chờ merge); cần xác thực |
| POST | `/api/orders` | Quyên | Đã code COD/VNPay chờ thanh toán; voucher chờ Cường (PR #32, chờ merge); cần xác thực |
| GET | `/api/orders/:orderId` | Quyên | Đã code, thử trên SQL local (PR #32, chờ merge); cần xác thực |
| POST | `/api/orders/:orderId/cancel` | Quyên | Chưa triển khai; cần xác thực |
| POST | `/api/orders/:orderId/revisions` | Quyên | Chưa triển khai; cần xác thực |
| POST | `/api/memories` | Huy | Chưa triển khai; cần xác thực |
| GET | `/api/memories/shared/:shareCode` | Huy | Chưa triển khai; công khai/callback |
| PATCH | `/api/memories/:memoryId` | Huy | Chưa triển khai; cần xác thực |
| POST | `/api/memories/:memoryId/disable` | Huy | Chưa triển khai; cần xác thực |
| POST | `/api/payments/vnpay/create` | Vũ Huy | Đã code, test đơn vị bằng mock; chưa tích hợp CSDL/Sandbox; cần xác thực |
| GET | `/api/payments/vnpay/return` | Vũ Huy | Đã code, test đơn vị bằng mock; chỉ đọc; công khai/callback |
| GET | `/api/payments/vnpay/ipn` | Vũ Huy | Đã code, test đơn vị bằng mock; chưa kiểm chứng callback công khai; công khai/callback |
| POST | `/api/payments/cod` | Vũ Huy | Đã code, test đơn vị bằng mock; chưa tích hợp CSDL; cần xác thực |
| POST | `/api/shipping/quote` | Vũ Huy | Đã code, test đơn vị bằng mock; chưa tích hợp CSDL; cần xác thực |
| GET | `/api/shipping/:orderId` | Vũ Huy | Đã code, test đơn vị bằng mock; chưa tích hợp CSDL; cần xác thực |
| POST | `/api/vouchers/quote` | Cường | Chưa triển khai; cần xác thực |
| POST | `/api/uploads` | Yến | Ảnh nguồn JPEG/PNG/WebP và PNG preview/print; cần cấu hình R2 |
| POST | `/api/uploads/:fileId/complete` | Yến | Đã nối xác thực; cần object R2 và metadata file hợp lệ |
| GET | `/api/uploads/:fileId` | Yến | Đã nối xác thực; cần file `ready` thuộc user và cấu hình R2 |
| GET | `/api/assets` | Cường | Chưa triển khai; công khai/callback |
| GET | `/api/reviews/products/:productId` | Kim Anh | Chưa triển khai; công khai/callback |
| POST | `/api/reviews/products/:productId` | Kim Anh | Chưa triển khai; cần xác thực |
| GET | `/api/admin/dashboard` | Cường | Chưa triển khai; cần xác thực |
| GET | `/api/admin/orders` | Cường | Chưa triển khai; cần xác thực |
| POST | `/api/admin/orders/:orderId/approve` | Cường | Chưa triển khai; cần xác thực |
| POST | `/api/admin/orders/:orderId/request-revision` | Cường | Chưa triển khai; cần xác thực |
| GET | `/api/admin/orders/:orderId/print` | Cường | Chưa triển khai; cần xác thực |

Trước khi bật một endpoint, chủ phần việc bổ sung bảng: yêu cầu đầu vào, phản hồi, dữ liệu cần lưu,
quyền sở hữu, điều kiện trạng thái, lỗi và ví dụ. Admin gọi service nghiệp vụ của chủ module;
không viết công thức tiền/trạng thái đơn thứ hai trong `admin.service.js`.

### Persistence thiết kế (Vanh)

Các route persistence yêu cầu phiên đăng nhập; `user_id` luôn lấy từ `req.user.id`.

`canvas_config_json` là object JSON (hoặc chuỗi JSON) giới hạn 512 KiB, chỉ gồm `source_images[]`, `image_transforms[]`, `text_layers[]`, `sticker_layers[]`, `background`, `locked_zones[]` và `qr_zone`. Các phần tử ảnh dùng `slot_index`, `file_id` (INT hoặc `null`), `filter`; transform dùng `slot_index`, `x`, `y`, `width`, `height`, `crop{x,y,width,height}`, `rotation`, `z_index`; chữ dùng `content`, `zone`, `font_family`, `font_size`, `color`, `x`, `y`, `rotation`, `z_index`; sticker dùng `asset_id`, `x`, `y`, `width`, `height`, `rotation`, `z_index`. Chữ tối đa 300 ký tự, vùng `caption` tối đa 60 ký tự. Số ảnh nguồn mỗi thiết kế: SP1=3, SP2=4, SP3=4, SP4=1–4, SP5=1, SP6=4–8, SP7=3; mỗi thành phần SP8 có 1 hoặc 3 ảnh. `qr_zone` phải là `null` ngoài SP7; vùng được bật của SP7 phải khóa.

**Phạm vi giao diện Studio hiện tại:** frontend chỉ chọn và mở SP1, SP2, SP3, SP5; lần lượt dùng `TPL-PS-01` (5×15 cm, 591×1772 px, 3 khung), `TPL-PS-02` (5×15 cm, 591×1772 px, 4 khung), `TPL-PC-01` (10×15 cm, 1181×1772 px, 4 khung) và `TPL-CD-01` (A5, 1748×2480 px, 1 khung). Đây là giới hạn frontend; không thay đổi hợp đồng API persistence tổng quát của các sản phẩm khác. Thiết kế lưu được kiểm tra `product_id`, `physical_size` và số/slot ảnh trước khi dựng canvas.

| Route | Request body / query | Kết quả thành công |
| --- | --- | --- |
| `POST /api/designs` | `product_id` (INT), `template_id` (INT) hoặc `template_code` có thật trong `dbo.templates`, `canvas_config_json`, `combo_group_id` (INT cho thiết kế SP8 tiếp theo; tùy chọn ở thiết kế SP8 đầu tiên; `null` cho sản phẩm đơn). Hai trường output file nếu có phải là `null`; không thể gắn file qua API draft. | HTTP 200 success envelope gồm `design_id`, `user_id`, `product_id`, `combo_group_id`, `created_at`, `version_id`, `version_no`, resolved `template_id` (INT), `physical_size`, `canvas_config_json`, `preview_file_id=null`, `print_file_id=null`, `cart_ready=false`, `owner` |
| `GET /api/designs` | Không có query; chỉ lấy thiết kế của phiên hiện tại | Mảng thiết kế có phiên bản hợp lệ, sắp xếp mới nhất trước; mỗi mục gồm `design_id`, `product_id`, `created_at`, `version_id`, `version_no`, `physical_size`, `cart_ready`. |
| `PUT /api/designs/:designId` | `version_id` (INT của phiên bản hiện hành), `template_id` (INT) hoặc `template_code`, `canvas_config_json`. Hai trường output file nếu có phải là `null`. Không nhận `user_id`, `product_id` hoặc `combo_group_id`. | Tạo phiên bản draft mới `version_no + 1`; hai file ID là `null`, `cart_ready=false`. Cặp `(design_id, version_id)` được kiểm tra để ngăn cập nhật trên phiên bản sai/cũ; phiên bản cũ không bị ghi đè. |
| `GET /api/designs/:designId` | Query tùy chọn `version_id` (INT); bỏ trống để đọc phiên bản mới nhất | Trả cùng các trường thiết kế/phiên bản ở trên, `cart_ready` được tính từ Files metadata hiện hành và `owner: {user_id, display_name}`. Chỉ chủ sở hữu đọc được. |
| `POST /api/designs/:designId/export` | `version_id`, `preview_file_id`, `print_file_id` (INT dương, khác nhau). Chỉ gọi sau khi lưu draft và upload/complete cả hai file qua Files. | Gắn nguyên tử hai file `ready` thuộc đúng owner/purpose vào đúng version; trả phiên bản với `cart_ready=true`. Không thay file đã gắn, không sửa trạng thái đơn hoặc duyệt sản xuất. |
| `GET /api/designs/:designId/assets/:versionId/:kind` | `kind=preview|print` | Trả PNG stream riêng tư; chỉ chủ thiết kế được đọc đúng phiên bản/file `ready`. Không trả `storage_key` hay presigned URL. |

Mỗi request `POST`/`PUT` phải cung cấp đúng một trong `template_id` (INT) hoặc `template_code` thật; API ánh xạ mã qua SQL và trả `template_id` INT. Mẫu phải active và liên kết với `product_id` qua `template_products`. Dữ liệu đầu vào đến từ `users` (chủ sở hữu qua phiên server), `products`/`product_components` (sản phẩm và thành phần), `templates`/`template_products` (mẫu áp dụng), và `files` (ảnh nguồn, preview, PNG in). Ba bảng persistence của Studio là `combo_groups`, `designs`, `design_versions`. Baseline quy định `design_versions.template_id NOT NULL`; seed không tạo template giả và bỏ qua fixture nếu không có template phù hợp. `POST`/`PUT` chỉ lưu draft với `preview_file_id=null`, `print_file_id=null`; API riêng export chỉ gắn hai file `ready` đã được Files xác minh đúng owner/purpose. API Studio không nhận base64 và không tự tạo bản ghi trong `files`.

#### Quy trình Draft → Cart-ready và tài sản riêng tư

1. Tại thao tác lưu, Studio đóng băng cấu hình JSON và đồng bộ hai ảnh PNG từ cùng trạng thái Konva trước khi chờ API: preview và PNG in theo kích thước sản phẩm, PNG in có metadata 300 ppi và giới hạn 20 MiB.
2. Studio tạo/cập nhật phiên bản draft trước. Sau đó upload từng PNG qua `POST /api/uploads` → PUT presigned URL → `POST /api/uploads/:fileId/complete`. Complete copy staging sang key R2 riêng để đóng băng bytes trước khi xác minh; chỉ đọc key đã đóng băng, print bắt buộc pHYs hợp lệ 300 ppi, rồi mới đặt `status=ready`. Storage key không trả về client.
3. Chỉ khi cả hai lượt upload/complete thành công, gọi `POST /api/designs/:designId/export` với chính `version_id` vừa lưu. Backend kiểm tra ownership thiết kế/version; tất cả ảnh nguồn `ready` thuộc khách; preview/print là hai file PNG riêng, `ready`, chưa xóa, đúng owner/purpose; print đúng kích thước pixel theo `physical_size`. Bản gắn file không thể bị ghi đè. Nếu upload lỗi, phiên bản vẫn là draft và giao diện báo lỗi; file đã upload dở có thể chưa được tham chiếu.
4. Mọi lần chỉnh sửa tạo `version_no` mới, file của phiên bản cũ không bị thay. Export từ phiên bản đã được tham chiếu trong order item/component/version history bị từ chối. `cart_ready=true` chỉ cho biết đủ hai file; không thêm vào giỏ, không đặt trạng thái `pending_review`/`approved` và không cho phép sản xuất.
5. GET asset stream yêu cầu chủ thiết kế và chính phiên bản; chỉ `preview` hoặc `print` thuộc owner, ở `ready`, chưa xóa. Endpoint không đưa `storage_key` hoặc presigned URL ra response. R2/SQL thật chưa được xác minh trong lượt code này.

#### Quy trình lưu và đọc cho Quyên

- Sản phẩm đơn: dùng `POST /api/designs` với `product_id` thật, một mẫu active được liên kết với sản phẩm, cấu hình canvas hợp lệ và các file ID `ready` thuộc đúng user (hoặc `null` nếu lưu nháp). Lưu cặp trả về `(design_id, version_id)` vào tham chiếu thiết kế của giỏ; không gửi `user_id` từ client. Đọc lại bằng `GET /api/designs/:designId` và dùng `PUT /api/designs/:designId` cùng `version_id` hiện hành để tạo phiên bản kế tiếp.
- SP8: lần `POST` đầu không gửi `combo_group_id`; API tự tạo nhóm và trả ID. Lần tiếp theo gửi lại đúng `combo_group_id`, cùng `product_id=8`, cùng chủ sở hữu và dữ liệu/mẫu cho thành phần còn lại. Đọc riêng từng thiết kế để đối chiếu `combo_group_id`; giỏ cần giữ cả hai cặp `(design_id, version_id)` như một bộ.
- **Giới hạn cần xử lý trước khi Quyên dựa vào combo:** schema/API hiện không lưu `component_no` trên `designs`; truy vấn mẫu chỉ lọc theo `product_id`, không xác nhận mẫu thuộc thành phần 1 hay 2. Vì vậy, dù có thể gắn nhiều thiết kế vào cùng nhóm, hợp đồng hiện tại chưa chứng minh được hai thiết kế là hai thành phần khác nhau và cũng chưa chặn nhóm có thiếu/thừa thành phần. Cần chủ module/Huy thống nhất discriminator và quy tắc đúng hai thành phần trước khi coi combo sẵn sàng cho giỏ/đơn; không suy đoán thành phần chỉ từ `physical_size`.

#### Kết quả tích hợp SQL Server thật

Lượt kiểm tra read-only ngày 09/12/2026 tới Azure `MemoriaLab_Dev` xác nhận các bảng nêu trên và bảng phụ thuộc tồn tại; sản phẩm 1 và 8 đang hoạt động, SP8 có hai dòng `product_components`. Tuy nhiên DB không có user, template, liên kết `template_products` hoặc file; `.env` lúc kiểm tra không cấu hình R2. Vì vậy chưa có `POST`/`PUT` thành công, response JSON thành công hoặc ID thiết kế/phiên bản/file thật để công bố. Đây là bằng chứng lịch sử trước khi hoàn thiện export; lượt hiện tại mới kiểm thử unit/local, không khẳng định SQL/R2 thật. Không dùng payload/ID giả để minh họa kết quả chạy thành công; các ca thực chạy, status/error và giới hạn được ghi tại [ket-qua.csv](../kiem-thu/ket-qua.csv).

Studio hiện cung cấp 24 sticker SVG cục bộ, không phụ thuộc CORS. Vì danh mục `/api/assets` chưa triển khai và schema `sticker_layers` yêu cầu `asset_id` thật, các sticker này được tuần tự hóa bằng marker ngắn `[[sticker:<id>]]` trong `text_layers.content`; Studio nhận diện marker khi mở lại, không tạo asset ID giả. Khi Assets cấp danh mục ID ổn định, việc chuyển chúng sang `sticker_layers` cần cập nhật hợp đồng có phối hợp.

Lỗi: `400 INVALID_DESIGN`/`INVALID_DESIGN_EXPORT` khi dữ liệu sai; `401 AUTH_REQUIRED` khi thiếu phiên; `404 PRODUCT_NOT_FOUND`, `TEMPLATE_NOT_FOUND`, `DESIGN_NOT_FOUND`, `DESIGN_VERSION_NOT_FOUND` hoặc `DESIGN_FILE_NOT_FOUND` khi thiếu tài nguyên/không đúng cặp; `409 DESIGN_VERSION_CONFLICT`, `DESIGN_VERSION_ORDERED` hoặc `DESIGN_EXPORT_IMMUTABLE` khi xung đột phiên bản/tham chiếu đơn/file bất biến; `422 DESIGN_FILE_METADATA_INVALID` hoặc `DESIGN_PRINT_SIZE_UNSUPPORTED` khi metadata PNG không đạt; `503 DESIGN_STORAGE_UNAVAILABLE` khi SQL chưa sẵn sàng. `GET /api/designs/:designId/assets/:versionId/:kind` chỉ stream PNG nếu caller sở hữu thiết kế và file tương ứng hợp lệ.

## Upload file (Yến)

**Phạm vi:** khách đã xác thực tải ảnh nguồn trực tiếp lên Cloudflare R2 riêng. Không gửi binary qua Vercel Function. Cấu hình R2 thiếu thì API trả `503 FILE_STORAGE_NOT_CONFIGURED`; endpoint cần middleware xác thực server của Quang hoạt động.

### `POST /api/uploads`

Quyền: customer đã đăng nhập. Tạo dòng `files.status = pending`, sinh key staging phía server và trả presigned PUT URL có hạn 5 phút (có thể cấu hình tối đa 15 phút). Client không được chọn `user_id` hoặc `storage_key`.

Request JSON:

```json
{ "purpose": "source", "mime_type": "image/jpeg", "size_bytes": 1250000 }
```

Purpose `source` nhận JPEG/PNG/WebP 1–10.000.000 byte; `preview` và `print` chỉ nhận PNG 1–20.971.520 byte. `mime_type` và `size_bytes` chỉ là khai báo ban đầu, backend kiểm tra lại nội dung thực ở bước complete; riêng PNG in phải có pHYs hợp lệ 300 ppi. Response chứa `file_id`, `purpose`, `status`, `upload_url`, `upload_method = PUT`, `upload_headers` gồm `Content-Type`, và `expires_at`. Client PUT binary trực tiếp vào URL với đúng header, không gửi credentials khác. Complete snapshot object staging sang key cuối trước khi đọc/xác minh, ngăn PUT URL còn hạn ghi đè file đã `ready`.

Lỗi: `400 UPLOAD_INPUT_INVALID`, `UPLOAD_PURPOSE_INVALID`, `UPLOAD_TYPE_UNSUPPORTED`, `UPLOAD_SIZE_INVALID`; `401 AUTH_REQUIRED`; `503 FILE_STORAGE_NOT_CONFIGURED`.

### `POST /api/uploads/:fileId/complete`

Quyền: đúng chủ file đang `pending`. Backend đọc object từ R2, xác minh chữ ký/MIME thực, kích thước so khai báo, pixel dimensions; `print` còn xác minh pHYs 300 ppi. Chỉ khi khớp mới promote object sang key cuối không còn ghi được bằng URL staging và cập nhật metadata thực cùng `status = ready`. Gọi lặp với file đã `ready` trả lại metadata hiện tại; file sai nội dung chuyển `failed`, object staging được yêu cầu xóa khỏi R2.

Response: `file_id`, `purpose`, `mime_type`, `size_bytes`, `width`, `height`, `status`. Lỗi gồm `400/413` khi metadata/kích thước sai; `404 FILE_NOT_FOUND` nếu không phải file của caller; `409 UPLOAD_NOT_FOUND_AT_STORAGE` nếu chưa PUT thành công; `415 UPLOAD_TYPE_MISMATCH`/`UPLOAD_IMAGE_INVALID`; `422 UPLOAD_PRINT_METADATA_INVALID` nếu PNG in thiếu pHYs 300 ppi hợp lệ. File sai nội dung chuyển `failed` và backend yêu cầu xóa object; `503` nếu R2/SQL chưa sẵn sàng.

### `GET /api/uploads/:fileId`

Quyền: đúng chủ, file `ready`, purpose `source` hoặc `preview`. Trả presigned GET URL tối đa 5 phút và metadata cơ bản. Sai chủ, không tồn tại, `print`, `share_copy`, `music`, hoặc chưa `ready` đều trả chung `404 FILE_NOT_FOUND`. Response `Cache-Control: private, no-store`.

Endpoint này **không** cấp quyền Admin để lấy PNG in và **không** cấp quyền người xem QR. QR phải đi qua Q06–Q07 và chỉ cung cấp bản sao chia sẻ được phép. File preview có thể được đọc qua route này sau khi Studio trả `preview_file_id`; PNG in của khách chỉ đọc qua route asset Studio có kiểm tra owner/version, còn route Admin in theo phiên bản được duyệt vẫn chưa triển khai.

## Giỏ hàng và đơn hàng (Quyên)

### Quy định giao dịch (transaction) khi tạo đơn

Trạng thái: bản quy định GĐ2, 08/12. Chưa chạy thử vì chưa có CSDL dùng chung. Căn cứ: bảng "Giỏ SQL, đơn, thanh toán và vận chuyển" và "Quy ước SQL" Huy chốt trong tab GĐ2; đặc tả `docs/giai-doan-1/quyen-gio-hang-don-hang.md` mục 2–4; tệp Cường mục 1 và 5.3; tệp Vũ Huy mục 2.2 và 3.

**1. Ai giữ giao dịch.** Chỉ service tạo đơn của Quyên (`backend/src/services/orders/checkout.service.js`) được mở giao dịch, commit và rollback. Hàm của module khác nhận giao dịch đang mở, chỉ đọc/ghi qua giao dịch đó; không tự commit, không tự rollback, không mở giao dịch riêng.

**2. Đầu vào `POST /api/orders` (GĐ2).** `recipient_name`, `recipient_phone` (10 số, bắt đầu bằng 0), `province_code` (tên tỉnh/thành do server lấy từ bảng `provinces`), `ward`, `address_detail`, `district` (không bắt buộc), `delivery_note` (≤ 255 ký tự), `customer_note` (≤ 500 ký tự), `payment_method` (`COD`/`VNPAY`), `voucher_code` (nếu có), `expected_total` (tổng khách đã thấy, chỉ để so sánh). GĐ2 khách nhập trực tiếp địa chỉ; nối sổ địa chỉ của Quang từ GĐ3. Không nhận giá hay tổng tiền từ trình duyệt làm số chuẩn.

**3. Các bước trong một giao dịch.**

| Bước | Việc | Module |
| --- | --- | --- |
| 1 | Đọc các dòng `cart_items` thuộc `user_id` trong phiên và khóa các dòng này. Giỏ rỗng thì dừng, trả `400 CART_EMPTY` | Quyên |
| 2 | Kiểm tra sản phẩm, lựa chọn, số lượng là số nguyên dương (baseline 09/12 bỏ trần 10), thiết kế và phiên bản thuộc đúng khách. SP8 đủ 2 dòng `cart_item_components`. SP7 có `memory_id` của cùng khách và cùng `design_id` | Quyên, dùng dữ liệu Kim Anh, Vanh, Huy |
| 3 | Tính tiền: đơn giá, phụ thu, `line_total`, `subtotal` | Quyên, dùng giá Kim Anh |
| 4 | Tính giảm giá voucher trên tiền hàng | Cường |
| 5 | Tính phí giao theo `province_code` và tiền hàng sau giảm (đủ ngưỡng miễn phí thì `shipping_fee = 0`). Tính `grand_total = subtotal − discount_total + shipping_fee` | Vũ Huy; Quyên chốt tổng |
| 6 | So `grand_total` với `expected_total`. Khác nhau thì rollback, trả `409 PRICE_CHANGED` kèm số mới để khách xác nhận lại | Quyên |
| 7 | Tạo `order_code` và ghi `orders`: bản chụp địa chỉ, giá, voucher (`voucher_id`, `voucher_code`, `voucher_type_snapshot`, `voucher_value_snapshot`), `shipping_zone`, `rate_version`, `shipping_fee`, `grand_total`. `payment_status = unpaid`. COD: `order_status = pending_review`. VNPay: `order_status = awaiting_payment`, `payment_due_at` = lúc tạo + 24 giờ | Quyên |
| 8 | Ghi `order_items` (kèm `personal_note`, khóa đúng cặp thiết kế/phiên bản); SP8 ghi thêm `order_item_components`. `design_status`: COD là `pending_review`, VNPay để `NULL` | Quyên |
| 9 | Ghi `voucher_redemptions`: VNPay là `reserved`, COD là `consumed` | Cường |
| 10 | Mọi đơn: tạo `shipments` trạng thái `not_ready`. Đơn COD: tạo `cod_collections` trạng thái `not_collected` | Vũ Huy |
| 11 | Ghi dòng đầu tiên của `order_status_history` (`actor_type = customer`, `actor_user_id` = khách) | Quyên |
| 12 | Xóa các dòng `cart_items` vừa đặt (kèm `cart_item_components`); ghi `email_outbox` (`kind = order_confirmation`, `status = pending`) | Quyên |
| 13 | Commit | Quyên |

Sau khi commit:
- Đơn VNPay: Vũ Huy tạo lần thanh toán qua `POST /api/payments/vnpay/create`, không nằm trong giao dịch tạo đơn.
- Email xác nhận: thư đã ghi `email_outbox` ở bước 12, cùng giao dịch với đơn. Sau commit gọi `email.service.sendEmail({ to, subject, text, eventKey })` của Yến. Gửi lỗi thì thư giữ `pending`, gửi lại cùng `event_key` `order:<order_code>:confirmation`, không hủy đơn. Bản hoàn chỉnh làm ở GĐ3.

**4. Khi có lỗi.** Bất kỳ bước nào lỗi thì rollback toàn bộ. Sau rollback: không còn đơn dở, không có lượt voucher, không có `shipments`/`cod_collections`, giỏ còn nguyên. Lỗi trả theo mẫu chung `{success:false,error:{code,message}}`.

**5. Cách module khác tham gia.** Tên hàm là đề xuất; chủ module xác nhận hoặc đổi tên trong phần API của mình.

| Hàm đề xuất | Chủ module | Bước | Việc |
| --- | --- | --- | --- |
| `evaluateVoucher(transaction, { voucherCode, userId, items, subtotal })` | Cường | 4 | Kiểm tra điều kiện, trả `voucherId`, loại, giá trị, `discountTotal`. Chỉ đọc |
| `quoteShippingForOrder(transaction, { provinceCode, amountAfterDiscount })` | Vũ Huy | 5 | Trả `shippingZone`, `rateVersion`, `shippingFee` |
| `reserveVoucherUsage(transaction, { voucherId, userId, orderId, paymentMethod })` | Cường | 9 | Ghi `voucher_redemptions`; khóa chính theo `order_id` chặn ghi lặp. Chi tiết ở mục 8 |
| `createShipment(transaction, { orderId, actorUserId })` | Vũ Huy | 10 | Tạo `shipments` trạng thái `not_ready` |
| `createCodCollection(transaction, { orderId })` | Vũ Huy | 10 | Chỉ đơn COD; `collection_status = not_collected`, số phải thu đọc từ `grand_total` |

Quy ước chung:
- Truy vấn bằng `new sql.Request(transaction)`, không lấy kết nối mới từ pool.
- Không đạt điều kiện thì ném lỗi có mã (ví dụ `VOUCHER_EXPIRED`, `VOUCHER_LIMIT_REACHED`, `SHIPPING_ADDRESS_INVALID`), không tự bắt lỗi rồi bỏ qua. Service đơn nhận lỗi và rollback.

```js
// Phía service đơn (Quyên) – ví dụ khung
const transaction = new sql.Transaction(pool);
await transaction.begin();
try {
  // bước 1–3: đọc, kiểm tra giỏ, tính tiền hàng
    const voucher = voucherCode
    ? await vouchers.evaluateVoucher(transaction, { voucherCode, userId, items, subtotal })
    : null;
  const discountTotal = voucher ? voucher.discountTotal : 0;
  const quote = await shipping.quoteShippingForOrder(transaction, { provinceCode, amountAfterDiscount: subtotal - discountTotal });
  // bước 6–8: so tổng, ghi orders, order_items
  if (voucher) await vouchers.reserveVoucherUsage(transaction, { voucherId: voucher.voucherId, userId, orderId, paymentMethod });
  await shipping.createShipment(transaction, { orderId, actorUserId: userId });
  // bước 11–12: lịch sử, xóa giỏ
  await transaction.commit();
} catch (error) {
  await transaction.rollback();
  throw error;
}
```

**6. Trường hợp kiểm thử.**
- Giỏ rỗng.
- Số lượng bằng 0, âm hoặc không phải số nguyên.
- Hai khách cùng đặt với một mã voucher khi chỉ còn 1 lượt: chỉ một đơn được dùng mã.
- Thiết kế không thuộc khách.
- Sửa giá hoặc tổng tiền từ trình duyệt.
- Voucher hết hạn, hết lượt hoặc khách đã dùng.
- Đơn sau giảm đủ 300.000đ được miễn phí giao.
- Cố ý gây lỗi sau bước 10, rồi kiểm tra: không còn đơn, không còn lượt voucher, không có `shipments`/`cod_collections`, giỏ còn nguyên.
- Bấm đặt hàng hai lần liên tiếp: chỉ một đơn được tạo, lần sau báo `CART_EMPTY`.

**7. Còn chờ chốt.** Cách sinh `order_code` (mẫu `ML20261207-0001`) an toàn khi nhiều đơn cùng lúc: dùng `SEQUENCE` hay bảng đếm. Huy quyết định khi duyệt script SQL.

## Hợp đồng auth cơ bản — mốc 18:00

Phạm vi: đăng ký/login/logout, phiên, quyền Customer/Admin và đọc danh tính hiện tại. Email ASCII trim/chữ thường; tên bắt buộc, phone tùy chọn; mật khẩu 8–16 code point đủ hoa/thường/số/dấu câu hoặc ký hiệu, không trim/cắt. Sai 5 lần/15 phút chặn 15 phút. Đăng ký xong chuyển login, chưa cấp phiên.

| Route | Đầu vào / xác thực | Thành công | Lỗi |
| --- | --- | --- | --- |
| POST /api/auth/register | email/password/display_name; phone/confirm_password tùy chọn; Origin/Referer tin cậy | 201 data.user={id,email,role,display_name,phone}; customer/active, chưa đặt cookie | 400 VALIDATION_ERROR; 409 EMAIL_IN_USE; 403 CSRF_REJECTED; 503 cấu hình/storage |
| POST /api/auth/login | email/password; Origin/Referer tin cậy | 200 data.user; cookie phiên mới, thu hồi cookie hiện tại | 401 INVALID_CREDENTIALS chung; 429 LOGIN_THROTTLED và Retry-After; 400/403/503 phù hợp |
| POST /api/auth/logout | Cookie phiên; JSON {}; Origin/Referer tin cậy | 200 data=null; thu hồi phiên, xóa cookie | 401 AUTH_REQUIRED; 400/403/503 phù hợp |
| GET /api/auth/me | Cookie phiên; không chọn user bằng body/query/header | 200 data={id,email,role,display_name,phone} của chủ phiên; no-store | 401 AUTH_REQUIRED; 503 cấu hình/storage |

Login báo lỗi định dạng trước truy vấn; dữ liệu đúng định dạng nhưng email chưa đăng ký, mật khẩu sai hoặc tài khoản locked cùng trả “Email hoặc mật khẩu không đúng.”. Cấu hình thiếu/lỗi không tạo phiên giả. Hồ sơ/địa chỉ/reset/email thuộc task 08:30; khung main giữ 501 và không tính là chức năng đã bàn giao. Không thêm route xác nhận reset trong PR 18h.

### Các module dùng chung xác thực mốc 18:00

Chạy schema users/login_attempts, auth_sessions và seed hai Customer/một Admin theo [phiếu bàn giao](../../backend/database/migrations/auth-handoff.md). Cấu hình APP_BASE_URL đúng origin đang dùng và SESSION_SECRET riêng ít nhất 32 byte ngẫu nhiên; các instance dùng cùng secret. Dùng lớp pool mssql sẵn có, không tạo cơ chế đăng nhập riêng cho mỗi module. ID fixture phải lấy từ DB của môi trường đang thử; ID local 1/2/3 không thay ID Azure.

Trên trình duyệt cùng origin, email/password là giá trị lấy từ form; cookie được trình duyệt nhận/gửi tự động:

~~~javascript
await fetch('/api/auth/login', {
  method: 'POST',
  credentials: 'same-origin',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password })
});
const response = await fetch('/api/auth/me', {
  credentials: 'same-origin', cache: 'no-store'
});
const result = await response.json();
// response.ok: result.data là {id,email,role,display_name,phone} của chủ phiên.
// 401: chuyển về trạng thái khách; 503: báo thử lại, không giả là đã đăng xuất.
~~~

HTTPS dùng __Host-memoria_session; localhost HTTP trong development/test dùng memoria_session_dev. Cả hai có HttpOnly, SameSite=Lax, Path=/ và không Domain; JavaScript không đọc hoặc lưu token. Backend tra hash phiên trong SQL, hết hạn sau 30 phút không hoạt động và tối đa 24 giờ. POST logout với JSON {} và cookie sẽ thu hồi phiên rồi xóa cookie. Request thay đổi dữ liệu phải giữ biện pháp chống CSRF của module; không suy ra có cookie là đủ để bỏ kiểm tra nguồn.

Tại backend, dùng [auth.middleware.js](../../backend/src/middlewares/auth.middleware.js) trước [role.middleware.js](../../backend/src/middlewares/role.middleware.js). Ví dụ cùng chốt quyền hiện có trong router Admin (mount tại /api/admin):

~~~javascript
const { requireAuth } = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/role.middleware');
router.get('/dashboard', requireAuth, requireRole('admin'), controller.calculateDashboard);
~~~

Không cookie/phiên hết hạn/thu hồi/tài khoản locked: 401 AUTH_REQUIRED. Phiên Customer vào route Admin: 403 FORBIDDEN. Phiên Admin qua middleware đến handler; dashboard hiện còn trả 501, không dùng kết quả vượt quyền làm bằng chứng dashboard hoàn thành. Sau requireAuth, req.user={id,role} lấy từ SQL và kiểm tra role/status hiện tại mỗi request. Chủ module lấy ID này để kiểm tra quyền sở hữu/trạng thái tài nguyên, không dùng user_id/role client tự khai. Middleware vai trò không tự thay kiểm tra tài nguyên thuộc A hay B.

Kết quả hiện có: [15 ca HTTP/T-SQL riêng](../kiem-thu/bang-chung/auth-sql-local-2026-12-09.json), [header/trình duyệt SQL local](../kiem-thu/bang-chung/auth-header-links-2026-12-09.json) và từng ca tại [sổ kết quả](../kiem-thu/ket-qua.csv). Bộ xác thực đã công bố tại commit b32b08e trên feature/auth-session; các bằng chứng SQL riêng ở trên thuộc bản auth trước lượt đồng bộ main. Huy áp dụng bộ đã thử lên Azure theo đợt rồi các chủ module tự kiểm thử tích hợp lại; không chờ hồ sơ/địa chỉ/email để nhận auth cơ bản.

**7. Cách sinh `order_code` (đề xuất 09/12, chờ Huy xác nhận).** Baseline 09/12 không có `SEQUENCE` hay bảng đếm. Đề xuất: trong giao dịch tạo đơn, ghi `orders` với mã tạm duy nhất, lấy `order_id` vừa tạo, rồi cập nhật `order_code = 'ML' + ngày tạo (yyyyMMdd) + '-' + order_id đủ 6 chữ số`, ví dụ `ML20261209-000123`. `order_id` do SQL Server cấp nên không trùng khi nhiều đơn cùng lúc, không cần thêm bảng. Số sau dấu gạch là số thứ tự chung, không đếm lại từ 1 mỗi ngày.

**8. Voucher tham gia giao dịch (bổ sung 09/12, trả lời Cường).** Tên hàm theo khung code hiện có của Cường trong `backend/src/services/vouchers/`. Cường xác nhận hoặc đổi tên trong phần API của mình.

| Lúc gọi | Hàm | Ai gọi | Việc của hàm |
| --- | --- | --- | --- |
| Tạo đơn, bước 4 (chỉ khi khách nhập mã) | `evaluateVoucher(transaction, { voucherCode, userId, items, subtotal })` | Quyên | Chỉ đọc. Trả `voucherId`, `voucherCode`, `type`, `value`, `discountTotal`. Không đạt thì ném lỗi có mã |
| Tạo đơn, bước 9 (sau khi đã có `order_id`) | `reserveVoucherUsage(transaction, { voucherId, userId, orderId, paymentMethod })` | Quyên | Kiểm tra lại giới hạn lượt rồi ghi `voucher_redemptions`: COD `state = consumed` (ghi `reserved_at`, `consumed_at`); VNPay `state = reserved` |
| Hủy đơn trước `in_production` | `releaseVoucherUsage(transaction, { orderId, actorUserId, reason })` | Quyên, trong giao dịch hủy đơn | Chuyển `state = released`, ghi `released_at`. Đơn không dùng voucher hoặc đã `released` thì không làm gì, không báo lỗi |
| Đơn VNPay quá hạn 24 giờ, chuyển `cancelled` | `releaseVoucherUsage(...)` như trên | Luồng hủy đơn quá hạn | Như dòng trên |
| VNPay thanh toán thành công | `consumeVoucherUsage(transaction, { orderId })` | Vũ Huy, trong giao dịch ghi nhận `paid` | Chuyển `reserved` → `consumed`, ghi `consumed_at`. Gọi lặp không ghi thêm lượt |
`items` gồm các dòng `{ productId, quantity, lineTotal }`. `subtotal` là tổng
tiền hàng do backend tính và dùng để xét `min_order`. Voucher theo sản phẩm
chỉ giảm trên tổng `lineTotal` của các sản phẩm có trong `voucher_products`.

Giảm theo phần trăm làm tròn xuống đến đồng. Mức giảm không vượt tiền hàng đủ
điều kiện hoặc `max_discount` nếu có. Checkout xét miễn phí giao hàng trên
`subtotal - discountTotal`.

Ví dụ với `subtotal = 250000`, `MEMORIA10` trả `discountTotal = 25000` và
`MEMORIA20K` trả `discountTotal = 20000`.

Gọi lại `reserveVoucherUsage` với cùng đơn, voucher và khách hàng không ghi
thêm lượt. `releaseVoucherUsage` chỉ cập nhật lượt đang ở `reserved` hoặc
`consumed`.
Cách truyền giao dịch và xử lý rollback:
- Quyên mở `sql.Transaction`, truyền đúng đối tượng đó làm tham số đầu tiên. Hàm voucher truy vấn bằng `new sql.Request(transaction)`, không lấy kết nối mới từ pool, không gọi `begin`, `commit`, `rollback`.
- Hàm voucher không tự bắt rồi bỏ qua lỗi. Không đạt điều kiện thì ném lỗi có mã, ví dụ `VOUCHER_NOT_FOUND`, `VOUCHER_EXPIRED`, `VOUCHER_MIN_ORDER_NOT_MET`, `VOUCHER_LIMIT_REACHED`, `VOUCHER_ALREADY_USED`.
- Khi tạo đơn bị lỗi ở bất kỳ bước nào, Quyên rollback cả giao dịch. Dòng `voucher_redemptions` vừa ghi ở bước 9 tự mất theo rollback. Vì vậy trong lúc tạo đơn **không gọi** `releaseVoucherUsage`. Hàm này chỉ dùng cho đơn đã commit rồi mới hủy.
- Để hai đơn cùng lúc không vượt 100 lượt tổng hoặc 1 lượt/tài khoản, `reserveVoucherUsage` khóa dòng voucher khi đếm lượt (ví dụ `SELECT … FROM vouchers WITH (UPDLOCK, HOLDLOCK) WHERE voucher_id = @voucherId`) rồi mới ghi. Lượt `released` không tính vào số đã dùng.

**9. API giỏ và đơn đã code (09/12, PR #32).** Mọi route cần đăng nhập; danh tính lấy từ phiên (`req.user`), không nhận `userId` từ body/query.

| Route | Đầu vào chính | Kết quả | Lỗi thường gặp |
| --- | --- | --- | --- |
| `GET /api/cart` | — | `items[]` (giá, phụ thu, thành tiền theo giá hiện hành), `subtotal`, `has_unavailable_items` | `AUTH_REQUIRED` |
| `POST /api/cart/items` | `product_id`, `quantity`, `options {option_code: value_code}`, `personal_note`, `design_id` + `version_id` (SP1–7), `memory_id` (SP7), `combo_group_id` + `components[2]` (SP8) | `cart_item_id`, `merged`, `cart` | `CART_OPTION_REQUIRED`, `CART_OPTION_INVALID`, `CART_DESIGN_NOT_FOUND`, `CART_DESIGN_NOT_READY`, `CART_MEMORY_REQUIRED`, `CART_COMBO_INCOMPLETE` |
| `PATCH /api/cart/items/:itemId` | `quantity` | `cart` | `CART_QUANTITY_INVALID`, `CART_ITEM_NOT_FOUND` |
| `DELETE /api/cart/items/:itemId` | — | `removed`, `cart` | `CART_ITEM_NOT_FOUND` |
| `POST /api/orders` | Như mục 2 | Chi tiết đơn vừa tạo, `confirmation_email` | `CART_EMPTY`, `PRICE_CHANGED` (409, kèm tổng mới), `ORDER_ITEM_UNAVAILABLE`, `ORDER_PHONE_INVALID`, `ORDER_ADDRESS_INVALID`, `SHIPPING_PROVINCE_UNKNOWN`, lỗi `VOUCHER_…` |
| `GET /api/orders` | — | `orders[]` của chính khách, mới nhất trước | `AUTH_REQUIRED` |
| `GET /api/orders/:orderId` | — | Đơn, dòng đơn (bản chụp), thành phần combo, lịch sử. Admin xem được mọi đơn | `ORDER_NOT_FOUND` (cả khi là đơn của người khác) |

Xem trước tổng tiền trước khi đặt: `calculateOrderTotal({ province_code, voucher_code })` dùng cùng công thức với tạo đơn; chưa có route, đề xuất `POST /api/orders/quote` (Huy quyết định). Trang thanh toán gửi lại `grand_total` nhận được làm `expected_total`.

Kiểm thử: `npm test` (`backend/tests/cart.test.js`, `checkout.test.js`, dữ liệu giả); trên SQL Server máy cá nhân: `node --env-file=backend/.env backend/scripts/test-cart-local.js` và `test-order-local.js` (tự rollback, chỉ chạy với localhost).

## Thanh toán, COD và vận chuyển (Vũ Huy)

Trạng thái GĐ2, 08/12: đã code và chạy test đơn vị bằng model giả lập (`backend/tests/shipping-quote.test.js`, `payments-cod.test.js`, `payments-vnpay.test.js`, `shipping-tracking.test.js`). **Chưa** chạy trên SQL Server, **chưa** giao dịch trên VNPay Sandbox thật, **chưa** kiểm chứng callback công khai. Bảng/cột theo hợp đồng dữ liệu nhóm GĐ2; script SQL chờ Huy chốt.

Quy ước chung: `grand_total` là nguồn duy nhất của số tiền phải thu; không nhận tổng tiền từ client. `payment_status` của đơn chỉ dùng `unpaid`, `paid`, `needs_review`, `refund_requested`, `refunded`. Không đổi `order_status` (Quyên). Trạng thái giao hàng không tự đổi thanh toán/COD.

### Hàm dùng trong transaction tạo đơn (bàn giao Quyên)

Các hàm nhận transaction đang mở, chỉ đọc/ghi qua transaction đó, không commit/rollback; lỗi ném `AppError` có mã để service đơn rollback.

| Hàm | Tệp | Bước | Đầu vào | Đầu ra |
| --- | --- | --- | --- | --- |
| `quoteShippingForOrder(transaction, { provinceCode, amountAfterDiscount })` | `services/shipping/quote.service.js` | 5 | `amountAfterDiscount = subtotal − discount_total` do backend tính, số nguyên VND ≥ 0 | `{ shippingZone, rateVersion, rateApprovalStatus, baseFee, freeThreshold, freeShippingApplied, shippingFee }` |
| `createShipment(transaction, { orderId, actorUserId? })` | `services/shipping/tracking.service.js` | 10 | `orderId` của đơn vừa ghi | Lô `not_ready`, `carrier`/`tracking_code` = `null`; gọi lặp trả lô cũ (`created: false`) |
| `createCodCollection(transaction, { orderId })` | `services/payments/cod.service.js` | 10, chỉ COD | `orderId`; đơn phải `payment_method = COD` | `{ cod_id, collection_status: 'not_collected', amount_due (= grand_total), payment_status: 'unpaid', created }` |

Tên `quoteShipping` trong bảng đề xuất của Quyên đã là thao tác HTTP `POST /api/shipping/quote`, nên hàm trong transaction đặt tên `quoteShippingForOrder`. Lỗi có thể nhận: `SHIPPING_ADDRESS_INVALID`, `SHIPPING_PROVINCE_UNKNOWN` (400), `SHIPPING_AMOUNT_INVALID` (400), `SHIPPING_RATE_UNAVAILABLE`/`SHIPPING_RATE_INVALID` (503), `ORDER_NOT_FOUND` (404), `PAYMENT_METHOD_MISMATCH` (400), `TRANSACTION_REQUIRED` (500).

```js
const { quoteShippingForOrder, createShipment } = require("../shipping.service");
const { createCodCollection } = require("../payments.service");
const shipping = await quoteShippingForOrder(transaction, { provinceCode, amountAfterDiscount: subtotal - discountTotal });
// ghi orders: shipping_zone = shipping.shippingZone, rate_version = shipping.rateVersion, shipping_fee = shipping.shippingFee
await createShipment(transaction, { orderId, actorUserId: userId });
if (paymentMethod === "COD") await createCodCollection(transaction, { orderId });
```

Quy tắc phí: phí theo vùng của `provinces.zone_code` và bản `shipping_rates` đang hiệu lực (ưu tiên `approved`, không dùng `retired`); tính một lần mỗi đơn; không cộng `surcharge`; `amountAfterDiscount ≥ free_threshold` thì `shippingFee = 0`; `free_threshold` NULL thì không miễn phí. Mã tỉnh không có trong danh mục thì báo lỗi, không tự đoán vùng.

### POST `/api/shipping/quote`

Quyền: đã đăng nhập. Đầu vào: `{ "province_code": "79" }` (bắt buộc, chữ/số ≤ 10 ký tự); `province`, `ward`, `district`, `address_detail` nếu gửi phải là chuỗi. Không nhận số tiền sau voucher từ trình duyệt, nên API này **không** xét miễn phí; phí cuối chốt ở `quoteShippingForOrder` khi tạo đơn.

```json
{ "success": true, "data": { "province_code": "79", "province_name": "TP. Hồ Chí Minh", "zone_code": "Z1", "zone_name": "TP. Hồ Chí Minh",
  "rate_version": "v2", "rate_approval_status": "draft", "fee": 20000,
  "free_shipping": { "evaluated": false, "threshold": 300000, "reason": "Miễn phí giao hàng chỉ được xét khi tạo đơn, dựa trên số tiền sau voucher do hệ thống tính." } } }
```

```json
{ "success": false, "error": { "code": "SHIPPING_PROVINCE_UNKNOWN", "message": "Chưa hỗ trợ giao tới khu vực này (mã tỉnh/thành không có trong danh mục)." }, "requestId": "..." }
```

Ví dụ số liệu trên là dữ liệu thử (biểu phí hợp đồng nhóm: Z1 20.000đ, Z2 30.000đ, Z3 40.000đ, ngưỡng 300.000đ); mã tỉnh lấy theo danh mục `provinces` của nhóm.

### POST `/api/payments/cod`

Quyền: chủ đơn hoặc Admin. Đầu vào `{ "order_id": 1204 }`; mọi trường số tiền client gửi đều bị bỏ qua. Điều kiện: đơn tồn tại, `payment_method = COD`, chưa hủy. Gọi lặp không tạo bản ghi thứ hai (`created: false`). Dữ liệu lưu: `cod_collections(order_id, collection_status = 'not_collected')`.

```json
{ "success": true, "data": { "order_id": 1204, "order_code": "ML20261208-0001", "payment_method": "COD", "payment_status": "unpaid",
  "amount_due": 249000, "cod_id": 501, "collection_status": "not_collected", "created": true } }
```

Lỗi: `ORDER_ID_INVALID` 400, `PAYMENT_METHOD_MISMATCH` 400, `FORBIDDEN` 403, `ORDER_NOT_FOUND` 404, `ORDER_NOT_ACTIVE` 409.

### Xác nhận thu COD — `recordCodCollection(command)` (service cho Admin, bàn giao Cường)

Chưa có route riêng; Cường gọi service khi ghép màn hình Admin. `command = { user, body: { order_id, collected_amount, collected_at, evidence_ref, note? } }`. Chỉ `user.role = 'admin'`. Điều kiện: đơn COD, đã có bản ghi `not_collected`, `payment_status = unpaid`, lô vận chuyển `delivered`; `collected_at` không ở tương lai; `evidence_ref` bắt buộc. Không so `collected_at` với `shipments.delivered_at`, vì `delivered_at` là lúc Admin ghi nhận trạng thái chứ không phải lúc giao thực tế. Thu đủ (`collected_amount = grand_total`): `collection_status = collected`, `payment_status = paid`. Lệch tiền: bắt buộc `note`, `collection_status = mismatch`, `payment_status = needs_review`, không sửa `grand_total`. Lưu `collected_amount`, `collected_at`, `confirmed_by`, `confirmed_at`, `evidence_ref`, `note`.
Lỗi: `AUTH_REQUIRED` 401, `FORBIDDEN` 403, `COD_AMOUNT_INVALID`/`COD_EVIDENCE_REQUIRED`/`COD_COLLECTED_AT_INVALID`/`COD_NOTE_REQUIRED` 400, `COD_NOT_REGISTERED`/`ORDER_NOT_FOUND` 404, `SHIPMENT_NOT_DELIVERED`/`COD_ALREADY_CONFIRMED`/`PAYMENT_STATUS_CONFLICT` 409.

### POST `/api/payments/vnpay/create`

Quyền: chủ đơn (hoặc Admin). Đầu vào `{ "order_id": 1203, "bank_code"?: "NCB", "locale"?: "vn"|"en" }`. Điều kiện: `payment_method = VNPAY`, `payment_status = unpaid`, `order_status = awaiting_payment`, chưa quá `payment_due_at` (mặc định `created_at` + 24 giờ). Số tiền = `grand_total` (gửi VNPay ×100). Mỗi lần thử một `txn_ref` mẫu `ML{order_id}T{attempt_no}` (VNPay quy định `vnp_TxnRef` chỉ chữ/số nên không dùng dấu `-`). URL hết hạn sau 15 phút (không vượt hạn thanh toán của đơn). Có lần thử `pending` còn hạn thì dùng lại (`reused: true`); lần thử quá hạn chuyển `expired`. Dữ liệu lưu: `payment_attempts` (`provider = VNPAY`, `environment = sandbox`, `currency = VND`, `status = pending`, `reconciliation_status = not_required`).

```json
{ "success": true, "data": { "order_id": 1203, "order_code": "ML20261208-0010", "attempt_id": 9001, "attempt_no": 1, "txn_ref": "ML1203T1",
  "amount": 278000, "environment": "sandbox", "expires_at": "2026-12-08T10:15:00.000Z", "reused": false,
  "payment_url": "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?vnp_Amount=27800000&...&vnp_SecureHash=..." } }
```

Lỗi: `ORDER_ID_INVALID`/`VNPAY_INPUT_INVALID`/`CLIENT_IP_UNAVAILABLE`/`PAYMENT_METHOD_MISMATCH` 400, `FORBIDDEN` 403, `ORDER_NOT_FOUND` 404, `ORDER_ALREADY_PAID`/`PAYMENT_UNDER_REVIEW`/`ORDER_NOT_PAYABLE`/`PAYMENT_WINDOW_EXPIRED`/`ORDER_AMOUNT_INVALID` 409, `VNPAY_NOT_CONFIGURED` 503.

Cấu hình (đọc từ biến môi trường, không ghi giá trị vào mã/tài liệu): `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET`, `VNPAY_RETURN_URL`, `VNPAY_PAYMENT_URL`. `VNPAY_PAYMENT_URL` là tên đề xuất trong đặc tả GĐ1, **chờ Yến xác nhận** và Huy bổ sung vào `backend/.env.example`. Mã chỉ chấp nhận cổng `sandbox.vnpayment.vn`. `VNPAY_IPN_URL` đăng ký trên cổng merchant, không gửi trong yêu cầu.

Chữ ký (theo tài liệu VNPay API 2.1.0, `sandbox.vnpayment.vn/apis/docs/thanh-toan-pay/pay.html`): sắp xếp tham số `vnp_*` theo tên, nối `urlencode(key)=urlencode(value)` bằng `&` (khoảng trắng thành `+`), ký HMAC-SHA512 bằng Hash Secret, mã hex; khi xác minh bỏ `vnp_SecureHash`, `vnp_SecureHashType`, so sánh an toàn thời gian.

### GET `/api/payments/vnpay/return`

Công khai, **chỉ đọc**: kiểm tra chữ ký rồi trả trạng thái do backend lưu (IPN ghi). Không ghi `paid`, không đổi lần thử/đơn. `display_status`: `paid_verified`, `awaiting_verification` (IPN chưa đến), `failed`, `cancelled`, `expired`, `under_review`. `gateway_reported_success` chỉ để tham khảo.

```json
{ "success": true, "data": { "order_id": 1203, "order_code": "ML20261208-0010", "txn_ref": "ML1203T1", "amount": 278000, "environment": "sandbox",
  "attempt_status": "pending", "payment_status": "unpaid", "display_status": "awaiting_verification", "message": "Đang xác minh thanh toán…",
  "verified_at": null, "gateway_reported_success": true } }
```

Lỗi: `VNPAY_RETURN_INVALID`/`VNPAY_SIGNATURE_INVALID` 400, `PAYMENT_ATTEMPT_NOT_FOUND` 404, `VNPAY_NOT_CONFIGURED` 503.

### GET `/api/payments/vnpay/ipn`

Công khai (VNPay gọi server-to-server, cần HTTPS công khai). Phản hồi theo định dạng VNPay, **không** bọc `{success,data}`: `{"RspCode":"00","Message":"Confirm Success"}`. Thiếu cấu hình VNPay thì trả 503 theo mẫu lỗi chung.

| Tình huống | RspCode | Lần thử | `payment_status` đơn | `payment_events.processing_result` |
| --- | --- | --- | --- | --- |
| P1 thành công hợp lệ | 00 | `succeeded` | `unpaid → paid` (một lần) | `applied` |
| P2 thất bại / P3 khách hủy (mã 24) / mã 11 | 00 | `failed` / `cancelled` / `expired` | giữ `unpaid` | `applied` |
| P5 IPN lặp hoặc đồng thời | 02 | giữ nguyên | giữ nguyên | `duplicate` |
| P6 sai chữ ký | 97 | giữ nguyên | giữ nguyên | `rejected` |
| P7 `txn_ref` không tồn tại / không thuộc đơn VNPay | 01 | — | giữ nguyên | `rejected` |
| P8 sai số tiền | 04 | `needs_review`, `amount_matched = 0`, đối soát `pending` | `unpaid → needs_review` | `applied` |
| P9 thành công sau khi đơn hủy / quá 24 giờ | 00 | `needs_review`, đối soát `pending` | `unpaid → needs_review`; `order_status` giữ nguyên | `applied` |
| P10 lần thử thứ hai cùng thành công | 00 | `needs_review`, ghi chú thanh toán trùng | giữ `paid` | `applied` |
| Thiếu tham số / lỗi xử lý | 99 | giữ nguyên (rollback) | giữ nguyên | `rejected` hoặc không ghi |

Chống lặp: đọc lần thử theo `txn_ref` không khóa để lấy `order_id`, rồi trong transaction khóa dòng đơn trước, dòng lần thử sau (cùng thứ tự với tạo yêu cầu); sau khi khóa kiểm tra lại quan hệ `txn_ref` ↔ `order_id` (đổi thì trả 99) và trạng thái lần thử; chỉ `UPDATE ... WHERE status IN (...)` và `payment_status = 'unpaid'` mới được ghi. Thành công chỉ khi `vnp_ResponseCode = 00` **và** `vnp_TransactionStatus = 00`. `raw_params` lưu đã bỏ chữ ký.

### GET `/api/shipping/:orderId`

Quyền: chủ đơn hoặc Admin. Trả lô vận chuyển, `allowed_next_statuses`, lịch sử trạng thái, các lần giao thất bại. Không trả thông tin thanh toán. ID nhân viên (`updated_by`, `delivery_attempts[].recorded_by`) chỉ trả khi `user.role = 'admin'`; khách hoặc vai trò không xác định thì không có hai trường này.

```json
{ "success": true, "data": { "shipment_id": 7001, "order_id": 1204, "order_code": "ML20261208-0001", "status": "ready_to_ship", "carrier": null,
  "tracking_code": null, "shipped_at": null, "delivered_at": null, "attempt_count": 0, "allowed_next_statuses": ["shipping"],
  "history": [{ "from_status": null, "to_status": "not_ready", "reason": "Tạo đơn", "created_at": "..." }], "delivery_attempts": [] } }
```

Lỗi: `ORDER_ID_INVALID` 400, `FORBIDDEN` 403, `ORDER_NOT_FOUND`/`SHIPMENT_NOT_FOUND` 404.

### Cập nhật vận chuyển — `updateShipment(command)` (service cho Admin, bàn giao Cường)

Chưa có route riêng. `command = { user, body: { order_id, to_status?, tracking_code?, carrier?, reason?, failure_reason?, next_action?, attempted_at? } }`. Chỉ Admin. Điều kiện chuyển: `not_ready → ready_to_ship → shipping → delivered`; `shipping → delivery_failed → shipping` (giao lại). Không nhảy bước, không lặp trạng thái, không cập nhật đơn đã hủy. `delivery_failed` bắt buộc `failure_reason` và `next_action`, ghi `delivery_attempts`. Mỗi lần đổi trạng thái ghi `shipment_status_history` (người, lý do, thời điểm). `shipping` ghi `shipped_at` lần đầu; `delivered` ghi `delivered_at`; `attempt_count` tăng khi `delivered`/`delivery_failed`. Chỉ nhập `tracking_code` thực tế (không đổi trạng thái thì không ghi lịch sử); không tạo mã giả, không tự chọn hãng. `returning`/`returned` chưa dùng.
Lỗi: `AUTH_REQUIRED` 401, `FORBIDDEN` 403, `SHIPMENT_STATUS_INVALID`/`SHIPMENT_INPUT_INVALID`/`DELIVERY_FAILURE_DETAILS_REQUIRED` 400, `ORDER_NOT_FOUND`/`SHIPMENT_NOT_FOUND` 404, `SHIPMENT_STATUS_UNCHANGED`/`SHIPMENT_TRANSITION_INVALID`/`ORDER_CANCELLED`/`SHIPMENT_CHANGED` 409.

### Còn chờ người phụ trách

- Huy: kiểm tra và áp dụng các script SQL Vũ Huy đã chuẩn bị (chưa áp dụng, chưa chạy trên SQL Server/Azure SQL), số thứ tự tạm chờ Huy thống nhất:
  - `backend/database/migrations/001-shipping-payments-schema.sql`: tạo 9 bảng `shipping_zones`, `provinces`, `shipping_rates`, `cod_collections`, `payment_attempts`, `payment_events`, `shipments`, `delivery_attempts`, `shipment_status_history` với `UNIQUE(txn_ref)`, `UNIQUE(order_id, attempt_no)`, chỉ mục duy nhất có lọc `payment_attempts(order_id) WHERE status = 'succeeded'`, `UNIQUE(cod_collections.order_id)`, `UNIQUE(shipments.order_id)`, `UNIQUE(delivery_attempts.shipment_id, attempt_no)`, `payment_events.attempt_id` cho phép NULL, `raw_params` kiểm tra `ISJSON`. Dừng nếu chưa có `users`, `orders` hoặc các cột `orders` code cần.
  - `002-shipping-zones-seed.sql`: ba vùng Z1/Z2/Z3.
  - `003-provinces-zone-seed.sql`: 34 tỉnh/thành theo vùng; **chờ danh mục mã tỉnh** (Yến), cột mã đang để trống nên script dừng.
  - `004-shipping-rates-draft-seed.sql`: biểu phí Z1 20.000đ, Z2 30.000đ, Z3 40.000đ, ngưỡng miễn phí 300.000đ, trạng thái `draft`; **chờ Huy** xác nhận ngày hiệu lực và tên phiên bản; phê duyệt (`approved_by`, `approved_at`) chỉ ghi khi Huy duyệt thực tế.
  - `005-cod-shipment-test-data.sql`: dữ liệu thử COD/vận chuyển (5 trạng thái giao, COD `not_collected`, tùy chọn COD `mismatch`); **chờ đơn thử COD** (Quyên) và tài khoản Admin thử (Quang).
- Quyên (phối hợp Huy): `payment_status` (`unpaid`/`paid`/`needs_review`/`refund_requested`/`refunded`) và `payment_due_at` đã có trong hợp đồng tạo đơn GĐ2 (bước 7 ở trên); `payment_status_updated_at` (DATETIME2 UTC) chưa được thể hiện trong hợp đồng GĐ2 nhưng code Vũ Huy đang ghi khi đổi trạng thái thanh toán, cần thống nhất trước khi áp dụng `001`. Đầu vào `POST /api/orders` có cả `province_code` và `province`; phí giao tính theo `province_code` lấy từ đầu vào giao dịch (bước 5), nên báo phí không phụ thuộc cách `orders` lưu tỉnh/thành. Schema `orders` thực tế chưa có để xác minh.
- Yến: xác nhận tên biến `VNPAY_PAYMENT_URL`. Huy: cấu hình giá trị thật, `trust proxy` trên Vercel để `req.ip` đúng.
- Quang: gắn `req.user = { id, role }`; xác nhận vai trò `admin` là vai trò xác nhận thu COD.
- Quyên: service trạng thái đơn chuyển `awaiting_payment → pending_review` sau khi đơn `paid` (IPN không tự đổi `order_status`); gọi ba hàm transaction ở trên.
- Cường: route/màn hình Admin gọi `recordCodCollection`, `updateShipment`.
