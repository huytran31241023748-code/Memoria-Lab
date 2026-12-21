# Từ điển dữ liệu — Huy tiếp nhận từ Yến

> Tài liệu trình bày các nhóm dữ liệu chính và những thay đổi sau baseline. Tra [ERD baseline](erd-doi-chieu.md) để đối chiếu cấu trúc gốc và [sổ migration](../../backend/database/migrations/README.md) để xác định phiên bản của từng môi trường.

Điều chỉnh 07/12: giữ nguyên nội dung và đóng góp Yến đã bàn ở GĐ1. Huy quản lý bản cấu trúc chung từ GĐ2; chủ module cung cấp trường, ràng buộc và script của mình theo [quy trình SQL](../../backend/database/migrations/README.md). ERD nháp ghi người xây ban đầu không tự chuyển thành ERD đã nghiệm thu. Yến chuẩn bị lớp kết nối mssql và phụ trách dữ liệu file của module upload. Huy cấu hình kết nối thực tế.

**Loại:** Cả hai. **Giai đoạn 1:** Bản bàn giao dữ liệu dùng chung. Các bảng dưới đây ghi tên và quy tắc để các module đối chiếu trước khi viết SQL. ERD và bộ script được xác nhận riêng bằng kết quả chạy trên CSDL thử.

## 1. Tài khoản và phiên đăng nhập

**Phương án đã chọn:** Phiên máy chủ qua cookie. Trình duyệt giữ mã phiên ngẫu nhiên. Backend tra phiên trong SQL Server và dùng khóa tài khoản cùng vai trò từ bảng người dùng để tạo `req.user = { id, role }`. `req.user.id`, `account.id` trong đặc tả và `users.user_id` chỉ cùng một định danh.

| Bảng | Cột | Kiểu SQL dùng để đối chiếu | NULL hoặc mặc định | Khóa và quy tắc |
| --- | --- | --- | --- | --- |
| `users` | `user_id` | `INT` | Bắt buộc | PK. Nguồn của `user_id` và `owner_user_id` ở các module sử dụng. |
| `users` | `email`, `password_hash`, `role`, `status` | Chuỗi theo đặc tả tài khoản | Bắt buộc | Email duy nhất sau chuẩn hóa. Vai trò là `customer` hoặc `admin`. Mật khẩu lưu dạng băm. |
| `users` | `avatar_file_id` | `INT` | `NULL` khi chưa có avatar | GĐ2 bổ sung qua migration auth-avatar; FK → files.file_id không cascade. API chỉ gắn file ready có purpose avatar và cùng user_id; chỉ chủ phiên được nhận URL đọc có hạn. |
| `users` | `deleted_at` | `DATETIME2` | `NULL` khi chưa xóa | Thời điểm đóng tài khoản. Ràng buộc `CK_users_deleted_locked` yêu cầu hồ sơ đã xóa giữ trạng thái `locked`. |
| `registration_codes` | `email`, `digest`, `sent_at`, `attempts`, `consumed` | `VARCHAR(254)`, `BINARY(32)`, `DATETIME2`, `TINYINT`, `BIT` | Bắt buộc, số lần thử và trạng thái đã dùng mặc định 0 | PK `email`. Mã đăng ký lưu dưới dạng giá trị băm. |
| `social_identities` | `provider`, `subject`, `user_id`, `linked_at` | `VARCHAR(10)`, `VARCHAR(128)`, `INT`, `DATETIME2` | Bắt buộc | PK `(provider, subject)`, FK `user_id → users.user_id`, duy nhất `(user_id, provider)`. Ứng dụng hiện dùng Google. |
| `account_deletion_codes` | `user_id`, `digest`, `sent_at`, `attempts` | `INT`, `BINARY(32)`, `DATETIME2`, `TINYINT` | Bắt buộc, số lần thử mặc định 0 | `user_id` là PK và FK đến `users`. Mỗi khách tối đa một mã hiện hành, giới hạn 5 lần thử. |
| `auth_sessions` | `session_token_hash` | `BINARY(32)` | Bắt buộc | PK. Bản băm SHA-256 của mã phiên. |
| `auth_sessions` | `user_id` | `INT` | Bắt buộc | FK → `users.user_id`. Một tài khoản có thể có nhiều phiên. |
| `auth_sessions` | `created_at`, `expires_at`, `absolute_expires_at` | `DATETIME2` theo UTC | Bắt buộc | Thời điểm tạo, hạn theo hoạt động và hạn tối đa. Backend kiểm tra cả hai hạn. |
| `auth_sessions` | `revoked_at` | `DATETIME2` theo UTC | `NULL` khi chưa thu hồi | Đăng xuất thu hồi phiên hiện tại. Khóa tài khoản hoặc đổi/đặt lại mật khẩu thu hồi các phiên của tài khoản. |

Sổ địa chỉ liên kết tài khoản qua addresses.user_id. Cập nhật 10/12 theo yêu cầu bổ sung district và ward bắt buộc trên form/API. Migration auth-address-street.draft.sql thêm street_address NVARCHAR(255) NULL để giữ dữ liệu cũ. API thêm/sửa yêu cầu street_address, ghép với thông tin bổ sung để lưu detail và bàn cho checkout qua address_detail. SQL ràng buộc địa chỉ có street_address phải có district và ward hợp lệ. Đơn đã đặt giữ bản chụp địa chỉ.

Nguồn đối chiếu: [Tài khoản và phân quyền của Quang](../giai-doan-1/quang-tai-khoan-phan-quyen.md), [giỏ và đơn của Quyên](../giai-doan-1/quyen-gio-hang-don-hang.md), [vận chuyển của Vũ Huy](../giai-doan-1/vu-huy-thanh-toan-van-chuyen.md).

## 2. Sản phẩm, thiết kế, giỏ, đơn và QR

| Bảng hoặc nhóm dữ liệu | Cột dùng chung | Kiểu SQL hoặc dữ liệu logic | Khóa và quy tắc |
| --- | --- | --- | --- |
| `products` | `product_id` | `INT` | PK. Danh mục GĐ1 giữ ID 1–8. Chỉ SP7 có QR. |
| `designs`, `design_versions` | `design_id`, `version_id`, `version_no` | `INT` | PK lần lượt là `design_id` và `version_id`; `version_id` phải thuộc đúng `design_id`. Số phiên bản duy nhất theo thiết kế. |
| `designs` | `user_id`, `product_id`, `combo_group_id`, `created_at` | `INT`, `INT`, `INT NULL`, `DATETIME2` UTC | FK `user_id → users.user_id`, `product_id → products.product_id`, `combo_group_id → combo_groups.combo_group_id`. SP8 bắt buộc nhóm; sản phẩm đơn để `NULL`. |
| `design_versions` | `design_id`, `version_no`, `template_id`, `physical_size`, `canvas_config_json`, `preview_file_id`, `print_file_id`, `created_at` | `INT`, `INT`, `INT`, `VARCHAR(20)`, `NVARCHAR(MAX)`, `INT NULL`, `INT NULL`, `DATETIME2` UTC | FK `design_id`, `template_id → templates.template_id`, file IDs → `files.file_id`; UNIQUE `(design_id, version_no)`; JSON phải qua `ISJSON`. `template_id` bắt buộc; hai file ID có thể `NULL` khi nháp. |
| `combo_groups` | `combo_group_id`, `user_id`, `created_at` | `INT`, `INT`, `DATETIME2` UTC | PK `combo_group_id INT IDENTITY`; FK `user_id → users.user_id`. Nhóm được thiết kế SP8 tham chiếu; thông tin thứ tự thành phần thuộc các bảng giỏ/đơn tương ứng. |
| Dòng giỏ và `order_items` | `quantity`, `options_json`, `options_snapshot`, `personal_note` | `INT` cho số lượng, JSON cho lựa chọn, chuỗi Unicode cho ghi chú | API giỏ chấp nhận số lượng 1–99 cho một dòng. Lựa chọn/phụ kiện lưu có cấu trúc trong giỏ và sao chép thành `options_snapshot` khi đặt. `personal_note` là ghi chú dòng giỏ. |
| Dòng giỏ và `order_items` | `design_id`, `version_id` | `INT` | Dùng cặp trực tiếp cho sản phẩm một thiết kế. SP8 lấy cặp thiết kế/phiên bản từ hai dòng thành phần. Dòng đơn giữ phiên bản lúc đặt. Phiên bản đã thanh toán được khóa và dùng để truy xuất thành phẩm. |
| `order_items` | `memory_id` | `INT NULL` | Hệ thống cấp trang kỷ niệm khi tạo dòng đơn SP7 và liên kết đúng chủ sở hữu. Sản phẩm khác để NULL. |
| `cart_item_components`, `order_item_components` | Khóa dòng cha, `component_no`, `design_id`, `version_id` | `TINYINT` cho `component_no`, `INT` cho các mã | Đúng hai thành phần cho mỗi dòng SP8. Thành phần 1 là photostrip, thành phần 2 là frame. Bản lưu trong đơn giữ riêng hai cặp thiết kế/phiên bản để xuất hai PNG đúng thành phần. |
| Dòng giỏ và `order_items` của SP8 | `combo_group_id` | `INT` | Liên kết hai thành phần của cùng nhóm thiết kế. |
| `memories` | `memory_id`, `owner_user_id`, `design_id` | `INT` | Trang có định danh riêng. Dòng đơn giữ `memory_id` và phiên bản thiết kế. Backend kiểm tra chủ dòng đơn và trạng thái thanh toán trước khi quản lý trang. |
| Chia sẻ QR | `public_code`, `share_status` | Chuỗi và tập giá trị | Mã công khai duy nhất và giữ nguyên khi sửa hoặc tạm tắt/bật lại. Trạng thái dùng `draft`, `active`, `disabled`. `share_url` là URL dẫn xuất từ mã công khai. |
| Đơn và thanh toán | `order_id`, `payment_method`, `grand_total` | `INT` cho mã đơn, chuỗi mã cho phương thức, `DECIMAL(19,0)` cho tổng VND | Checkout hiện hành dùng VNPay Sandbox. `orders.grand_total` là nguồn của `amount_due` trong module thanh toán. Một đơn có thể có nhiều lần thanh toán VNPay. |

Với QR, nháp chưa gắn đơn hết hạn sau 7 ngày từ lần cập nhật cuối. Trang đã kích hoạt có hiệu lực 180 ngày từ lần bật đầu. Đơn hủy hoặc trang hết hạn thì khóa chia sẻ và quyền đọc tài nguyên ngay. Phân biệt ảnh được chia sẻ với ảnh nguồn riêng tư. File in lấy đúng phiên bản gắn với dòng đơn đã thanh toán.

Nguồn đối chiếu: [danh mục Kim Anh](../giai-doan-1/kim-anh-san-pham.md), [Studio của Vanh](../giai-doan-1/vanh-thiet-ke-studio.md), [giỏ và đơn của Quyên](../giai-doan-1/quyen-gio-hang-don-hang.md), [QR của Huy](../giai-doan-1/huy-qr-trien-khai.md), [thanh toán của Vũ Huy](../giai-doan-1/vu-huy-thanh-toan-van-chuyen.md).

## 3. File và upload

| Bảng | Cột | Kiểu SQL | Khóa, quy tắc và quyền |
| --- | --- | --- | --- |
| `files` | `file_id` | `INT IDENTITY` | PK nội bộ. Mã `img_01` chỉ là khóa tạm trong trình duyệt, không phải ID database. |
| `files` | `user_id` | `INT` | Bắt buộc, FK → `users.user_id`; lấy từ phiên xác thực server, không nhận chủ sở hữu do client khai báo. |
| `files` | `purpose` | `VARCHAR(16)` | Các mục đích được dùng gồm `source`, `preview`, `print`, `share_copy`, `avatar` và `studio_asset`. Nhãn `music` còn trong lược đồ kế thừa. Mỗi luồng tải tệp kiểm tra mục đích và quyền riêng. |
| `files` | `storage_key` | `NVARCHAR(512)` | Khóa object nội bộ trong bucket Cloudflare R2 riêng; duy nhất, không lưu URL ký hoặc URL công khai. Không trả khóa này cho client. |
| `files` | `mime_type`, `size_bytes` | `VARCHAR(100)`, `BIGINT` | MIME phải được phát hiện từ nội dung, không tin khai báo/đuôi file. `source`: JPEG/PNG/WebP ≤ 10.000.000 byte; `print`: PNG ≤ 20.971.520 byte. |
| `files` | `width`, `height` | `INT NULL` | Kích thước pixel đọc từ nội dung sau upload; cả hai NULL khi `pending` hoặc `music`, nếu có thì đều dương. Q04 chưa chốt ngưỡng pixel nguồn. |
| `files` | `status` | `VARCHAR(20)` | Migration 022 quy định `pending`, `verifying`, `unavailable`, `processing`, `ready`, `failed` và `deleted`. Backend kiểm tra quyền và trạng thái trước khi cấp URL đọc. |
| `files` | `created_at`, `deleted_at` | `DATETIME2` UTC | `created_at` do SQL Server ghi; `deleted_at` chỉ có khi trạng thái `deleted`. |

**Quyền và luồng upload:** người dùng đã xác thực xin URL PUT có chữ ký ngắn hạn, tải trực tiếp lên bucket riêng, rồi gọi bước complete. Backend đọc object, so MIME/dung lượng khai báo với nội dung thực và lấy pixel trước khi chuyển `pending` → `ready`. `GET /api/uploads/:fileId` chỉ cấp URL đọc ngắn hạn cho `source`/`preview` của đúng chủ sở hữu. Sai chủ hoặc không tồn tại trả cùng `404`.

QR không dùng endpoint riêng tư này: Huy kiểm tra trạng thái `active`, hạn và đơn trước khi cấp bản `share_copy` theo Q06–Q07; không cho link QR đọc `source`. Khách sở hữu đơn và Admin tải thành phẩm qua API theo quyền, trạng thái thanh toán, dòng đơn và phiên bản thiết kế. Xem [đặc tả quyền](../giai-doan-1/quang-tai-khoan-phan-quyen.md), [Q06–Q08](../giai-doan-1/huy-qr-trien-khai.md) và [quy trình upload](../api/README.md#upload-file-yến).

Không seed dòng `files` giả và không tự đặt hạn xóa ảnh nguồn. Thời hạn dọn `share_copy` theo Q07 là trách nhiệm luồng QR; dọn file khác cần chính sách được duyệt. Migration: [006-uploads-files-schema.sql](../../backend/database/migrations/006-uploads-files-schema.sql), chạy sau baseline và verify-schema.sql; không phụ thuộc seed COD 005. Bản upload cũ VARCHAR(20)/DATETIME2(3) được giữ nguyên khi cập nhật; baseline dùng VARCHAR(16)/DATETIME2(7).

## 4. Các đối tượng bổ sung sau baseline

| Nhóm | Đối tượng bổ sung | Căn cứ |
| --- | --- | --- |
| Xác thực và đóng tài khoản | `registration_codes`, `social_identities`, `account_deletion_codes`, `users.deleted_at` | [OTP/Google](../../backend/database/migrations/auth-otp-social.sql) và [xóa tài khoản](../../backend/database/migrations/auth-account-removal.sql) |
| Gợi ý sản phẩm | `recommendation_events`, gồm PK `event_id`, FK tùy chọn đến `users` và `products`, `visitor_hash`, loại sự kiện, từ khóa và thời điểm | [Migration 031](../../backend/database/migrations/031-recommendation-events.sql) và [đặc tả các trường](../recommendation/database-design.md) |
| Liên hệ và tương tác | `contact_messages`, `wishlist_items`, `review_images` | [Migration 013](../../backend/database/migrations/013-contact-messages.sql), [Wishlist](../../backend/database/migrations/wishlist-items.sql), [ảnh đánh giá](../../backend/database/migrations/review-images.sql) |
| Danh mục và khuyến mãi | `product_categories`, `promotion_campaigns`, `promotion_campaign_products` | [Migration 023](../../backend/database/migrations/023-product-categories.sql) và [migration 024](../../backend/database/migrations/024-product-promotions.sql) |
| Địa giới | `wards` liên kết với danh mục tỉnh/thành để hiển thị lựa chọn địa chỉ | [Migration 025](../../backend/database/migrations/025-administrative-wards.sql) |
| Thiết kế và tài nguyên | `design_version_files` và `asset_products` | [Migration 021](../../backend/database/migrations/021-design-version-source-files.sql) và [migration 026](../../backend/database/migrations/026-admin-studio-assets.sql) |
| Thành phẩm SP7 và giá bản in | `order_items.print_file_id`, `print_file_status` và `additional_copy_unit_price` | [Migration 015](../../backend/database/migrations/015-order-print-files.sql) và [migration 029](../../backend/database/migrations/029-order-print-copy-pricing.sql) |

## 5. Dữ liệu thử dùng để đối chiếu

| Ca | Tham chiếu | Kết quả cần đối chiếu |
| --- | --- | --- |
| SP7 | `product_id=7`, `design_id=101`, `version_id=501`, `memory_id=71` | File in và mã QR trỏ tới đúng trang kỷ niệm của dòng SP7 đã thanh toán. |
| SP8 | `product_id=8`, `combo_group_id=301`, thành phần 1 `(201, 601)`, thành phần 2 `(202, 602)` | Dòng đơn lưu cố định cả hai cặp `(design_id, version_id)`. Mỗi thành phần truy vết được file in riêng. |

Các số trên là dữ liệu thử từ đặc tả Quyên. Kết quả kiểm tra schema, seed và quan hệ được ghi sau khi chạy script trên CSDL thử theo [quy trình SQL](../../backend/database/migrations/README.md).
