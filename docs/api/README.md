# Danh mục API và hồ sơ tích hợp Memoria Lab

## Tra hợp đồng hiện hành

Đối chiếu [tuyến backend](../../backend/src/routes/) và [đặc tả nghiệp vụ](../../REQUIREMENTS.md) trước khi tích hợp. Các mô tả theo mốc bàn giao phía dưới lưu kết quả từng PR.

- [Tài khoản, Google và OTP](account-otp-social.md), [Thiết kế của tôi](account-designs.md).
- [Đơn và checkout](../../backend/src/routes/orders.routes.js), [hủy đơn](order-cancellation-request.md), [VNPay](../../backend/src/routes/payments.routes.js) và [vận chuyển](../../backend/src/routes/shipping.routes.js).
- [Sản phẩm](../../backend/src/routes/products.routes.js), [giỏ hàng](../../backend/src/routes/cart.routes.js), [thiết kế](../../backend/src/routes/designs.routes.js) và [voucher](../../backend/src/routes/vouchers.routes.js).
- [Kỷ niệm](../../backend/src/routes/memories.routes.js), [tải tệp](../../backend/src/routes/uploads.routes.js), [Liên hệ](../../backend/src/routes/contact.routes.js) và [Admin](../../backend/src/routes/admin.routes.js).
- [Đề xuất sản phẩm cá nhân hóa trên trang chủ](../recommendation/api-documentation.md) (Vũ Huy; bộ tài liệu đầy đủ ở [docs/recommendation](../recommendation/README.md)).

### Các API bổ sung ở bản hiện hành

| Phương thức | Đường dẫn | Chức năng |
| --- | --- | --- |
| GET | `/api/auth/social`, `/api/auth/social/linked` | Đọc cấu hình đăng nhập ngoài và OTP đăng ký. Route `linked` chỉ trả trạng thái liên kết của Customer đang đăng nhập. |
| POST, GET | `/api/auth/social/google/start`, `/api/auth/social/google/callback` | Bắt đầu và hoàn tất Google OAuth. Chế độ liên kết yêu cầu phiên Customer. |
| DELETE | `/api/auth/social/google` | Hủy liên kết Google sau khi xác nhận mật khẩu Memoria Lab. |
| POST, DELETE | `/api/auth/me/deletion-code`, `/api/auth/me` | Gửi OTP và xác nhận xóa tài khoản. Hai bước yêu cầu phiên Customer và kiểm tra điều kiện xóa. |
| GET, POST | `/api/recommendations`, `/api/recommendations/events` | Đọc gợi ý theo ngữ cảnh và ghi sự kiện hợp lệ. |
| GET, POST | `/api/designs` | Liệt kê hoặc tạo thiết kế của Customer. |
| GET, PUT | `/api/designs/:designId` | Đọc hoặc cập nhật thiết kế của đúng chủ. |
| POST | `/api/designs/:designId/versions` | Lưu một phiên bản mới. Xem [tuyến thiết kế](../../backend/src/routes/designs.routes.js) để tra các endpoint xuất và đọc tài nguyên. |

## Loại bỏ API duyệt thiết kế lỗi thời

Ba route POST sau đã bị loại bỏ, không còn là API được hỗ trợ:

- `/api/admin/orders/:orderId/approve`
- `/api/admin/orders/:orderId/request-revision`
- `/api/orders/:orderId/revisions`

Với phiên đúng quyền, các URL này trả `404 API_NOT_FOUND` qua xử lý API không tồn tại, không còn trả 501 hoặc thành công giả. Middleware xác thực/phân quyền chung của Admin vẫn có thể trả 401/403 trước khi tới xử lý 404.

Thanh toán VNPay thành công chuyển `awaiting_payment` → `approved` (Chờ sản xuất) trong transaction hiện có. Không có bước duyệt/sửa thiết kế sau đặt hàng. Giữ schema, dữ liệu lịch sử, các mã `pending_review`/`needs_revision` và phiên bản thiết kế đã mua. Không thay API [duyệt/từ chối yêu cầu hủy đơn](order-cancellation-request.md), [chuyển trạng thái sản xuất](admin-order-status.md) hoặc tải file SP7/SP8.

## Hồ sơ API theo các mốc bàn giao

> Các trạng thái kiểm thử và mô tả COD trong phần này phản ánh từng mốc lưu hồ sơ. Tra danh mục hiện hành ở đầu tài liệu để tích hợp. Checkout hiện hành chỉ dùng VNPay Sandbox.
>
> Cập nhật 11/12/2026: tài liệu hợp đồng tích hợp các PR nền #28/#32/#34/#43. Trạng thái code trên từng nhánh có thể khác bảng tổng hợp; chưa xác nhận đã triển khai hoặc nghiệm thu toàn luồng. GĐ3 tiếp tục nối camera/upload, Studio và giỏ. Giữ tên trường theo baseline; chỉ VNPay, bỏ duyệt thiết kế. File in chỉ tải khi đúng chủ, phiên bản đã thanh toán và file sẵn sàng.


Đọc [điểm nối và trách nhiệm](../quyet-dinh-ky-thuat.md). Danh mục bên dưới mô tả route hiện có; không tự thêm endpoint chỉ vì một ví dụ trong đặc tả thành viên khác dùng tên khác. Chủ module chốt hợp đồng API với người sử dụng; Huy kiểm soát tên bảng/cột/quan hệ, Yến chuẩn bị mã lớp kết nối mssql, Huy cấu hình kết nối thực tế. Chủ module tự cập nhật đúng phần của mình trong tài liệu này; Huy điều phối merge khi nhiều PR đụng cùng đoạn, không ghi đè hợp đồng của nhau. Các kết quả/endpoint đã chạy phải được giữ nguyên khi cập nhật tài liệu.

Thành công `{success:true,data:...}`; lỗi `{success:false,error:{code,message},requestId}`.
Tiền VND là số nguyên, không nhận tổng tiền client làm giá chuẩn. Tên trường cuối phải khớp đặc tả và từ điển SQL.
`401` chưa xác thực, `403` sai quyền, `400` đầu vào sai, `404` không tồn tại, `501` chưa triển khai, `503` dịch vụ chưa sẵn sàng.

`GET /api/health`: chỉ server. `GET /api/ready`: truy vấn SQL thật, không kiểm chứng schema nghiệp vụ.
Đăng ký/login/logout, phiên và đọc danh tính đã có code, thử với storage giả lập và HTTP/T-SQL thật trên SQL Server riêng MemoriaLab_AuthTest; giao diện đã nối API và thử trình duyệt local. Azure/Vercel chưa nghiệm thu. Các nghiệp vụ khác chưa làm vẫn trả 501; đường riêng tư yêu cầu phiên server hợp lệ.
Upload đã có code tạo lượt tải, hoàn tất và đọc file riêng tư; chưa nghiệm thu kho R2 và luồng đăng nhập/upload thật trên môi trường triển khai.
Callback VNPay không yêu cầu đăng nhập nhưng khi triển khai **bắt buộc** xác minh chữ ký/số tiền/mã đơn và chống lặp.

**Auth GĐ2 mốc 18h:** đăng ký/login/logout, phiên, đọc danh tính và quyền; xem [module auth](../architecture/modules/auth.md#chuẩn-bị-triển-khai-gđ2). Hồ sơ/địa chỉ/đổi hoặc khôi phục mật khẩu và email thuộc task 08:30, được bổ sung trong lượt quản lý tài khoản. Kết quả SQL riêng không xác nhận Azure/Render. Đặc tả GĐ1 giữ tại [tài khoản và quyền](../giai-doan-1/quang-tai-khoan-phan-quyen.md).

| Phương thức | Đường dẫn | Chủ module | Trạng thái |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Quang | Đã viết và thử SQL riêng; cần Origin/Referer tin cậy; Azure chưa nghiệm thu |
| POST | `/api/auth/login` | Quang | Đã viết và thử SQL riêng; cần Origin/Referer, cấu hình auth và SQL; Azure chưa nghiệm thu |
| POST | `/api/auth/logout` | Quang | Đã thử thu hồi phiên/cookie trên SQL riêng; cần xác thực và Origin/Referer tin cậy; Azure chưa nghiệm thu |
| POST | `/api/auth/password-reset` | Quang | Ghi yêu cầu gửi liên kết, phản hồi chung; SQL riêng đã thử, gửi email thật chưa nghiệm thu |
| POST | `/api/auth/password-reset/complete` | Quang | Token một lần, đổi mật khẩu, thu hồi phiên và xếp thông báo email |
| GET | `/api/auth/me` | Quang | Đã thử đọc phiên/danh tính trên SQL riêng; cần xác thực; Azure chưa nghiệm thu |
| PATCH | `/api/auth/me` | Quang | Sửa hồ sơ chính chủ, cần phiên và Origin/Referer tin cậy |
| POST | `/api/auth/password-change` | Quang | Đổi mật khẩu chính chủ và thu hồi các phiên |
| GET | `/api/auth/avatar` | Quang | URL ảnh đại diện có hạn của chủ phiên; chưa có ảnh trả URL null |
| POST | `/api/auth/avatar/uploads` | Quang | Xin lượt tải avatar riêng; cần phiên và Origin/Referer tin cậy |
| POST | `/api/auth/avatar/uploads/:fileId/complete` | Quang | Kiểm tra nội dung ảnh và gắn avatar chính chủ |
| GET | `/api/auth/addresses` | Quang | Đọc sổ chính chủ và danh mục tỉnh/thành |
| POST | `/api/auth/addresses` | Quang | Thêm địa chỉ của chủ phiên |
| PATCH | `/api/auth/addresses/:addressId` | Quang | Sửa địa chỉ hoặc đặt làm mặc định |
| DELETE | `/api/auth/addresses/:addressId` | Quang | Xóa địa chỉ chính chủ; chọn địa chỉ thay thế nếu cần |
| GET | `/api/products` | Kim Anh | Đã code; test unit mock; chưa xác minh SQL Server thật; công khai |
| GET | `/api/products/:productId` | Kim Anh | Đã code; test unit mock; chưa xác minh SQL Server thật; công khai |
| POST | `/api/designs` | Vanh | Tạo thiết kế thuộc Customer đang đăng nhập. |
| GET | `/api/designs/:designId` | Vanh | Đọc thiết kế của đúng chủ. |
| PUT | `/api/designs/:designId` | Vanh | Cập nhật thiết kế của đúng chủ. |
| POST | `/api/designs/:designId/versions` | Vanh | Chưa triển khai; cần xác thực |
| POST | `/api/designs/:designId/export` | Vanh | Chưa triển khai; cần xác thực |
| GET | `/api/cart` | Quyên | Đã code, thử trên SQL local (PR #32, chờ merge); cần xác thực |
| POST | `/api/cart/items` | Quyên | Đã code, thử trên SQL local (PR #32, chờ merge); cần xác thực |
| PATCH | `/api/cart/items/:itemId` | Quyên | Đã code, thử trên SQL local (PR #32, chờ merge); cần xác thực |
| DELETE | `/api/cart/items/:itemId` | Quyên | Đã code, thử trên SQL local (PR #32, chờ merge); cần xác thực |
| GET | `/api/orders` | Quyên | Đã code, thử trên SQL local (PR #32, chờ merge); cần xác thực |
| POST | `/api/orders` | Quyên | Đã code đơn VNPay chờ thanh toán (nhóm bỏ COD 10/12); voucher chờ Cường (PR #32, chờ merge); cần xác thực |
| GET | `/api/orders/:orderId` | Quyên | Đã code, thử trên SQL local (PR #32, chờ merge); cần xác thực |
| POST | `/api/orders/:orderId/cancel` | Quyên | Chưa triển khai; cần xác thực |
| GET | `/api/memories/editor/:orderItemId` | Huy | Đọc trang của chủ đơn SP7 đã thanh toán. [API ảnh và SVG](memory-order-handoff.md) |
| POST | `/api/memories` | Huy | Lưu nội dung vào trang của dòng SP7 đã cấp |
| GET | `/api/memories/shared/:shareCode` | Huy | Đọc nội dung công khai khi link còn hiệu lực |
| PATCH | `/api/memories/:memoryId` | Huy | Chủ đơn sửa hoặc bật chia sẻ |
| POST | `/api/memories/:memoryId/disable` | Huy | Chủ đơn tắt chia sẻ |
| POST | `/api/payments/vnpay/create` | Vũ Huy | Đã code, test đơn vị bằng mock; chưa tích hợp CSDL/Sandbox; cần xác thực |
| GET | `/api/payments/vnpay/return` | Vũ Huy | Đã code, test đơn vị bằng mock; chỉ đọc; công khai/callback |
| GET | `/api/payments/vnpay/ipn` | Vũ Huy | Đã code, test đơn vị bằng mock; chưa kiểm chứng callback công khai; công khai/callback |
| POST | `/api/payments/cod` | Vũ Huy | Đã code, test đơn vị bằng mock; chưa tích hợp CSDL; cần xác thực |
| POST | `/api/shipping/quote` | Vũ Huy | Đã code, test đơn vị bằng mock; chưa tích hợp CSDL; cần xác thực |
| GET | `/api/shipping/:orderId` | Vũ Huy | Đã code, test đơn vị bằng mock; chưa tích hợp CSDL; cần xác thực |
| POST | `/api/vouchers/quote` | Cường | Có route; cần xác thực |
| POST | `/api/orders/quote` | Quyên | Xem trước tổng tiền và mã giảm giá trước khi đặt (`province_code`, `voucher_code`); trang thanh toán dùng route này |
| POST | `/api/uploads` | Yến | Đã có code; chờ xác thực, migration và cấu hình R2 |
| POST | `/api/uploads/:fileId/complete` | Yến | Đã có code; chờ xác thực, migration và cấu hình R2 |
| GET | `/api/uploads/:fileId` | Yến | Đã có code; chờ xác thực, migration và cấu hình R2 |
| GET | `/api/assets` | Cường | Chưa triển khai; công khai/callback |
| GET | `/api/reviews/products/:productId` | Kim Anh | Chưa triển khai; công khai/callback |
| POST | `/api/reviews/products/:productId` | Kim Anh | Đã có code; cần xác thực Customer và đơn hoàn thành |
| GET | `/api/admin/reviews` | Kim Anh + Quang | Đã có code; Admin lọc theo sản phẩm/trạng thái |
| PATCH | `/api/admin/reviews/:reviewId/status` | Kim Anh + Quang | Đã có code; Admin ẩn/hiện review |
| GET | `/api/admin/dashboard` | Cường | Đã kiểm tra trên Cốc Cốc và SQL local: Customer trả 403, Admin trả 200, số liệu SQL/API/UI khớp |
| GET | `/api/admin/orders` | Cường | Chưa triển khai; cần xác thực |
| GET | `/api/admin/orders/:orderId/print` | Cường | Chưa triển khai; cần xác thực |

Trước khi bật một endpoint, chủ phần việc bổ sung bảng: yêu cầu đầu vào, phản hồi, dữ liệu cần lưu,
quyền sở hữu, điều kiện trạng thái, lỗi và ví dụ. Admin gọi service nghiệp vụ của chủ module;
không viết công thức tiền/trạng thái đơn thứ hai trong `admin.service.js`.


## Danh mục sản phẩm (Kim Anh)

Hai endpoint đọc catalog dùng envelope chung `{ success: true, data }`; lỗi theo middleware chung.

### GET `/api/products`

Query tùy chọn:

- `search`: tìm theo tên, mô tả và thông tin trong `specs_json`.
- `category`: `photostrip`, `cards`, `frames`, `combo`.
- `material`, `physical_size`, `theme`: lọc thuộc tính sản phẩm.
- `has_qr=true` chỉ lấy sản phẩm có thành phần `product_components.has_qr = 1`; `has_qr=false` lấy sản phẩm không có thành phần QR. Bỏ tham số để xem cả hai. Trong bộ dữ liệu mẫu hiện hành chỉ sản phẩm ID 7 có QR.
- `min_price`, `max_price`: khoảng giá VND, số nguyên không âm.
- `sort`: `price_asc`, `price_desc`, `name_asc`, `name_desc`; mặc định `name_asc`.

Ví dụ: `GET /api/products?category=photostrip&material=Gi%E1%BA%A5y%20%E1%BA%A3nh%20b%C3%B3ng&sort=price_asc`.

Mỗi sản phẩm trả về `id`, `name`, `price` (giá gốc VND), `category`, `description`, `image`, `gallery`, `filterAttributes`, `specs`, và `options` (mã/nhãn nhóm lựa chọn, giá trị và phụ thu đang hoạt động). Kết quả chỉ gồm sản phẩm đang hoạt động.

### GET `/api/products/:productId`

- ID phải là số nguyên dương an toàn; sai định dạng trả `400 INVALID_PRODUCT_ID`.
- Không tìm thấy hoặc sản phẩm ngừng hoạt động trả `404 PRODUCT_NOT_FOUND`.
- Ngoài các trường catalog, chi tiết có `detailDescription`, `previewOptions`, `options` (mã lựa chọn, nhóm, nhãn, phụ thu), và `photoUploadGroups` lấy từ `product_components`.
- Chi tiết còn trả `studioTemplates` lấy từ `template_products` + phiên bản active mới nhất của `templates` theo đúng sản phẩm/thành phần; mỗi phần tử có `templateId`, `templateCode`, `templateVersion`, `name`, `physicalSize`, `componentNo`, `config` (JSON cấu hình canvas). `photoUploadGroups` trả thêm `componentNo` và `physicalSize` để phân biệt các thành phần combo. Studio gọi endpoint chi tiết sau khi chọn sản phẩm; endpoint danh sách không trả cấu hình template.

Giá trong catalog/chi tiết là `base_price`. Phụ thu được trả như dữ liệu tham khảo theo lựa chọn. Không dùng giá hay tổng tiền do trình duyệt gửi làm giá chuẩn của đơn hàng; checkout phải đọc lại sản phẩm/biến thể và tính tiền trong transaction phía server. Checkout hiện chưa triển khai nên chưa được xem là luồng đặt hàng đã sẵn sàng.

### Kiểm thử và giới hạn

- Unit tests kiểm tra validator, mapping service và binding tham số SQL bằng mock; các test này không thực thi truy vấn trên SQL Server.
- Test JSDOM kiểm tra trang danh sách gọi API và truyền bộ lọc, trang chi tiết hiển thị phụ thu, thêm vào giỏ và khôi phục giá sau khi tải lại. Đây là kiểm thử giao diện với API giả lập, không thay thế kiểm thử trên trình duyệt thật.
- Có test tích hợp tùy chọn tại `backend/tests/products-sql.integration.test.js`. Chỉ chạy khi đặt `RUN_SQL_INTEGRATION=true` và cấu hình SQL Server; test bao gồm từng bộ lọc, lọc kết hợp, tìm kiếm, sắp xếp, chi tiết, 404 và phụ thu của sản phẩm 5/8. Nếu không bật biến môi trường, test được skip.
- Dùng [SQL kiểm tra danh mục](../../backend/database/verify-product-discovery.sql) và [hướng dẫn chạy theo môi trường](../../backend/database/migrations/products-handoff-kim-anh.md#giai-đoạn-3--tìm-kiếm-và-bộ-lọc-danh-mục) trước khi kiểm thử API trên database đích. Bộ lọc QR dùng cột hiện có từ baseline.
- Chưa có bằng chứng lần chạy tích hợp SQL Server thật trong PR này. Cần người phụ trách hạ tầng xác nhận baseline/seed tương thích và kết nối SQL Server dùng chung trước khi chạy test tích hợp.
- Checkout/pricing service chưa triển khai tính lại giá và phụ thu trong transaction; giá từ trình duyệt chỉ phục vụ hiển thị, không được dùng làm giá chuẩn cho đơn hàng.

## Bàn giao API sản phẩm → Sáng tạo (Kim Anh → Vanh)

Bảng 8 sản phẩm, giá, số ảnh theo thành phần, template/version, quy cách canvas và lựa chọn/phụ thu được ghi tại [hợp đồng API sản phẩm–Studio](../ban-giao/api-san-pham-studio-kim-anh.md). Không nhân bản catalog tĩnh trong Studio; dùng `GET /api/products/:productId` để lấy `studioTemplates` và `photoUploadGroups`.

## Upload file (Yến)

**Phạm vi:** khách đã xác thực tải ảnh nguồn trực tiếp lên Cloudflare R2 riêng. Không gửi binary qua Vercel Function. Cấu hình R2 thiếu thì API trả `503 FILE_STORAGE_NOT_CONFIGURED`; endpoint cần middleware xác thực server của Quang hoạt động.

### `POST /api/uploads`

Quyền: customer đã đăng nhập. Tạo dòng `files.status = pending`, `purpose = source`, sinh `storage_key` phía server và trả presigned PUT URL có hạn 5 phút (có thể cấu hình tối đa 15 phút). Client không được chọn `user_id`, `storage_key` hoặc tự khai loại purpose.

Request JSON:

```json
{
  "purpose": "source",
  "mime_type": "image/jpeg",
  "size_bytes": 1250000
}
```

Chỉ nhận `image/jpeg`, `image/png`, `image/webp`; kích thước 1–10.000.000 byte. `mime_type` và `size_bytes` chỉ là khai báo ban đầu, backend kiểm tra lại nội dung thực ở bước complete. Response chứa `file_id`, `status`, `upload_url`, `upload_method = PUT`, `upload_headers` gồm `Content-Type`, và `expires_at`. Client PUT binary trực tiếp vào URL với đúng header, không gửi credentials khác.

Lỗi: `400 UPLOAD_INPUT_INVALID`, `UPLOAD_PURPOSE_INVALID`, `UPLOAD_TYPE_UNSUPPORTED`, `UPLOAD_SIZE_INVALID`; `401 AUTH_REQUIRED`; `503 FILE_STORAGE_NOT_CONFIGURED`.

### `POST /api/uploads/:fileId/complete`

Quyền: đúng chủ file đang `pending`. Backend đọc object từ R2, xác minh chữ ký JPEG/PNG/WebP, MIME thực, kích thước so khai báo, và pixel dimensions. Chỉ khi khớp mới cập nhật metadata thực và `status = ready`. Gọi lặp với file đã `ready` trả lại metadata hiện tại; file sai nội dung chuyển `failed`, object được yêu cầu xóa khỏi R2.

Response: `file_id`, `purpose`, `mime_type`, `size_bytes`, `width`, `height`, `status`. Lỗi gồm `400/413` khi metadata/kích thước sai; `404 FILE_NOT_FOUND` nếu không phải file của caller; `409 UPLOAD_NOT_FOUND_AT_STORAGE` nếu chưa PUT thành công; `415 UPLOAD_TYPE_MISMATCH` hoặc `UPLOAD_IMAGE_INVALID`. File quá cỡ/nội dung sai chuyển `failed` và backend yêu cầu xóa object; `503` nếu R2/SQL chưa sẵn sàng.

### `GET /api/uploads/:fileId`

Quyền: đúng chủ, file `ready`, purpose `source` hoặc `preview`. Trả presigned GET URL tối đa 5 phút và metadata cơ bản. Sai chủ, không tồn tại, `print`, `share_copy`, `music`, hoặc chưa `ready` đều trả chung `404 FILE_NOT_FOUND`. Response `Cache-Control: private, no-store`.

Endpoint này **không** cấp quyền Admin để lấy PNG in và **không** cấp quyền người xem QR. Admin phải dùng route in kiểm tra phiên bản được duyệt; QR phải đi qua Q06–Q07 và chỉ cung cấp bản sao chia sẻ được phép.

## Đánh giá sản phẩm (Kim Anh)

### GET `/api/reviews/products/:productId`

Công khai. Query tùy chọn: `page` (mặc định 1), `limit` (mặc định 10, tối đa 50). Chỉ lấy review có `status = visible`; điểm trung bình và số lượng chỉ tính review đang hiển thị. Sắp xếp mới nhất trước.

Response:
```json
{
  "success": true,
  "data": {
    "product_id": 5,
    "average_rating": 4.5,
    "review_count": 2,
    "page": 1,
    "limit": 10,
    "total": 2,
    "reviews": [
      {
        "review_id": 21,
        "product_id": 5,
        "rating": 5,
        "comment": "Sản phẩm đẹp.",
        "created_at": "2026-12-11T10:00:00Z",
        "display_name": "Khách hàng"
      }
    ]
  }
}
```

### POST `/api/reviews/products/:productId`

Quyền: Customer đã đăng nhập; xác thực Origin. Body: `{ "order_item_id": 120, "rating": 5, "comment": "Sản phẩm đẹp." }`. Backend chỉ chấp nhận khi dòng đơn thuộc đúng Customer, đúng sản phẩm và đơn có `order_status = completed`. Mỗi cặp `(user_id, order_item_id)` chỉ được đánh giá một lần theo unique constraint. Review mới có `status = visible`.

Lỗi: `AUTH_REQUIRED` 401, `FORBIDDEN` 403, `REVIEW_PRODUCT_INVALID`/`REVIEW_ORDER_ITEM_INVALID`/`REVIEW_RATING_INVALID`/`REVIEW_COMMENT_INVALID` 400, `REVIEW_PURCHASE_REQUIRED` 403, `REVIEW_ALREADY_EXISTS` 409.

### GET `/api/admin/reviews`

Quyền: Admin. Query tùy chọn: `product_id`, `status=visible|hidden`, `page` (mặc định 1), `limit` (mặc định 20, tối đa 50). Trả danh sách gồm sản phẩm, khách hàng, email, dòng đơn, nội dung, điểm và trạng thái để Admin kiểm duyệt.

### PATCH `/api/admin/reviews/:reviewId/status`

Quyền: Admin, xác thực Origin. Body chỉ nhận `{ "status": "visible" }` hoặc `{ "status": "hidden" }`. Review hidden không xuất hiện trong danh sách công khai và không được tính vào điểm trung bình.

Lỗi: `AUTH_REQUIRED` 401, `FORBIDDEN` 403, `REVIEW_ID_INVALID`/`REVIEW_STATUS_INVALID` 400, `REVIEW_NOT_FOUND` 404.

## Giỏ hàng và đơn hàng (Quyên)

### Quy định giao dịch (transaction) khi tạo đơn

Trạng thái: bản quy định GĐ2, 08/12. Chưa chạy thử vì chưa có CSDL dùng chung. Căn cứ: bảng "Giỏ SQL, đơn, thanh toán và vận chuyển" và "Quy ước SQL" Huy chốt trong tab GĐ2; đặc tả `docs/giai-doan-1/quyen-gio-hang-don-hang.md` mục 2–4; tệp Cường mục 1 và 5.3; tệp Vũ Huy mục 2.2 và 3.

**1. Ai giữ giao dịch.** Chỉ service tạo đơn của Quyên (`backend/src/services/orders/checkout.service.js`) được mở giao dịch, commit và rollback. Hàm của module khác nhận giao dịch đang mở, chỉ đọc/ghi qua giao dịch đó; không tự commit, không tự rollback, không mở giao dịch riêng.

**2. Đầu vào `POST /api/orders` (GĐ2).** `recipient_name`, `recipient_phone` (10 số, bắt đầu bằng 0), `province_code` (tên tỉnh/thành do server lấy từ bảng `provinces`), `ward`, `address_detail`, `district` (không bắt buộc), `delivery_note` (≤ 255 ký tự), `customer_note` (≤ 500 ký tự), `payment_method` (chỉ `VNPAY`; nhóm bỏ COD ngày 10/12), `voucher_code` (nếu có), `expected_total` (tổng khách đã thấy, chỉ để so sánh). GĐ2 khách nhập trực tiếp địa chỉ; nối sổ địa chỉ của Quang từ GĐ3. Không nhận giá hay tổng tiền từ trình duyệt làm số chuẩn.

**3. Các bước trong một giao dịch.**

| Bước | Việc | Module |
| --- | --- | --- |
| 1 | Đọc các dòng `cart_items` thuộc `user_id` trong phiên và khóa các dòng này. Giỏ rỗng thì dừng, trả `400 CART_EMPTY`. **GĐ3:** chỉ xét các dòng trong `cart_item_ids` khách chọn; dòng chọn không còn trong giỏ thì trả `409 CART_SELECTION_CHANGED` | Quyên |
| 2 | Kiểm tra sản phẩm, lựa chọn, số lượng là số nguyên dương (baseline 09/12 bỏ trần 10), thiết kế và phiên bản thuộc đúng khách, file xem trước/in sẵn sàng. SP8 đủ 2 dòng `cart_item_components`. **GĐ3:** dòng chưa có ảnh/chưa hoàn thiện trả `409 CART_DESIGN_NOT_READY` kèm `details.cart_item_id`; SP7 không còn bắt `memory_id` (QR cấp khi tạo đơn), nếu dòng có `memory_id` thì vẫn kiểm tra đúng chủ | Quyên, dùng dữ liệu Kim Anh, Vanh, Huy |
| 3 | Tính tiền: đơn giá, phụ thu, `line_total`, `subtotal` | Quyên, dùng giá Kim Anh |
| 4 | Tính giảm giá voucher trên tiền hàng | Cường |
| 5 | Tính phí giao theo `province_code` và tiền hàng sau giảm (đủ ngưỡng miễn phí thì `shipping_fee = 0`). Tính `grand_total = subtotal − discount_total + shipping_fee` | Vũ Huy; Quyên chốt tổng |
| 6 | So `grand_total` với `expected_total`. Khác nhau thì rollback, trả `409 PRICE_CHANGED` kèm số mới để khách xác nhận lại | Quyên |
| 7 | Tạo `order_code` và ghi `orders`: bản chụp địa chỉ, giá, voucher (`voucher_id`, `voucher_code`, `voucher_type_snapshot`, `voucher_value_snapshot`), `shipping_zone`, `rate_version`, `shipping_fee`, `grand_total`. `payment_status = unpaid`, `order_status = awaiting_payment`, `payment_due_at` = lúc tạo + 24 giờ | Quyên |
| 8 | Cấp `memory_id` riêng cho mỗi dòng SP7 rồi ghi `order_items` (kèm `personal_note`, khóa đúng cặp thiết kế/phiên bản). SP8 ghi thêm `order_item_components`. `design_status` để `NULL` | Quyên, Huy |
| 9 | Ghi `voucher_redemptions`: `reserved` (đơn VNPay) | Cường |
| 10 | Mọi đơn: tạo `shipments` trạng thái `not_ready`. Nhóm đã bỏ COD nên không tạo `cod_collections` | Vũ Huy |
| 11 | Ghi dòng đầu tiên của `order_status_history` (`actor_type = customer`, `actor_user_id` = khách) | Quyên |
| 12 | Chỉ xóa các dòng `cart_items` vừa đặt (kèm `cart_item_components`), các dòng không chọn giữ nguyên; ghi `email_outbox` (`kind = order_confirmation`, `status = pending`) | Quyên |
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
| POST /api/auth/login | email/password; Origin/Referer tin cậy | 200 data.user; cookie phiên mới, thu hồi cookie hiện tại | 401 INVALID_CREDENTIALS chung; 400/403/503 phù hợp |
| POST /api/auth/logout | Cookie phiên; JSON {}; Origin/Referer tin cậy | 200 data=null; thu hồi phiên, xóa cookie | 401 AUTH_REQUIRED; 400/403/503 phù hợp |
| GET /api/auth/me | Cookie phiên; không chọn user bằng body/query/header | 200 data={id,email,role,display_name,phone,birth_date,gender} của chủ phiên; no-store | 401 AUTH_REQUIRED; 503 cấu hình/storage |

Login báo lỗi định dạng trước truy vấn; dữ liệu đúng định dạng nhưng email chưa đăng ký, mật khẩu sai hoặc tài khoản locked cùng trả “Email hoặc mật khẩu không đúng.”. Cấu hình thiếu/lỗi không tạo phiên giả. Hồ sơ/địa chỉ/reset/email thuộc task 08:30; không tính vào bàn giao 18h.

### Ảnh đại diện — task quản lý tài khoản GĐ2

Ảnh đại diện: chạy [migration avatar](https://github.com/huytran31241023748-code/Memoria-Lab/blob/cf4ef0cef12e3684b604e39f98584b22a0b03d1a/backend/database/migrations/auth-avatar.draft.sql) sau baseline `users`/`files` trước code avatar. `POST /api/auth/avatar/uploads` nhận `{mime_type,size_bytes}`, chỉ JPEG/PNG/WebP tối đa 10.000.000 byte. Server tự chọn `purpose=avatar`; không nhận `user_id` hoặc URL do trình duyệt tự khai. Trả hợp đồng PUT có chữ ký như upload chung. Sau PUT thành công, gọi `POST /api/auth/avatar/uploads/:fileId/complete` với `{}`; backend đọc và xác minh nội dung thật rồi trả `{file_id,avatarChanged:true}`. Sai chủ hoặc nhầm file source trả 404. `GET /api/auth/avatar` chỉ trả URL đọc ngắn hạn của ảnh ready thuộc chủ phiên, không trả storage_key. Không có ảnh trả `{file_id:null,url:null,expires_at:null}`. Không mở quyền đọc avatar cho tài khoản khác hoặc QR. API `/api/uploads` vẫn chỉ nhận source như trước. Chưa cấu hình R2 thì không báo tải thành công.

Popup hỗ trợ chọn một ảnh và kéo thả trên desktop. Mobile dùng trình chọn ảnh/tệp của hệ điều hành; Google Drive phụ thuộc ứng dụng và trình duyệt thiết bị, không tích hợp OAuth Drive riêng. Avatar cũ được giữ trong kho, không tự xóa file hoặc quyết định thời hạn dọn file ngoài chính sách nhóm. Đã thử SQL riêng, kho giả lập và tải/đọc/xóa một ảnh mẫu trên R2 thật. CORS bucket vẫn trả 403 cho localhost và Vercel; trình duyệt và thiết bị thật chưa nghiệm thu.

### Khôi phục mật khẩu — task quản lý tài khoản GĐ2

Hai POST dưới đây yêu cầu Origin/Referer tin cậy, không yêu cầu đang đăng nhập:

| Route | JSON gửi | Kết quả |
| --- | --- | --- |
| `/api/auth/password-reset` | `{email}` đã kiểm tra và chuẩn hóa | `202 data={requested:true}` giống nhau với email có/không có hoặc tài khoản bị khóa; email hợp lệ của tài khoản active được ghi vào hàng đợi SQL |
| `/api/auth/password-reset/complete` | `{token,password,confirm_password}` | `200 data={passwordChanged:true,notification:'pending'}`; đổi hash và thu hồi toàn bộ phiên trong cùng giao dịch, xóa cookie hiện tại |

Thiếu/sai trường trả `400 VALIDATION_ERROR`. Token sai, hết hạn hoặc đã dùng trả `400 RESET_LINK_INVALID`. Link dùng một lần, hạn 30 phút, chỉ lưu hash token trong `password_reset_requests`; link mới vô hiệu hóa link cũ. Trang `password-reset.html` xóa token khỏi thanh địa chỉ sau khi đọc và không lưu token vào localStorage.

Email đi qua `email.service.sendEmail({to,subject,text})` dùng Brevo HTTPS của dịch vụ chung. Cấu hình riêng `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, `BREVO_SENDER_NAME`; không ghi khóa vào tài liệu hoặc repository. API xác nhận đã tiếp nhận yêu cầu, không xác nhận thư đã vào inbox. Worker trong tiến trình backend xử lý `email_outbox` khi có yêu cầu và mỗi 30 giây, khóa từng `event_key` bằng SQL application lock; chỉ xử lý sự kiện `auth:` và không đụng thư đơn hàng. Lỗi gửi giữ sự kiện để thử lại, không hoàn tác mật khẩu đã đổi. Trạng thái `sending` do tiến trình dừng được xử lý lại. Nếu nhà cung cấp đã nhận thư nhưng tiến trình dừng trước khi ghi `sent`, có thể gửi trùng ở lượt thử lại; không cam kết gửi đúng một lần.

Đã thử SQL Server riêng và giả lập HTTP Brevo. Một thư thử thật qua dịch vụ chung được Brevo tiếp nhận ngày 10/12/2026; chưa xác nhận thư vào hộp thư và chưa nghiệm thu luồng reset thật trên Azure/Render. Cách chạy tại [hướng dẫn backend](../../backend/README.md).

Ở task 08:30, `PATCH /api/auth/me` nhận ít nhất một trường trong `display_name` (1–100 ký tự), `phone` (10 chữ số bắt đầu bằng 0), `birth_date` (ngày hợp lệ dạng YYYY-MM-DD, không ở tương lai) và `gender` (`male`, `female`, `other`). Gửi `null` để xóa điện thoại, ngày sinh hoặc giới tính. Trường không gửi giữ giá trị hiện tại. Backend lấy chủ hồ sơ từ phiên. Phản hồi 200 dùng cùng cấu trúc với GET. Đầu vào sai hoặc có trường ngoài danh sách trả 400, thiếu phiên trả 401 và sai nguồn trả 403.

POST /api/auth/password-change yêu cầu phiên và Origin/Referer tin cậy. Nhận current_password, password và confirm_password. Mật khẩu mới theo quy tắc 8–16 ký tự đã chốt. Thành công trả 200 với data={passwordChanged:true}, xóa cookie và thu hồi mọi phiên chính chủ trong cùng giao dịch cập nhật hash. Sai mật khẩu hiện tại trả 400 CURRENT_PASSWORD_INVALID, xác nhận sai trả 400 VALIDATION_ERROR, thiếu phiên trả 401, sai nguồn trả 403, thay đổi đồng thời hoặc phiên đã thay đổi trả 409 PASSWORD_CHANGE_CONFLICT. Giao diện về login.html?password_changed=1 và yêu cầu đăng nhập lại.

Sổ địa chỉ lấy chủ từ phiên. GET trả {addresses, provinces}. POST/PATCH cập nhật địa chỉ yêu cầu recipient_name, phone, province_code (chuỗi 2 số), ward_code (chuỗi 5 số) và street_address (tối đa 255 ký tự). Server đối chiếu mã xã đang hoạt động với tỉnh qua resolveWard và lưu tên chính thức vào ward. Không gửi district hoặc ward nhập tay. detail đầu vào là thông tin bổ sung tùy chọn tối đa 253 ký tự. SQL và GET trả detail đã ghép số nhà/tên đường cùng phần bổ sung. PATCH {is_default:true} đổi mặc định. Xóa mặc định khi còn địa chỉ khác cần replacement_address_id của cùng chủ. Thiếu địa chỉ thay thế trả 409. Sai chủ hoặc không tồn tại trả 404. Mọi thao tác ghi kiểm tra Origin/Referer. Đơn đã đặt giữ bản chụp địa chỉ.

Trước khi triển khai cần có auth-address-street.draft.sql, bộ 025 (cấu trúc, seed, verify) rồi chạy backend/database/migrations/030-address-wards.sql. Địa chỉ cũ có ward_code NULL được chọn theo tên duy nhất trong tỉnh hoặc yêu cầu chọn lại. Có thể chạy lại 030. Sau khi lưu, kiểm tra GET trả đúng mã và tên, checkout điền địa chỉ một lần.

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

Không cookie/phiên hết hạn/thu hồi/tài khoản locked: 401 AUTH_REQUIRED. Phiên Customer vào route Admin: 403 FORBIDDEN. Sau requireAuth, req.user={id,role} lấy từ SQL và kiểm tra role/status hiện tại mỗi request. Chủ module lấy ID này để kiểm tra quyền sở hữu/trạng thái tài nguyên, không dùng user_id/role client tự khai. Middleware vai trò không tự thay kiểm tra tài nguyên thuộc A hay B.

### GET `/api/admin/dashboard`

Response bổ sung `productSales` chứa tất cả sản phẩm đủ điều kiện, mỗi dòng có `productId`, `productName`, `imagePath`, `quantity` và `valueVnd`. `productSalesTotalVnd` là tổng `valueVnd` của tất cả các dòng. Hai trường tiền trả chuỗi nguyên VND. `bestSellingProducts` giữ tối đa 5 dòng theo hợp đồng cũ.

`valueVnd = SUM(order_items.line_total)`, với snapshot `line_total = (unit_price + surcharge_per_unit) × quantity`. Nguồn lấy đơn không hủy có VNPay Sandbox hợp lệ và lọc theo ngày thanh toán thành công đầu tiên. Giá trị sản phẩm trước voucher, gồm phụ thu dòng hàng và tách khỏi phí vận chuyển. Voucher nằm ở cấp đơn, chưa phân bổ theo sản phẩm. Tỷ trọng là `valueVnd / productSalesTotalVnd` trên tất cả sản phẩm đủ điều kiện, tổng bằng 0 cho tỷ trọng 0. UI giới hạn Top 4, xếp theo số lượng hoặc giá trị giảm dần, khi bằng nhau dùng `productId` tăng dần.

Biểu đồ Sản phẩm đã bán và bảng chi tiết đọc toàn bộ `productSales[].quantity`, tổng khớp `soldProductsQuantity`. Các chuỗi theo ngày trong `daily` tiếp tục được cung cấp.

Route được bảo vệ bởi `requireAuth` và `requireRole('admin')`. Yêu cầu `from` và `to` theo `YYYY-MM-DD`, tính cả hai ngày theo `Asia/Ho_Chi_Minh`; khoảng tối đa 366 ngày. `from > to`, ngày không hợp lệ hoặc tham số lạ trả `400 ADMIN_DASHBOARD_FILTER_INVALID`. Khoảng UTC gửi SQL là đầu bao gồm/cuối không bao gồm, chuyển từ nửa đêm Việt Nam (UTC+7).

Ví dụ: `GET /api/admin/dashboard?from=2026-12-10&to=2026-12-11`.

~~~json
{
  "success": true,
  "data": {
    "filter": {
      "from": "2026-12-10",
      "to": "2026-12-11",
      "timeZone": "Asia/Ho_Chi_Minh",
      "fromUtc": "2026-12-09T17:00:00.000Z",
      "toUtcExclusive": "2026-12-11T17:00:00.000Z"
    },
    "units": {
      "currency": "VND",
      "productQuantity": "sản phẩm/đơn vị combo"
    },
    "revenue": {
      "grossVnd": "1321000",
      "label": "Doanh thu gộp VNPay Sandbox đã xác thực, trước hoàn tiền"
    },
    "paidOrderCount": 4,
    "averageOrderValueVnd": "330250",
    "totalOrders": 4,
    "newCustomers": 2,
    "soldProductsQuantity": 6,
    "unpaidOrders": 1,
    "daily": [
      {
        "date": "2026-12-10",
        "revenueVnd": "378000",
        "orderCount": 2,
        "paidOrderCount": 2,
        "averageOrderValueVnd": "189000",
        "newCustomers": 1,
        "soldProductsQuantity": 4,
        "unpaidOrders": 1
      },
      {
        "date": "2026-12-11",
        "revenueVnd": "943000",
        "orderCount": 2,
        "paidOrderCount": 2,
        "averageOrderValueVnd": "471500",
        "newCustomers": 1,
        "soldProductsQuantity": 2,
        "unpaidOrders": 0
      }
    ],
    "bestSellingProducts": [
      {
        "productId": 1,
        "productName": "Photostrip 1×3 – Hàn Quốc",
        "imagePath": "images/products/gallery/photostrip-overview.webp",
        "quantity": 2
      },
      {
        "productId": 4,
        "productName": "Khung tranh Desktop Custom",
        "imagePath": "images/products/gallery/frame-overview.webp",
        "quantity": 2
      },
      {
        "productId": 8,
        "productName": "Set quà combo Photostrip + Frame",
        "imagePath": "images/products/gallery/combo-overview.webp",
        "quantity": 2
      }
    ],
    "readyToShip": {
      "totalQuantity": 9,
      "label": "Số lượng hiện ở trạng thái sẵn sàng giao trong các đơn không hủy tạo trong khoảng chọn",
      "products": [
        { "productId": 3, "productName": "Postcard 2×2 – Dashboard fixture", "quantity": 4 },
        { "productId": 4, "productName": "Khung tranh Desktop Custom", "quantity": 2 },
        { "productId": 8, "productName": "Set quà combo Photostrip + Frame", "quantity": 2 },
        { "productId": 1, "productName": "Photostrip 1×3 – Dashboard fixture", "quantity": 1 }
      ]
    },
    "orderStatuses": [
      { "status": "awaiting_payment", "label": "Chờ thanh toán", "count": 1 },
      { "status": "in_production", "label": "Đang sản xuất", "count": 3 }
    ],
    "actionItems": [
      { "key": "failedPrintFiles", "label": "Dòng đơn có thành phẩm lỗi", "available": true, "count": 0, "href": "#print" },
      { "key": "paidOrdersMissingReadyFiles", "label": "Đơn đã thanh toán thiếu file sẵn sàng", "available": true, "count": 4, "href": "#print" },
      { "key": "paymentsNeedingReconciliation", "label": "Thanh toán cần đối soát", "available": true, "count": 0, "href": "#payments" },
      { "key": "newContactRequests", "label": "Yêu cầu liên hệ mới", "available": false, "count": null, "href": "#contacts" }
    ]
  }
}
~~~

Ví dụ số liệu trên lấy từ fixture tổng hợp trong database thử local, không phải doanh thu bán hàng thật. `revenue.grossVnd` và `averageOrderValueVnd` là chuỗi số nguyên VND; các bộ đếm là số nguyên. Không có thông tin cá nhân trong response. Cách tính:

- Doanh thu gộp chỉ gồm order VNPay có payment attempt `VNPAY`/`sandbox`/`succeeded`, `signature_valid=1`, `amount_matched=1`, khớp VND, response và transaction status thành công, amount bằng `orders.grand_total`. Mỗi order chỉ được đưa vào một lần; dùng `responded_at`, không dùng browser Return. Đây là số Sandbox gộp trước hoàn tiền; một giao dịch thành công đã hoàn tiền/hủy vẫn nằm trong doanh thu gộp lịch sử.
- `paidOrderCount` đếm số order có payment Sandbox hợp lệ trong kỳ, mỗi order một lần. `averageOrderValueVnd` là doanh thu gộp chia số order đó, làm tròn đến VND gần nhất; khi không có order thanh toán và doanh thu bằng 0, giá trị là `"0"`.
- Tổng đơn đếm đơn có `order_status <> 'cancelled'` theo `orders.created_at`, gồm cả đơn chưa thanh toán.
- Khách mới đếm `users.role='customer'` theo `users.created_at`; không đếm Admin.
- `soldProductsQuantity` cộng `order_items.quantity` của đơn không hủy có thanh toán VNPay thành công trong kỳ. `unpaidOrders` đếm các đơn không hủy tạo trong kỳ đang có `orders.payment_status='unpaid'`.
- Bán chạy cộng `order_items.quantity` theo `payment_attempts.responded_at`. Mỗi dòng sản phẩm được đếm một lần; không join `order_item_components`, do đó SP8 là số combo. Tên và ảnh lấy từ `products`/`product_images` hiện hành sau khi đã tổng hợp số lượng, tránh nhân số do nhiều ảnh.
- Chờ giao cộng quantity dòng đơn không hủy có shipment **hiện tại** `ready_to_ship`, theo `orders.created_at`. Đây không phải lịch sử các lần chuyển trạng thái; SP8 là số đơn vị combo.
- `orderStatuses` là trạng thái đơn hiện tại của các đơn không hủy được tạo trong kỳ. `approved` hiển thị **Chờ sản xuất**; `pending_review` và `needs_revision` lần lượt là **Chờ duyệt (trạng thái cũ)** và **Cần chỉnh sửa (trạng thái cũ)**, chỉ để đọc dữ liệu lịch sử. Không có bước duyệt/sửa thiết kế sau đặt hàng trong luồng mới; giữ nguyên mã trạng thái và dữ liệu đơn.
- `actionItems` là số hiện tại, độc lập bộ lọc ngày. Hai chỉ số thành phẩm chỉ xét `orders.payment_status='paid'` và `order_status<>'cancelled'` (trạng thái nghiệp vụ hiện tại, khác điều kiện doanh thu VNPay lịch sử).
- `paidOrdersMissingReadyFiles` đếm **đơn** thiếu thành phẩm, mỗi đơn một lần dù nhiều dòng thiếu. SP1–SP6 dùng file của đúng `design_id/version_id` đã mua; SP7 dùng `order_items.print_file_id`, đồng thời `print_file_status='ready'`; SP8 phải đủ cả `component_no=1` và `2` qua phiên bản của từng thành phần. Mọi file phải thuộc `orders.user_id`, `purpose='print'`, `status='ready'`, `deleted_at IS NULL`. Đơn paid không có dòng cũng được tính thiếu.
- `failedPrintFiles` giữ key tương thích, nhưng đơn vị là **dòng đơn** và nhãn là **Dòng đơn có thành phẩm lỗi**. Đếm mỗi `order_item_id` một lần khi SP7 có `print_file_status='failed'` (kể cả chưa có file), hoặc file thành phẩm liên kết của dòng có trạng thái failed. File liên kết phải đúng chủ đơn, purpose print và chưa xóa; SP1–SP6 lấy phiên bản đã mua, SP7 lấy file dòng đơn, SP8 lấy hai thành phần. File mồ côi không tính; hai nguồn lỗi hoặc hai thành phần lỗi cùng dòng không làm tăng số đếm. Nếu SP7 còn trạng thái failed thì dòng vẫn có lỗi dù file liên kết đã xóa: xóa file không xóa lỗi tạo thành phẩm trên dòng.
- Hai action còn lại đếm order distinct cần đối soát và contact new. Nếu thiếu bảng/cột theo dõi, trả `available:false,count:null`. `href='#print'` đến khu vực quản lý thành phẩm; không tự áp bộ lọc lỗi.
- `daily` có một dòng cho mỗi ngày theo `Asia/Ho_Chi_Minh`. Doanh thu, đơn thanh toán, giá trị đơn trung bình và số lượng bán dùng ngày thanh toán hợp lệ. Đơn tạo và đơn hiện chưa thanh toán dùng ngày tạo đơn. Khách mới dùng ngày tạo tài khoản. `daily[].averageOrderValueVnd` là chuỗi số nguyên VND làm tròn theo từng ngày, hoặc `null` nếu ngày đó không có đơn đóng góp doanh thu. Giá trị cả kỳ vẫn tính từ hai tổng của cả kỳ.
- Các nhóm được tổng hợp độc lập trước khi ghép. Một request Dashboard trả toàn bộ chuỗi ngày và ảnh chụp trạng thái hiện tại theo nhóm sản phẩm từ `readyToShip.products`. Hợp đồng giữ các trường cũ và bổ sung các trường trong `daily`. Lượt bổ sung dùng schema hiện có.

Kiểm thử SQL có thể tái lập: trên database thử local riêng chạy `create-tables.sql` → `verify-schema.sql` → `seed.sql` → `admin-dashboard-fixture-local.sql`; gọi `verify-admin-dashboard-local.sql` để xem bảy result sets. Fixture từ chối Azure và database không có dấu baseline. Truy vấn local không chứng minh Node API dùng đúng thông tin đăng nhập hoặc Azure/Vercel sẵn sàng; tình trạng API thật được ghi riêng trong [bàn giao Dashboard](../ban-giao/gd3-admin-dashboard.md).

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

**10. Cập nhật GĐ3 theo QUY TẮC THIẾT KẾ (10/12) — Quyên.** Căn cứ: tab QUY TẮC THIẾT KẾ của Doc nhóm, mục 1, 3.2, 8, 9, 10.2, 12, 13.1, 17; `ai-development-skills/PROJECT-CONTEXT.md`. Trạng thái: đã code trên nhánh `feature/cart-orders` (PR #32), thử bằng dữ liệu giả lập (`npm test`) và script SQL local; chưa thử trên Azure/Render.

*a) Giỏ nhận dòng chưa có ảnh.* `POST /api/cart/items` không bắt `design_id`/`version_id`/`combo_group_id`; không gửi thiết kế là thêm dòng "Chưa có ảnh". Thiết kế đã gửi chỉ cần đúng chủ, đúng sản phẩm, phiên bản thuộc thiết kế; file chưa sẵn sàng vẫn lưu được. SP8 nhận 1–2 thành phần. SP7 không bắt `memory_id`. Cần migration `backend/database/migrations/009-cart-lines-without-design.sql` (nới `CK_cart_items_3`, `CK_cart_items_4`; Huy chốt số và áp dụng Azure). Khách chưa đăng nhập vẫn giữ giỏ trên trình duyệt (không lưu dòng khách vãng lai trong CSDL).

*b) Trạng thái từng dòng giỏ (Bảng 6).* `GET /api/cart` trả thêm cho mỗi dòng `status`, `status_label`, `action`, `checkout_eligible`; cả giỏ có `eligible_count`, `has_unready_items`. Chỉ `ready` được chọn thanh toán.

| `status` | Hiển thị | Nút | Được chọn thanh toán |
| --- | --- | --- | --- |
| `no_photos` | Chưa có ảnh | Thêm ảnh | Không |
| `missing_photos` | Có ảnh nhưng còn thiếu (SP8 mới có 1 thành phần) | Bổ sung ảnh | Không |
| `processing` | Đang tải/xử lý ảnh (file `pending`) | — (hiện tiến trình) | Không |
| `not_finalized` | Đủ ảnh nhưng chưa hoàn thiện (chưa có đủ file xem trước và file in) | Hoàn thiện | Không |
| `invalid` | File/thiết kế không còn hợp lệ (lỗi, đã xóa, sai loại, sai chủ) | Kiểm tra lại | Không |
| `unavailable` | Sản phẩm/lựa chọn không còn khả dụng | Đổi lựa chọn hoặc Xóa | Không |
| `ready` | Đã hoàn thiện | Chỉnh sửa | Có |

Giới hạn: backend không đếm ảnh trong canvas; SP1–SP7 "thiếu ảnh" và "chưa hoàn thiện" cùng hiện `not_finalized` cho tới khi Studio/upload của Vanh, Kim Anh tạo đủ file xem trước và file in.

*c) "Cập nhật vào giỏ".* `PATCH /api/cart/items/:itemId` nhận `quantity` và/hoặc thiết kế mới (cùng dạng với POST) để gắn vào đúng dòng đó. Không tạo dòng mới; nếu thiết kế đó đã ở dòng khác cùng lựa chọn thì trả `409 CART_LINE_DUPLICATE`. Chỉ khi gọi thành công thì ảnh trong giỏ mới đổi.

*d) Chuyển giỏ trình duyệt vào tài khoản.* `POST /api/cart/merge` body `{ items: [{ product_id, quantity, options, personal_note }] }` (tối đa 50 dòng; `options` theo mã hoặc theo nhãn đang lưu trong `memoria_cart`, ví dụ `{"Chất liệu": "Giấy ảnh bóng"}`). Dòng trùng được cộng số lượng theo cùng quy tắc giỏ. Trả `merged[]`, `skipped[]` (vị trí, mã lỗi, lý do), `cart`. Giao diện xóa giỏ trình duyệt sau khi gọi thành công và báo các dòng trong `skipped`, không âm thầm bỏ.

*e) Chỉ đặt dòng được chọn.* `POST /api/orders/quote` và `POST /api/orders` bắt buộc `cart_item_ids` (mảng mã dòng, ≥ 1, không trùng). Tổng tiền chỉ tính các dòng này; tạo đơn chỉ xóa các dòng này. Lỗi: `ORDER_NO_ITEMS_SELECTED` (400), `CART_SELECTION_CHANGED` (409), `CART_DESIGN_NOT_READY` (409, kèm `details.cart_item_id`).

*f) Sau khi VNPay xác nhận thanh toán thành công.* `moveOrderAfterPaymentSuccess(transaction, { orderId })` trong `backend/src/services/orders/state.service.js`, gọi trong cùng transaction IPN của Vũ Huy ngay sau `markOrderPaidOnce`: `order_status` `awaiting_payment` → `approved` (hiển thị **"Chờ sản xuất"**, không còn bước Admin duyệt), lượt voucher `reserved` → `consumed` (`consumeVoucherUsage` của Cường), ghi `order_status_history` với `actor_type = system`. Gọi lặp không chuyển thêm. `design_status` của dòng đơn giữ `NULL`; các mã `pending_review`/`needs_revision` và cột duyệt giữ trong schema nhưng không dùng (không tự DROP).

Nhãn trạng thái xử lý đơn: `awaiting_payment` Chờ thanh toán · `approved` Chờ sản xuất · `in_production` Đang sản xuất · `handed_over` Đang giao hàng · `completed` Hoàn thành · `cancelled` Đã hủy. Trạng thái thanh toán (`payment_status`, Vũ Huy) hiển thị riêng.

*g) Điểm nối QR SP7 (Huy).* `backend/src/services/orders/qr-link.service.js` gọi `issueOrderItemQr(transaction, { userId, designId, versionId })` trước khi ghi dòng SP7. Checkout ghi `memory_id` trả về trong cùng transaction. Xem [bàn giao API kỷ niệm](memory-order-handoff.md) để nối nút sau thanh toán, ảnh và mã QR in.

*h) Bỏ gửi bản sửa.* Giao diện không còn nút "Gửi bản sửa", "Chờ Admin duyệt", "Gửi lại để duyệt" (QUY TẮC 12.2). Route khung đã được gỡ cùng hai route Admin duyệt/yêu cầu sửa; xem [ghi chú loại bỏ](#loại-bỏ-api-duyệt-thiết-kế-lỗi-thời).

*i) Ví dụ tính tiền (biểu phí 20.000/30.000/40.000đ, miễn phí khi tiền hàng sau giảm ≥ 300.000đ).*

| Ví dụ | Dòng được chọn | Tiền hàng | Giảm | Phí giao | Tổng |
| --- | --- | --- | --- | --- | --- |
| A — TP.HCM (Z1) | SP7 × 2 (119.000đ/cái) | 238.000 | MEMORIA10: 23.800 | 20.000 | 238.000 − 23.800 + 20.000 = 234.200 |
| B — Hà Nội (Z3) | Combo SP8 + hộp quà kraft × 1: (249.000 + 20.000) × 1 | 269.000 | — | 40.000 | 269.000 + 40.000 = 309.000 |
| C — ngưỡng miễn phí | Tiền hàng sau giảm 299.999đ | 299.999 | — | theo vùng (20.000/30.000/40.000) | vẫn tính phí giao |
| C — ngưỡng miễn phí | Tiền hàng sau giảm 300.000đ | 300.000 | — | 0 | 300.000 |

Kiểm thử: `npm test` (dữ liệu giả lập); SQL Server máy cá nhân sau khi chạy migration 009: `node --env-file=backend/.env backend/scripts/test-cart-local.js` và `test-order-local.js`.

## Thanh toán, COD và vận chuyển (Vũ Huy)

Trạng thái GĐ2, 08/12: đã code và chạy test đơn vị bằng model giả lập (`backend/tests/shipping-quote.test.js`, `payments-cod.test.js`, `payments-vnpay.test.js`, `shipping-tracking.test.js`). **Chưa** chạy trên SQL Server, **chưa** giao dịch trên VNPay Sandbox thật, **chưa** kiểm chứng callback công khai. Bảng/cột theo hợp đồng dữ liệu nhóm GĐ2; script SQL chờ Huy chốt.

Trạng thái GĐ2 phần Shipping (cập nhật 10/12): đã code và chạy unit test bằng mock (`backend/tests/shipping-quote.test.js`, `shipping-tracking.test.js`). **Chưa** kiểm thử trên SQL Server local, Azure SQL hoặc backend trên Render. Cấu trúc và dữ liệu nền tương ứng `001`–`004` đã nằm trong baseline chung (`create-tables.sql`, `seed.sql`), không chạy lại. Phần thanh toán, COD, VNPay trong mục này giữ nguyên nội dung 08/12 và không thuộc phạm vi bàn giao Shipping.

### Chính sách phí giao hàng (quy ước dữ liệu chung GĐ2)

Nhóm tự tính phí theo bảng phí, không tích hợp API hãng vận chuyển. Mức phí và quy tắc không miễn phí trong đặc tả GĐ1 **đã được thay** bằng bảng dưới; khi đọc tài liệu GĐ1 không dùng các mức cũ.

| Vùng | `zone_code` | Phí mỗi đơn |
| --- | --- | ---: |
| TP. Hồ Chí Minh | Z1 | 20.000đ |
| Miền Nam còn lại | Z2 | 30.000đ |
| Miền Trung, Tây Nguyên và miền Bắc (gồm Lâm Đồng) | Z3 | 40.000đ |

Miễn phí giao hàng khi `amountAfterDiscount = subtotal − discount_total ≥ free_threshold` (hiện 300.000đ ở mọi vùng; ngưỡng riêng theo vùng đang là đề xuất chờ leader duyệt, xem [module shipping](../architecture/modules/shipping.md#đề-xuất-cải-tiến-chính-sách-phí-chờ-leader-duyệt-chưa-áp-dụng)); ngược lại phí = mức của vùng. Ví dụ: sau voucher 150.000đ, 250.000đ hoặc 299.999đ thì Z1/Z2/Z3 lần lượt 20.000/30.000/40.000đ; 300.000đ trở lên thì 0đ ở mọi vùng. Phí tính một lần cho cả đơn, không phụ phí số lượng, vùng xa, trọng lượng hay theo sản phẩm. Mức phí và ngưỡng đọc từ `shipping_rates`, không viết cứng trong code.

Biểu phí có hai trạng thái dùng được: `draft` chỉ để **báo phí tham khảo** (API trả `rate_is_official = false` và cảnh báo); **chốt phí cho đơn chỉ dùng `approved`**. Chưa có bản `approved` thì tạo đơn báo `SHIPPING_RATE_NOT_APPROVED`; code không tự đổi `draft` thành `approved` và không điền người/thời điểm phê duyệt.

Quy ước chung: `grand_total` là nguồn duy nhất của số tiền phải thu; không nhận tổng tiền từ client. `payment_status` của đơn chỉ dùng `unpaid`, `paid`, `needs_review`, `refund_requested`, `refunded`. Không đổi `order_status` (Quyên). Trạng thái giao hàng không tự đổi thanh toán/COD.

### Hàm dùng trong transaction tạo đơn (bàn giao Quyên)

Các hàm nhận transaction đang mở, chỉ đọc/ghi qua transaction đó, không commit/rollback; lỗi ném `AppError` có mã để service đơn rollback.

| Hàm | Tệp | Bước | Đầu vào | Đầu ra |
| --- | --- | --- | --- | --- |
| `quoteShippingForOrder(transaction, { provinceCode, amountAfterDiscount })` | `services/shipping/quote.service.js` | 5 | `amountAfterDiscount = subtotal − discount_total` do backend tính, số nguyên VND ≥ 0 | `{ shippingZone, rateVersion, rateApprovalStatus ('approved'), baseFee, freeThreshold, amountAfterDiscount, amountToFreeShipping, freeShippingApplied, shippingFee, freeShippingMessage }` |
| `createShipment(transaction, { orderId, actorUserId? })` | `services/shipping/tracking.service.js` | 10 | `orderId` của đơn vừa ghi | Lô `not_ready`, `carrier`/`tracking_code` = `null`; gọi lặp trả lô cũ (`created: false`) |
| `createCodCollection(transaction, { orderId })` | `services/payments/cod.service.js` | 10, chỉ COD | `orderId`; đơn phải `payment_method = COD` | `{ cod_id, collection_status: 'not_collected', amount_due (= grand_total), payment_status: 'unpaid', created }` |

Tên `quoteShipping` trong bảng đề xuất của Quyên đã là thao tác HTTP `POST /api/shipping/quote`, nên hàm trong transaction đặt tên `quoteShippingForOrder`. Lỗi có thể nhận: `SHIPPING_ADDRESS_INVALID`, `SHIPPING_PROVINCE_UNKNOWN` (400), `SHIPPING_AMOUNT_INVALID` (400), `SHIPPING_RATE_NOT_APPROVED` (409, chỉ có biểu phí nháp), `SHIPPING_RATE_UNAVAILABLE`/`SHIPPING_RATE_INVALID` (503), `ORDER_NOT_FOUND` (404), `PAYMENT_METHOD_MISMATCH` (400), `TRANSACTION_REQUIRED` (500, thiếu transaction đang mở; kiểm tra trước khi truy vấn).

```js
const { quoteShippingForOrder, createShipment } = require("../shipping.service");
const { createCodCollection } = require("../payments.service");
const shipping = await quoteShippingForOrder(transaction, { provinceCode, amountAfterDiscount: subtotal - discountTotal });
// ghi orders: shipping_zone = shipping.shippingZone, rate_version = shipping.rateVersion, shipping_fee = shipping.shippingFee
await createShipment(transaction, { orderId, actorUserId: userId });
if (paymentMethod === "COD") await createCodCollection(transaction, { orderId });
```

Quy tắc phí khi tạo đơn: phí theo vùng của `provinces.zone_code` và bản `shipping_rates` **`approved`** đang hiệu lực; tính một lần mỗi đơn; không cộng `surcharge`; `amountAfterDiscount ≥ free_threshold` thì `shippingFee = 0`; `free_threshold` NULL thì không miễn phí. `amountToFreeShipping` là số tiền còn thiếu để được miễn phí (0 khi đã đạt, `null` khi biểu phí không có ngưỡng), dùng để nhắc khách nếu Quyên muốn hiển thị; `freeShippingMessage` là câu nhắc dựng sẵn ("Mua thêm 80.000đ để được miễn phí giao hàng.", "Đơn hàng đã đủ điều kiện miễn phí giao hàng." hoặc câu báo biểu phí không có ngưỡng). Ngưỡng lấy theo dòng biểu phí của vùng, nên mỗi vùng có thể có ngưỡng khác nhau khi leader duyệt phiên bản biểu phí mới. Mã tỉnh không có trong danh mục thì báo lỗi, không tự đoán vùng. Khách đổi địa chỉ, giỏ hoặc voucher thì gọi lại hàm với dữ liệu mới; đơn đã đặt giữ snapshot `shipping_zone`, `rate_version`, `shipping_fee`.

**Thay đổi so với bản 08/12 (Quyên cần biết):** trước đây hàm dùng bản `draft` khi chưa có `approved`; nay tạo đơn báo `SHIPPING_RATE_NOT_APPROVED` (409) cho đến khi Huy phê duyệt biểu phí. Các trường `amountAfterDiscount`, `amountToFreeShipping`, `freeShippingMessage` là trường thêm, không đổi tên trường cũ.

### POST `/api/shipping/quote`

Quyền: đã đăng nhập. Đầu vào: `{ "province_code": "79" }` (bắt buộc, chữ/số ≤ 10 ký tự); `province`, `ward`, `district`, `address_detail` nếu gửi phải là chuỗi. Các trường `subtotal`, `discount_total`, `shipping_fee`, `grand_total` nếu gửi đều bị bỏ qua. Không nhận số tiền sau voucher từ trình duyệt, nên API này **không** kết luận đơn được miễn phí; phí cuối chốt ở `quoteShippingForOrder` khi tạo đơn.

Kết quả gồm: phí cơ bản của vùng (`fee`), phiên bản và trạng thái biểu phí (`rate_version`, `rate_approval_status`, `rate_is_official`, `rate_notice` khi là bản nháp), điều kiện miễn phí (`free_shipping.threshold`, `basis = amount_after_discount`, `message` để hiển thị) và bảng phí các vùng đang hiệu lực (`zone_fees`, mỗi vùng có `fee` và `free_threshold`) để checkout hiển thị chính sách. Các trường `rate_is_official`, `rate_notice`, `free_shipping.basis`, `free_shipping.message`, `zone_fees` là trường thêm so với bản 08/12, không đổi trường cũ.

```json
{ "success": true, "data": { "province_code": "79", "province_name": "TP. Hồ Chí Minh", "zone_code": "Z1", "zone_name": "TP. Hồ Chí Minh",
  "rate_version": "demo-v1", "rate_approval_status": "draft", "rate_is_official": false,
  "rate_notice": "Biểu phí tham khảo, chưa được phê duyệt; chưa dùng để đặt hàng chính thức.", "fee": 20000,
  "free_shipping": { "evaluated": false, "threshold": 300000, "basis": "amount_after_discount",
    "message": "Miễn phí giao hàng cho đơn từ 300.000đ (tính trên tiền hàng sau khi trừ voucher).",
    "reason": "Miễn phí giao hàng chỉ được xét khi tạo đơn, dựa trên số tiền sau voucher do hệ thống tính." },
  "zone_fees": [
    { "zone_code": "Z1", "zone_name": "TP. Hồ Chí Minh", "fee": 20000, "free_threshold": 300000, "rate_version": "demo-v1", "rate_approval_status": "draft" },
    { "zone_code": "Z2", "zone_name": "Miền Nam còn lại", "fee": 30000, "free_threshold": 300000, "rate_version": "demo-v1", "rate_approval_status": "draft" },
    { "zone_code": "Z3", "zone_name": "Miền Trung, Tây Nguyên, miền Bắc", "fee": 40000, "free_threshold": 300000, "rate_version": "demo-v1", "rate_approval_status": "draft" } ] } }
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
{ "success": true, "data": { "order_id": 1203, "order_code": "ML20261208-0010", "attempt_id": 9001, "attempt_no": 1, "txn_ref": "ML1203T1R7KQ2M9XA",
  "amount": 278000, "environment": "sandbox", "expires_at": "2026-12-08T10:15:00.000Z", "reused": false,
  "payment_url": "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?vnp_Amount=27800000&...&vnp_SecureHash=..." } }
```

Lỗi: `ORDER_ID_INVALID`/`VNPAY_INPUT_INVALID`/`CLIENT_IP_UNAVAILABLE`/`PAYMENT_METHOD_MISMATCH` 400, `FORBIDDEN` 403, `ORDER_NOT_FOUND` 404, `ORDER_ALREADY_PAID`/`PAYMENT_UNDER_REVIEW`/`ORDER_NOT_PAYABLE`/`PAYMENT_WINDOW_EXPIRED`/`ORDER_AMOUNT_INVALID` 409, `VNPAY_NOT_CONFIGURED` 503.

Cấu hình (đọc từ biến môi trường, không ghi giá trị vào mã/tài liệu): `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET`, `VNPAY_RETURN_URL`, `VNPAY_PAYMENT_URL`. `VNPAY_PAYMENT_URL` là tên đề xuất trong đặc tả GĐ1, **chờ Yến xác nhận** và Huy bổ sung vào `backend/.env.example`. Mã chỉ chấp nhận cổng `sandbox.vnpayment.vn`. `VNPAY_IPN_URL` đăng ký trên cổng merchant, không gửi trong yêu cầu.

Chữ ký (theo tài liệu VNPay API 2.1.0, `sandbox.vnpayment.vn/apis/docs/thanh-toan-pay/pay.html`): sắp xếp tham số `vnp_*` theo tên, nối `urlencode(key)=urlencode(value)` bằng `&` (khoảng trắng thành `+`), ký HMAC-SHA512 bằng Hash Secret, mã hex; khi xác minh bỏ `vnp_SecureHash`, `vnp_SecureHashType`, so sánh an toàn thời gian.

### GET `/api/payments/vnpay/return`

Công khai, **chỉ đọc**: kiểm tra chữ ký rồi trả trạng thái do backend lưu (IPN ghi). Không ghi `paid`, không đổi lần thử/đơn. `display_status`: `paid_verified`, `awaiting_verification` (IPN chưa đến), `failed`, `cancelled`, `expired`, `under_review`, `refund_requested`, `refunded` (trùng giá trị `payment_status` có sẵn). Kết hợp trạng thái lần thử với `orders.payment_status` và `attempt.amount = grand_total`: đơn đã paid bởi lần thử khác → `paid_verified` + `paid_by_other_attempt: true`; đơn hoàn tiền/cần đối soát/lệch tổng → không `paid_verified`. Có thêm `order_total`, `amount_matched`. `gateway_reported_success` chỉ để tham khảo.

```json
{ "success": true, "data": { "order_id": 1203, "order_code": "ML20261208-0010", "txn_ref": "ML1203T1R7KQ2M9XA", "amount": 278000, "environment": "sandbox",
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

Route Admin: `PATCH /api/shipping/admin/:orderId` (GĐ3, xem [bàn giao GĐ3](payments-shipping-gd3-handoff.md)). `command = { user, body: { order_id, to_status?, tracking_code?, carrier?, reason?, failure_reason?, next_action?, attempted_at? } }`. Chỉ Admin. Leader 11/12: đơn VNPay chỉ sang `ready_to_ship` khi `payment_status = paid` (đọc từ đơn đã khóa trong cùng transaction) và `order_status` là `in_production` hoặc `handed_over`; lỗi `409 ORDER_NOT_PAID`, `409 PAYMENT_UNDER_REVIEW`, `409 ORDER_NOT_IN_PRODUCTION`. Điều kiện chuyển: `not_ready → ready_to_ship → shipping → delivered`; `shipping → delivery_failed → shipping` (giao lại). Không nhảy bước, không lặp trạng thái, không cập nhật đơn đã hủy. `delivery_failed` bắt buộc `failure_reason` và `next_action`, ghi `delivery_attempts`. Mỗi lần đổi trạng thái ghi `shipment_status_history` (người, lý do, thời điểm). `shipping` ghi `shipped_at` lần đầu; `delivered` ghi `delivered_at`; `attempt_count` tăng khi `delivered`/`delivery_failed`. Chỉ nhập `tracking_code` thực tế (không đổi trạng thái thì không ghi lịch sử); không tạo mã giả, không tự chọn hãng. `returning`/`returned` chưa dùng.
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
