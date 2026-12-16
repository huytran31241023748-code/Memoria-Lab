# Từ điển dữ liệu — Huy tiếp nhận từ Yến

> Từ điển theo mốc thiết kế. Đối chiếu [ERD baseline](erd-doi-chieu.md), [sổ migration](../../backend/database/migrations/README.md) và kết quả Azure theo phiên bản trước khi sử dụng cấu trúc trong báo cáo hoặc code.

Điều chỉnh 07/12: giữ nguyên nội dung và đóng góp Yến đã bàn ở GĐ1. Huy quản lý bản cấu trúc chung từ GĐ2; chủ module cung cấp trường, ràng buộc và script của mình theo [quy trình SQL](../../backend/database/migrations/README.md). ERD nháp ghi người xây ban đầu không tự chuyển thành ERD đã nghiệm thu. Yến chuẩn bị lớp kết nối mssql và phụ trách dữ liệu file của module upload. Huy cấu hình kết nối thực tế.

**Loại:** Cả hai. **Giai đoạn 1:** Bản bàn giao dữ liệu dùng chung. Các bảng dưới đây ghi tên và quy tắc để các module đối chiếu trước khi viết SQL. ERD và bộ script được xác nhận riêng bằng kết quả chạy trên CSDL thử.

## 1. Tài khoản và phiên đăng nhập

**Phương án đã chọn:** Phiên máy chủ qua cookie. Trình duyệt giữ mã phiên ngẫu nhiên. Backend tra phiên trong SQL Server và dùng khóa tài khoản cùng vai trò từ bảng người dùng để tạo `req.user = { id, role }`. `req.user.id`, `account.id` trong đặc tả và `users.user_id` chỉ cùng một định danh.

| Bảng | Cột | Kiểu SQL dùng để đối chiếu | NULL hoặc mặc định | Khóa và quy tắc |
| --- | --- | --- | --- | --- |
| `users` | `user_id` | `INT` | Bắt buộc | PK. Nguồn của `user_id` và `owner_user_id` ở các module sử dụng. |
| `users` | `email`, `password_hash`, `role`, `status` | Chuỗi theo đặc tả tài khoản | Bắt buộc | Email duy nhất sau chuẩn hóa. Vai trò là `customer` hoặc `admin`. Mật khẩu lưu dạng băm. |
| `users` | `avatar_file_id` | `INT` | `NULL` khi chưa có avatar | GĐ2 bổ sung qua migration auth-avatar; FK → files.file_id không cascade. API chỉ gắn file ready có purpose avatar và cùng user_id; chỉ chủ phiên được nhận URL đọc có hạn. |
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
| Dòng giỏ và `order_items` | `quantity`, `options_json`, `options_snapshot`, `personal_note` | `INT` cho số lượng, JSON cho lựa chọn, chuỗi Unicode cho ghi chú | Số lượng 1–10. Lựa chọn/phụ kiện lưu có cấu trúc trong giỏ và sao chép thành `options_snapshot` khi đặt. `personal_note` là ghi chú dòng giỏ. |
| Dòng giỏ và `order_items` | `design_id`, `version_id` | `INT` | Dùng cặp trực tiếp cho sản phẩm một thiết kế. SP8 lấy cặp thiết kế/phiên bản từ hai dòng thành phần. Dòng đơn giữ phiên bản lúc đặt và cập nhật qua luồng gửi bản sửa có ghi lịch sử. |
| Dòng giỏ và `order_items` | `memory_id` | `INT` | Bắt buộc với SP7, `NULL` với sản phẩm khác. Kiểm tra cùng chủ sở hữu, sản phẩm, thiết kế và phiên bản trước khi ghi. |
| `cart_item_components`, `order_item_components` | Khóa dòng cha, `component_no`, `design_id`, `version_id` | `TINYINT` cho `component_no`, `INT` cho các mã | Đúng hai thành phần cho mỗi dòng SP8. Thành phần 1 là photostrip, thành phần 2 là frame. Bản lưu trong đơn giữ riêng hai cặp thiết kế/phiên bản để duyệt và xuất hai PNG. |
| Dòng giỏ và `order_items` của SP8 | `combo_group_id` | `INT` | Liên kết hai thành phần của cùng nhóm thiết kế. |
| Trang kỷ niệm SP7 | `memory_id`, `owner_user_id`, `design_id`, `version_id` | `INT` | Trang có định danh riêng, thuộc tài khoản và liên kết đúng thiết kế SP7. Quyền quản lý lấy từ phiên đăng nhập. |
| Chia sẻ QR | `public_code`, `share_status` | Chuỗi và tập giá trị | Mã công khai duy nhất và giữ nguyên khi sửa hoặc tạm tắt/bật lại. Trạng thái dùng `draft`, `active`, `disabled`. `share_url` là URL dẫn xuất từ mã công khai. |
| Đơn và thanh toán | `order_id`, `payment_method`, `grand_total` | `INT` cho mã đơn, chuỗi mã cho phương thức, `DECIMAL(19,0)` cho tổng VND | `COD`/`VNPAY`. `orders.grand_total` là nguồn duy nhất của `amount_due` trong module thanh toán. Một đơn có thể có nhiều lần thanh toán VNPay. |

Với QR, nháp chưa gắn đơn hết hạn sau 7 ngày từ lần cập nhật cuối. Trang đã kích hoạt có hiệu lực 180 ngày từ lần bật đầu. Đơn hủy hoặc trang hết hạn thì khóa chia sẻ và quyền đọc tài nguyên ngay. Phân biệt ảnh được chia sẻ với ảnh nguồn riêng tư. File in lấy phiên bản đã được duyệt của dòng đơn.

Nguồn đối chiếu: [danh mục Kim Anh](../giai-doan-1/kim-anh-san-pham.md), [Studio của Vanh](../giai-doan-1/vanh-thiet-ke-studio.md), [giỏ và đơn của Quyên](../giai-doan-1/quyen-gio-hang-don-hang.md), [QR của Huy](../giai-doan-1/huy-qr-trien-khai.md), [thanh toán của Vũ Huy](../giai-doan-1/vu-huy-thanh-toan-van-chuyen.md).

## 3. File và upload

| Bảng | Cột | Kiểu SQL | Khóa, quy tắc và quyền |
| --- | --- | --- | --- |
| `files` | `file_id` | `INT IDENTITY` | PK nội bộ. Mã `img_01` chỉ là khóa tạm trong trình duyệt, không phải ID database. |
| `files` | `user_id` | `INT` | Bắt buộc, FK → `users.user_id`; lấy từ phiên xác thực server, không nhận chủ sở hữu do client khai báo. |
| `files` | `purpose` | `VARCHAR(16)` | Một trong `source`, `preview`, `print`, `share_copy`, `music`; migration avatar bổ sung `avatar` riêng. Endpoint `/api/uploads` chỉ tạo `source`; avatar dùng endpoint auth riêng. File in, QR share-copy, nhạc và tài nguyên Studio đi qua module quản lý tương ứng. |
| `files` | `storage_key` | `NVARCHAR(512)` | Khóa object nội bộ trong bucket Cloudflare R2 riêng; duy nhất, không lưu URL ký hoặc URL công khai. Không trả khóa này cho client. |
| `files` | `mime_type`, `size_bytes` | `VARCHAR(100)`, `BIGINT` | MIME phải được phát hiện từ nội dung, không tin khai báo/đuôi file. `source`: JPEG/PNG/WebP ≤ 10.000.000 byte; `print`: PNG ≤ 20.971.520 byte. |
| `files` | `width`, `height` | `INT NULL` | Kích thước pixel đọc từ nội dung sau upload; cả hai NULL khi `pending` hoặc `music`, nếu có thì đều dương. Q04 chưa chốt ngưỡng pixel nguồn. |
| `files` | `status` | `VARCHAR(20)` | `pending` → `ready` sau xác minh; sai nội dung chuyển `failed`; `deleted` dành cho quy trình dọn sau này. Chỉ `ready` mới được cấp URL đọc. |
| `files` | `created_at`, `deleted_at` | `DATETIME2` UTC | `created_at` do SQL Server ghi; `deleted_at` chỉ có khi trạng thái `deleted`. |

**Quyền và luồng upload:** người dùng đã xác thực xin URL PUT có chữ ký ngắn hạn, tải trực tiếp lên bucket riêng, rồi gọi bước complete. Backend đọc object, so MIME/dung lượng khai báo với nội dung thực và lấy pixel trước khi chuyển `pending` → `ready`. `GET /api/uploads/:fileId` chỉ cấp URL đọc ngắn hạn cho `source`/`preview` của đúng chủ sở hữu. Sai chủ hoặc không tồn tại trả cùng `404`.

QR không dùng endpoint riêng tư này: Huy kiểm tra trạng thái `active`, hạn và đơn trước khi cấp bản `share_copy` theo Q06–Q07; không cho link QR đọc `source`. File `print` chỉ Cường/Admin tải qua kiểm tra đúng đơn, đúng phiên bản đã duyệt. Xem [đặc tả quyền](../giai-doan-1/quang-tai-khoan-phan-quyen.md), [Q06–Q08](../giai-doan-1/huy-qr-trien-khai.md) và [quy trình upload](../api/README.md#upload-file-yến).

Không seed dòng `files` giả và không tự đặt hạn xóa ảnh nguồn. Thời hạn dọn `share_copy` theo Q07 là trách nhiệm luồng QR; dọn file khác cần chính sách được duyệt. Migration: [006-uploads-files-schema.sql](../../backend/database/migrations/006-uploads-files-schema.sql), chạy sau baseline và verify-schema.sql; không phụ thuộc seed COD 005. Bản upload cũ VARCHAR(20)/DATETIME2(3) được giữ nguyên khi cập nhật; baseline dùng VARCHAR(16)/DATETIME2(7).

## 4. Dữ liệu thử dùng để đối chiếu

| Ca | Tham chiếu | Kết quả cần đối chiếu |
| --- | --- | --- |
| SP7 | `product_id=7`, `design_id=101`, `version_id=501`, `memory_id=71` | Giỏ, dòng đơn và file in dùng đúng trang kỷ niệm của phiên bản đã duyệt. |
| SP8 | `product_id=8`, `combo_group_id=301`, thành phần 1 `(201, 601)`, thành phần 2 `(202, 602)` | Dòng đơn lưu cố định cả hai cặp `(design_id, version_id)`. Mỗi thành phần truy vết được file in riêng. |

Các số trên là dữ liệu thử từ đặc tả Quyên. Kết quả kiểm tra schema, seed và quan hệ được ghi sau khi chạy script trên CSDL thử theo [quy trình SQL](../../backend/database/migrations/README.md).
