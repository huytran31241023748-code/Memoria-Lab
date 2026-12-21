# ERD baseline và đối chiếu tài liệu kiến trúc của Yến

Sơ đồ Draw.io mô tả cấu trúc ở commit e11b978. Các bảng và quan hệ trong sơ đồ giữ theo baseline để đối chiếu quá trình phát triển.

## Phạm vi và nguồn

- ERD: [erd.drawio](erd.drawio). Mở bằng diagrams.net; chọn tab 00 để đọc chú giải, A–G để xem chi tiết. Có 9 trang: tổng quan, 7 nhóm và bản nháp gốc của Yến.
- Căn cứ vật lý: [create-tables.sql](../../backend/database/create-tables.sql), gồm batch migration 001 nhúng nguyên văn; đối chiếu độc lập với [verify-schema.sql](../../backend/database/verify-schema.sql). Mốc nguồn main: `e11b97859aae6f155fbd2230664c6e3ceb8a6ef6`.
- Đầu vào tham khảo: `Memoria-Lab-Kien-truc-va-Co-so-du-lieu (1).docx` do trưởng nhóm cung cấp; sử dụng cách chia 7 khối tại mục 4.3. Không coi các đề xuất/mốc chờ trong file là quyết định mới.
- Bảo toàn nội dung bản nháp draw.io cũ trong trang `08 - Bản nháp gốc của Yến`; không sửa Word, SQL, API, cấu hình dịch vụ hoặc dữ liệu nhóm trong đợt này.
- 46 bảng, 377 cột, 46 PK và 89 ràng buộc FK. Đây là số liệu tại mốc baseline. Xem phần đối chiếu sau migration bên dưới.

## Đối chiếu sau migration

Lượt cài thử ngày 16/12/2026 ghi nhận 55 bảng dbo, 464 cột và 109 khóa ngoại ở mốc đó. Sau PR #113, lượt cài mới theo [Setup Guide](../SETUP_GUIDE.md) chạy đủ 43 script và ghi nhận 59 bảng dbo. Hai kết quả thuộc các database local riêng. Tra bằng chứng Azure theo từng mốc ở [sổ migration](../../backend/database/migrations/README.md).

Các phần bổ sung so với sơ đồ baseline gồm tài khoản yêu thích, ảnh đánh giá, hộp thư Liên hệ, quan hệ tệp nguồn với phiên bản thiết kế, danh mục sản phẩm, chương trình khuyến mãi, danh mục phường/xã và ánh xạ tài nguyên Studio. Migration cũng bổ sung dữ liệu thành phẩm SP7 và đơn giá bản in thêm trong dòng đơn. Các nhóm và tệp SQL tương ứng được liệt kê trong [từ điển dữ liệu](tu-dien-du-lieu.md).

Từ các PR #100, #103 và #113, phạm vi sau migration bổ sung `recommendation_events` liên kết tùy chọn với `users` và `products`, `social_identities` và `account_deletion_codes` liên kết với `users`, `registration_codes` dùng email làm khóa chính và cột `users.deleted_at`. Xem [từ điển tài khoản và phiên](tu-dien-du-lieu.md#1-tài-khoản-và-phiên-đăng-nhập) và [đặc tả bảng gợi ý](../recommendation/database-design.md#3-bảng-mới-dborecommendation_events).

Các bảng đối chiếu bên dưới giữ thông tin tại thời điểm thiết kế baseline. Luồng thanh toán, QR và bàn giao thành phẩm hiện hành theo [đặc tả dự án](../../REQUIREMENTS.md) và [Change Log](../../CHANGELOG.md).

## Cách đọc và mức bảo đảm

Bảng màu thuộc nhóm đang xem là bảng chính, có đủ cột và kiểu/NULL/IDENTITY. Bảng xám chỉ nhắc cột liên kết; tên trang bên cạnh chỉ nơi xem đầy đủ. PK/FK/UQ trên cột là dấu thuộc khóa; khóa ghép phải đọc toàn bộ danh sách ở bảng phía dưới, không hiểu mỗi cột là một UNIQUE độc lập.

Mỗi FK được vẽ một lần tại trang sở hữu bảng con. Hướng cha → con. Với một dòng con, cha là 1 nếu mọi cột FK bắt buộc hoặc 0..1 nếu FK cho phép NULL; với một dòng cha, số dòng con là 0..N, hoặc 0..1 khi bộ cột FK đồng thời là PK/UNIQUE không lọc. SQL không bắt buộc một dòng cha phải có dòng con. Tên ràng buộc, bộ cột và bảng đích có trong tooltip đường nối và bảng kiểm kê dưới đây.

Quyền sở hữu, SP7, đúng hai thành phần combo, bất biến thiết kế sau đặt, giới hạn lượt voucher và điều kiện chuyển trạng thái cần xử lý/kiểm thử service nếu SQL chưa có ràng buộc tương ứng. Không vẽ thêm quan hệ mong muốn như thể đã tồn tại.

## Các điểm không áp dụng nguyên văn từ tài liệu

| Nội dung trong file Yến | Cấu trúc/quy ước hiện có | Cách xử lý ở đợt ERD |
| --- | --- | --- |
| Mọi ID nội bộ tự tăng; seed sản phẩm bằng IDENTITY_INSERT | products.product_id là INT PK, không IDENTITY; nhiều bảng nối có PK ghép; session/token có PK băm | Vẽ đúng khóa từng bảng, không thêm ID hoặc IDENTITY_INSERT. |
| users.email NVARCHAR(254); display_name NVARCHAR(100) NULL; role/status VARCHAR(10) | Theo baseline và code auth: email VARCHAR(254) BIN2; display_name NVARCHAR(200) NOT NULL; role/status VARCHAR(16) | Giữ hợp đồng auth hiện tại, không thu hẹp kiểu hoặc đổi NULL. |
| password_reset_requests.reset_id là PK | token_hash BINARY(32) là PK, không có reset_id | Không tạo/reset_id trên ERD. |
| login_attempts.attempt_key VARCHAR(200) | CHAR(64) BIN2 theo code auth | Giữ CHAR(64), không thay bộ băm. |
| addresses/products/designs có thêm created_at/updated_at | Một số cột thời gian nêu trong Word chưa có ở SQL | Không tự thêm cột; xem bảng sai khác chi tiết. |
| Ảnh có role overview/detail/lifestyle và UNIQUE(product_id,role) | product_images dùng main/gallery; UQ(product_id,role,sort_no) | Giữ vai trò và khóa đang dùng bởi seed; ba ảnh không có nghĩa ba enum role khác nhau. |
| physical_size dùng 5x15/10x15, kiểu VARCHAR(10) | Seed dùng 5x15cm/10x15cm/A5; cột VARCHAR(20) | Giữ dữ liệu và kiểu SQL, không đổi đơn vị bằng ERD. |
| files.user_id NULL cho file hệ thống; purpose có asset; size_bytes INT | SQL: user_id NOT NULL; purpose không có asset; size_bytes BIGINT. PR upload có phần cần đối chiếu riêng | Không áp dụng thay đổi quyền/sở hữu hoặc thêm purpose từ file này. |
| Khóa ghép memories(memory_id,owner_user_id) và FK ghép từ giỏ/đơn | SQL có FK memory_id đơn; order_items không có user_id để tạo cặp như Word mô tả | Chưa có cưỡng chế chủ sở hữu ở các FK này; vẽ FK thật và ghi khoảng trống, service vẫn phải kiểm tra đúng chủ. |
| memories.music_asset_id → assets | Chưa có cột/FK này trong baseline | Nhạc nền thuộc đề xuất cũ đã đưa ra khỏi phạm vi triển khai. |
| memory_photos PK(memory_id,file_id) | PK(memory_id,sort_no), UQ(memory_id,file_id) | Vẽ đúng PK và UQ; không đảo khóa. |
| cart/order quantity tối đa 10 | SQL quantity > 0; quy ước hiện hành không áp trần 10 | Không mang giới hạn 10 cũ vào ERD/nghiệp vụ. |
| Voucher scope=products; đoạn chung nói percent DECIMAL(5,2) | scope=product/all; vouchers.value và snapshot DECIMAL(19,2), fixed có CHECK số nguyên | Giữ enum/kiểu thống nhất; không tạo loại voucher thứ ba. |
| shipping_rates PK(zone_code,rate_version); delivery_attempts.attempt_id | SQL có rate_id PK và UQ(zone_code,rate_version); delivery_attempt_id PK | Giữ nguyên code/migration vận chuyển, không đổi tên khóa. |
| payment_events.txn_ref và các trạng thái COD not_collectable, vận chuyển returning/returned | SQL hiện không có cột/giá trị CHECK tương ứng | Không coi là chức năng đã chốt hoặc thêm miền giá trị vào ERD. |
| reviews.order_item_id UNIQUE, quan hệ order_items → reviews là 0..1 | SQL UQ(user_id,order_item_id): một dòng đơn có thể có nhiều review nếu khác user ở mức ràng buộc vật lý | Vẽ 0..N theo FK hiện có; service phải kiểm tra người mua. Muốn bảo đảm một review/dòng đơn ở DB cần migration riêng. |
| files → memory_photos ghi N–M | Mỗi memory_photos trỏ một files; FK này là cha files → nhiều dòng memory_photos | Vẽ 1 → 0..N; memories và files là N–M qua memory_photos. |
| Tạo payment_attempts trong transaction tạo đơn; endpoint COD được mô tả có thể tạo đơn | Hợp đồng hiện tại: Quyên tạo đơn, shipment/COD trong transaction; Vũ Huy tạo lần thử VNPay sau đó | Không thay luồng tạo đơn hoặc API từ bản Word. |
| Ép ID khách về 25, chủ trang 12; dùng băm mật khẩu giữ chỗ | ID thực tế do SQL cấp; seed tài khoản dùng công cụ của Quang và băm thật | Không tạo tài khoản/hash/ID giả từ ví dụ để báo hoàn thành. |

Các mục M1–M19 của file là danh sách vấn đề tại thời điểm soạn, không phải 19 quyết định đang mở của dự án. Phí demo, thời hạn VNPay, điều kiện hủy và thu COD đã có tài liệu/code cập nhật; không mở lại hoặc sửa theo số cũ chỉ vì file còn ghi “chờ”. Đợt này chỉ đối chiếu, không phê duyệt biểu phí hay chọn chính sách mới.

## Sai khác cột phát hiện khi đối chiếu

Đối chiếu 380 trường được liệt kê tại mục 5 với 377 cột SQL. Có 137 dòng khác kiểu, NULL, IDENTITY hoặc danh sách cột. “Chưa có ở SQL” là khoảng trống/đề xuất cần xem xét, không tự kết luận Word sai; ERD vẫn mô tả đúng hiện trạng SQL. Bảng này không tự cập nhật schema.

| Bảng.cột | Trong tài liệu Yến | Trong SQL | Sai khác |
| --- | --- | --- | --- |
| `users.email` | NVARCHAR(254); NULL=Không | VARCHAR(254); NOT NULL | Khác kiểu/độ dài |
| `users.display_name` | NVARCHAR(100); NULL=Có | NVARCHAR(200); NOT NULL | Khác kiểu/độ dài; Khác NULL/NOT NULL |
| `users.role` | VARCHAR(10); NULL=Không | VARCHAR(16); NOT NULL | Khác kiểu/độ dài |
| `users.status` | VARCHAR(10); NULL=Không | VARCHAR(16); NOT NULL | Khác kiểu/độ dài |
| `password_reset_requests.reset_id` | INT IDENTITY; NULL=Không | Chưa có | SQL chưa có cột này |
| `login_attempts.attempt_key` | VARCHAR(200); NULL=Không | CHAR(64); NOT NULL | Khác kiểu/độ dài |
| `addresses.recipient_name` | NVARCHAR(100); NULL=Không | NVARCHAR(200); NOT NULL | Khác kiểu/độ dài |
| `addresses.district` | NVARCHAR(100); NULL=Có | NVARCHAR(200); NULL | Khác kiểu/độ dài |
| `addresses.ward` | NVARCHAR(100); NULL=Không | NVARCHAR(200); NOT NULL | Khác kiểu/độ dài |
| `addresses.detail` | NVARCHAR(255); NULL=Không | NVARCHAR(510); NOT NULL | Khác kiểu/độ dài |
| `addresses.created_at` | DATETIME2; NULL=Không | Chưa có | SQL chưa có cột này |
| `addresses.updated_at` | DATETIME2; NULL=Không | Chưa có | SQL chưa có cột này |
| `products.category_code` | VARCHAR(20); NULL=Không | VARCHAR(32); NOT NULL | Khác kiểu/độ dài |
| `products.description` | NVARCHAR(1000); NULL=Có | NVARCHAR(MAX); NOT NULL | Khác kiểu/độ dài; Khác NULL/NOT NULL |
| `products.specs_json` | NVARCHAR(MAX); NULL=Có | NVARCHAR(MAX); NOT NULL | Khác NULL/NOT NULL |
| `products.detail_description_json` | NVARCHAR(MAX); NULL=Có | NVARCHAR(MAX); NOT NULL | Khác NULL/NOT NULL |
| `products.created_at` | DATETIME2; NULL=Không | Chưa có | SQL chưa có cột này |
| `products.updated_at` | DATETIME2; NULL=Không | Chưa có | SQL chưa có cột này |
| `product_components.name` | NVARCHAR(100); NULL=Không | NVARCHAR(200); NOT NULL | Khác kiểu/độ dài |
| `product_components.physical_size` | VARCHAR(10); NULL=Không | VARCHAR(20); NOT NULL | Khác kiểu/độ dài |
| `product_components.layout` | VARCHAR(20); NULL=Không | VARCHAR(32); NOT NULL | Khác kiểu/độ dài |
| `product_components.min_photos` | TINYINT; NULL=Không | INT; NOT NULL | Khác kiểu/độ dài |
| `product_components.max_photos` | TINYINT; NULL=Không | INT; NOT NULL | Khác kiểu/độ dài |
| `product_images.image_path` | VARCHAR(255); NULL=Không | NVARCHAR(512); NOT NULL | Khác kiểu/độ dài |
| `product_images.role` | VARCHAR(20); NULL=Không | VARCHAR(16); NOT NULL | Khác kiểu/độ dài |
| `product_images.sort_no` | TINYINT; NULL=Không | INT; NOT NULL | Khác kiểu/độ dài |
| `product_options.option_code` | VARCHAR(30); NULL=Không | VARCHAR(64); NOT NULL | Khác kiểu/độ dài |
| `product_options.label` | NVARCHAR(100); NULL=Không | NVARCHAR(200); NOT NULL | Khác kiểu/độ dài |
| `product_option_values.option_code` | VARCHAR(30); NULL=Không | VARCHAR(64); NOT NULL | Khác kiểu/độ dài |
| `product_option_values.value_code` | VARCHAR(30); NULL=Không | VARCHAR(64); NOT NULL | Khác kiểu/độ dài |
| `product_option_values.label` | NVARCHAR(100); NULL=Không | NVARCHAR(200); NOT NULL | Khác kiểu/độ dài |
| `product_relations.relation_type` | VARCHAR(20); NULL=Không | VARCHAR(32); NOT NULL | Khác kiểu/độ dài |
| `product_relations.sort_no` | TINYINT; NULL=Không | INT; NOT NULL | Khác kiểu/độ dài |
| `banners.image_path` | VARCHAR(255); NULL=Không | NVARCHAR(512); NOT NULL | Khác kiểu/độ dài |
| `banners.target_url` | VARCHAR(255); NULL=Có | NVARCHAR(1000); NULL | Khác kiểu/độ dài |
| `banners.sort_no` | TINYINT; NULL=Không | INT; NOT NULL | Khác kiểu/độ dài |
| `designs.updated_at` | DATETIME2; NULL=Không | Chưa có | SQL chưa có cột này |
| `design_versions.physical_size` | VARCHAR(10); NULL=Không | VARCHAR(20); NOT NULL | Khác kiểu/độ dài |
| `templates.template_code` | VARCHAR(30); NULL=Không | VARCHAR(64); NOT NULL | Khác kiểu/độ dài |
| `templates.physical_size` | VARCHAR(10); NULL=Không | VARCHAR(20); NOT NULL | Khác kiểu/độ dài |
| `assets.code` | VARCHAR(30); NULL=Không | VARCHAR(64); NOT NULL | Khác kiểu/độ dài |
| `assets.file_id` | INT; NULL=Có | INT; NOT NULL | Khác NULL/NOT NULL |
| `assets.license_source` | NVARCHAR(255); NULL=Không | NVARCHAR(1000); NOT NULL | Khác kiểu/độ dài |
| `files.user_id` | INT; NULL=Có | INT; NOT NULL | Khác NULL/NOT NULL |
| `files.purpose` | VARCHAR(20); NULL=Không | VARCHAR(16); NOT NULL | Khác kiểu/độ dài |
| `files.storage_key` | VARCHAR(500); NULL=Không | NVARCHAR(512); NOT NULL | Khác kiểu/độ dài |
| `files.mime_type` | VARCHAR(50); NULL=Không | VARCHAR(100); NOT NULL | Khác kiểu/độ dài |
| `files.size_bytes` | INT; NULL=Không | BIGINT; NOT NULL | Khác kiểu/độ dài |
| `memories.public_code` | VARCHAR(64); NULL=Không | VARCHAR(128); NOT NULL | Khác kiểu/độ dài |
| `memories.message` | NVARCHAR(500); NULL=Có | NVARCHAR(500); NOT NULL | Khác NULL/NOT NULL |
| `memories.music_asset_id` | INT; NULL=Có | Chưa có | SQL chưa có cột này |
| `memories.share_status` | VARCHAR(10); NULL=Không | VARCHAR(16); NOT NULL | Khác kiểu/độ dài |
| `memories.locked_reason` | VARCHAR(20); NULL=Có | VARCHAR(32); NULL | Khác kiểu/độ dài |
| `cart_items.personal_note` | NVARCHAR(500); NULL=Có | NVARCHAR(1000); NOT NULL | Khác kiểu/độ dài; Khác NULL/NOT NULL |
| `orders.order_code` | VARCHAR(20); NULL=Không | VARCHAR(64); NOT NULL | Khác kiểu/độ dài |
| `orders.order_status` | VARCHAR(30); NULL=Không | VARCHAR(32); NOT NULL | Khác kiểu/độ dài |
| `orders.payment_status` | VARCHAR(20); NULL=Không | VARCHAR(24); NOT NULL | Khác kiểu/độ dài |
| `orders.payment_status_updated_at` | DATETIME2; NULL=Không | DATETIME2; NULL | Khác NULL/NOT NULL |
| `orders.recipient_name` | NVARCHAR(100); NULL=Không | NVARCHAR(200); NOT NULL | Khác kiểu/độ dài |
| `orders.province` | NVARCHAR(100); NULL=Không | NVARCHAR(200); NOT NULL | Khác kiểu/độ dài |
| `orders.district` | NVARCHAR(100); NULL=Có | NVARCHAR(200); NULL | Khác kiểu/độ dài |
| `orders.ward` | NVARCHAR(100); NULL=Không | NVARCHAR(200); NOT NULL | Khác kiểu/độ dài |
| `orders.address_detail` | NVARCHAR(255); NULL=Không | NVARCHAR(510); NOT NULL | Khác kiểu/độ dài |
| `orders.voucher_code` | VARCHAR(30); NULL=Có | VARCHAR(64); NULL | Khác kiểu/độ dài |
| `orders.voucher_type_snapshot` | VARCHAR(10); NULL=Có | VARCHAR(16); NULL | Khác kiểu/độ dài |
| `orders.shipping_zone` | VARCHAR(5); NULL=Không | VARCHAR(10); NOT NULL | Khác kiểu/độ dài |
| `orders.cancel_reason` | NVARCHAR(300); NULL=Có | NVARCHAR(1000); NULL | Khác kiểu/độ dài |
| `order_items.spec_snapshot` | NVARCHAR(500); NULL=Không | NVARCHAR(MAX); NOT NULL | Khác kiểu/độ dài |
| `order_items.personal_note` | NVARCHAR(500); NULL=Có | NVARCHAR(1000); NOT NULL | Khác kiểu/độ dài; Khác NULL/NOT NULL |
| `order_items.design_status` | VARCHAR(30); NULL=Có | VARCHAR(24); NULL | Khác kiểu/độ dài |
| `order_items.admin_feedback` | NVARCHAR(500); NULL=Có | NVARCHAR(1000); NULL | Khác kiểu/độ dài |
| `order_item_components.design_status` | VARCHAR(30); NULL=Không | VARCHAR(24); NULL | Khác kiểu/độ dài; Khác NULL/NOT NULL |
| `order_item_components.admin_feedback` | NVARCHAR(500); NULL=Có | NVARCHAR(1000); NULL | Khác kiểu/độ dài |
| `order_status_history.from_status` | VARCHAR(30); NULL=Không | VARCHAR(32); NULL | Khác kiểu/độ dài; Khác NULL/NOT NULL |
| `order_status_history.to_status` | VARCHAR(30); NULL=Không | VARCHAR(32); NOT NULL | Khác kiểu/độ dài |
| `order_status_history.actor_type` | VARCHAR(10); NULL=Không | VARCHAR(16); NOT NULL | Khác kiểu/độ dài |
| `order_status_history.reason` | NVARCHAR(300); NULL=Có | NVARCHAR(1000); NULL | Khác kiểu/độ dài |
| `order_item_version_history.reason` | NVARCHAR(300); NULL=Có | NVARCHAR(1000); NOT NULL | Khác kiểu/độ dài; Khác NULL/NOT NULL |
| `email_outbox.event_key` | VARCHAR(100); NULL=Không | VARCHAR(128); NOT NULL | Khác kiểu/độ dài |
| `email_outbox.kind` | VARCHAR(30); NULL=Không | VARCHAR(32); NOT NULL | Khác kiểu/độ dài |
| `email_outbox.status` | VARCHAR(10); NULL=Không | VARCHAR(16); NOT NULL | Khác kiểu/độ dài |
| `email_outbox.last_error` | NVARCHAR(500); NULL=Có | NVARCHAR(512); NULL | Khác kiểu/độ dài |
| `vouchers.code` | VARCHAR(30); NULL=Không | VARCHAR(64); NOT NULL | Khác kiểu/độ dài |
| `vouchers.type` | VARCHAR(10); NULL=Không | VARCHAR(16); NOT NULL | Khác kiểu/độ dài |
| `vouchers.scope` | VARCHAR(10); NULL=Không | VARCHAR(16); NOT NULL | Khác kiểu/độ dài |
| `vouchers.status` | VARCHAR(10); NULL=Không | VARCHAR(16); NOT NULL | Khác kiểu/độ dài |
| `voucher_redemptions.state` | VARCHAR(10); NULL=Không | VARCHAR(16); NOT NULL | Khác kiểu/độ dài |
| `payment_attempts.environment` | VARCHAR(10); NULL=Không | VARCHAR(20); NOT NULL | Khác kiểu/độ dài |
| `payment_attempts.currency` | VARCHAR(3); NULL=Không | CHAR(3); NOT NULL | Khác kiểu/độ dài |
| `payment_attempts.created_at` | DATETIME2; NULL=Không | DATETIME2(3); NOT NULL | Khác kiểu/độ dài |
| `payment_attempts.expires_at` | DATETIME2; NULL=Không | DATETIME2(3); NOT NULL | Khác kiểu/độ dài |
| `payment_attempts.responded_at` | DATETIME2; NULL=Có | DATETIME2(3); NULL | Khác kiểu/độ dài |
| `payment_attempts.response_code` | VARCHAR(5); NULL=Có | VARCHAR(10); NULL | Khác kiểu/độ dài |
| `payment_attempts.transaction_status` | VARCHAR(5); NULL=Có | VARCHAR(10); NULL | Khác kiểu/độ dài |
| `payment_attempts.reconciliation_status` | VARCHAR(15); NULL=Không | VARCHAR(20); NOT NULL | Khác kiểu/độ dài |
| `payment_attempts.reconciled_at` | DATETIME2; NULL=Có | DATETIME2(3); NULL | Khác kiểu/độ dài |
| `payment_events.txn_ref` | VARCHAR(100); NULL=Có | Chưa có | SQL chưa có cột này |
| `payment_events.source` | VARCHAR(10); NULL=Không | VARCHAR(20); NOT NULL | Khác kiểu/độ dài |
| `payment_events.received_at` | DATETIME2; NULL=Không | DATETIME2(3); NOT NULL | Khác kiểu/độ dài |
| `payment_events.processing_result` | VARCHAR(12); NULL=Không | VARCHAR(20); NOT NULL | Khác kiểu/độ dài |
| `cod_collections.collected_at` | DATETIME2; NULL=Có | DATETIME2(3); NULL | Khác kiểu/độ dài |
| `cod_collections.confirmed_at` | DATETIME2; NULL=Có | DATETIME2(3); NULL | Khác kiểu/độ dài |
| `cod_collections.evidence_ref` | VARCHAR(255); NULL=Có | NVARCHAR(255); NULL | Khác kiểu/độ dài |
| `refunds.status` | VARCHAR(20); NULL=Không | VARCHAR(24); NOT NULL | Khác kiểu/độ dài |
| `refunds.reason` | NVARCHAR(300); NULL=Có | NVARCHAR(1000); NOT NULL | Khác kiểu/độ dài; Khác NULL/NOT NULL |
| `refunds.evidence_ref` | VARCHAR(255); NULL=Có | NVARCHAR(512); NULL | Khác kiểu/độ dài |
| `shipping_zones.zone_code` | VARCHAR(5); NULL=Không | VARCHAR(10); NOT NULL | Khác kiểu/độ dài |
| `provinces.zone_code` | VARCHAR(5); NULL=Không | VARCHAR(10); NOT NULL | Khác kiểu/độ dài |
| `shipping_rates.zone_code` | VARCHAR(5); NULL=Không | VARCHAR(10); NOT NULL | Khác kiểu/độ dài |
| `shipping_rates.surcharge` | DECIMAL(19,0); NULL=Không | DECIMAL(19,0); NULL | Khác NULL/NOT NULL |
| `shipping_rates.approval_status` | VARCHAR(10); NULL=Không | VARCHAR(20); NOT NULL | Khác kiểu/độ dài |
| `shipping_rates.effective_from` | DATETIME2; NULL=Không | DATETIME2(3); NOT NULL | Khác kiểu/độ dài |
| `shipping_rates.effective_to` | DATETIME2; NULL=Có | DATETIME2(3); NULL | Khác kiểu/độ dài |
| `shipping_rates.approved_at` | DATETIME2; NULL=Có | DATETIME2(3); NULL | Khác kiểu/độ dài |
| `shipping_rates.updated_by` | INT; NULL=Không | INT; NULL | Khác NULL/NOT NULL |
| `shipping_rates.updated_at` | DATETIME2; NULL=Không | DATETIME2(3); NOT NULL | Khác kiểu/độ dài |
| `shipments.status` | VARCHAR(20); NULL=Không | VARCHAR(30); NOT NULL | Khác kiểu/độ dài |
| `shipments.shipped_at` | DATETIME2; NULL=Có | DATETIME2(3); NULL | Khác kiểu/độ dài |
| `shipments.delivered_at` | DATETIME2; NULL=Có | DATETIME2(3); NULL | Khác kiểu/độ dài |
| `shipments.updated_by` | INT; NULL=Không | INT; NULL | Khác NULL/NOT NULL |
| `shipments.updated_at` | DATETIME2; NULL=Không | DATETIME2(3); NOT NULL | Khác kiểu/độ dài |
| `delivery_attempts.attempt_id` | INT IDENTITY; NULL=Không | Chưa có | SQL chưa có cột này |
| `delivery_attempts.attempted_at` | DATETIME2; NULL=Không | DATETIME2(3); NOT NULL | Khác kiểu/độ dài |
| `delivery_attempts.failure_reason` | VARCHAR(30); NULL=Không | NVARCHAR(255); NOT NULL | Khác kiểu/độ dài |
| `delivery_attempts.next_action` | VARCHAR(30); NULL=Không | NVARCHAR(255); NOT NULL | Khác kiểu/độ dài |
| `shipment_status_history.from_status` | VARCHAR(20); NULL=Không | VARCHAR(30); NULL | Khác kiểu/độ dài; Khác NULL/NOT NULL |
| `shipment_status_history.to_status` | VARCHAR(20); NULL=Không | VARCHAR(30); NOT NULL | Khác kiểu/độ dài |
| `shipment_status_history.reason` | NVARCHAR(300); NULL=Có | NVARCHAR(255); NULL | Khác kiểu/độ dài |
| `shipment_status_history.created_at` | DATETIME2; NULL=Không | DATETIME2(3); NOT NULL | Khác kiểu/độ dài |
| `reviews.comment` | NVARCHAR(1000); NULL=Có | NVARCHAR(MAX); NOT NULL | Khác kiểu/độ dài; Khác NULL/NOT NULL |
| `reviews.status` | VARCHAR(10); NULL=Không | VARCHAR(20); NOT NULL | Khác kiểu/độ dài |
| `shipping_zones.description` | Chưa liệt kê | NVARCHAR(255); NULL | Cột SQL chưa được liệt kê trong bảng Word |
| `shipping_zones.created_at` | Chưa liệt kê | DATETIME2(3); NOT NULL | Cột SQL chưa được liệt kê trong bảng Word |
| `shipping_rates.rate_id` | Chưa liệt kê | INT IDENTITY; NOT NULL | Cột SQL chưa được liệt kê trong bảng Word |
| `cod_collections.created_at` | Chưa liệt kê | DATETIME2(3); NOT NULL | Cột SQL chưa được liệt kê trong bảng Word |
| `delivery_attempts.delivery_attempt_id` | Chưa liệt kê | INT IDENTITY; NOT NULL | Cột SQL chưa được liệt kê trong bảng Word |
| `delivery_attempts.created_at` | Chưa liệt kê | DATETIME2(3); NOT NULL | Cột SQL chưa được liệt kê trong bảng Word |

## Danh sách trang

| Trang | Nhóm | Bảng chính | FK thuộc bảng con |
| --- | --- | --- | --- |
| A | Tài khoản và phiên | 5 | 4 |
| B | Sản phẩm và hiển thị | 9 | 9 |
| C | Thiết kế, tài nguyên và QR | 10 | 19 |
| D | Giỏ hàng | 2 | 8 |
| E | Đơn hàng và lịch sử | 6 | 22 |
| F | Voucher | 3 | 5 |
| G | Thanh toán, vận chuyển và đánh giá | 11 | 22 |

## Khóa chính và UNIQUE

| Bảng | PK | UNIQUE không lọc | UNIQUE có lọc |
| --- | --- | --- | --- |
| `shipping_zones` | `(zone_code)` |  |  |
| `provinces` | `(province_code)` | `(name)` |  |
| `users` | `(user_id)` | `(email)` |  |
| `login_attempts` | `(attempt_key)` |  |  |
| `auth_sessions` | `(session_token_hash)` |  |  |
| `password_reset_requests` | `(token_hash)` |  |  |
| `products` | `(product_id)` |  |  |
| `product_components` | `(product_id, component_no)` |  |  |
| `product_images` | `(image_id)` | `(product_id, role, sort_no)` |  |
| `product_options` | `(product_id, option_code)` |  |  |
| `product_option_values` | `(product_id, option_code, value_code)` |  |  |
| `files` | `(file_id)` |  |  |
| `templates` | `(template_id)` | `(template_code, template_version)` |  |
| `template_products` | `(template_id, product_id, component_no)` |  |  |
| `assets` | `(asset_id)` | `(code)` |  |
| `combo_groups` | `(combo_group_id)` |  |  |
| `designs` | `(design_id)` | `(design_id, user_id, product_id)` |  |
| `design_versions` | `(version_id)` | `(design_id, version_id)`; `(design_id, version_no)` |  |
| `design_version_assets` | `(version_id, asset_id)` |  |  |
| `memories` | `(memory_id)` | `(public_code)` |  |
| `memory_photos` | `(memory_id, sort_no)` | `(memory_id, file_id)` |  |
| `cart_items` | `(cart_item_id)` |  | UX_cart_single_identity: (user_id, product_id, design_id, version_id, customization_hash) WHERE combo_group_id IS NULL; UX_cart_combo_identity: (user_id, product_id, combo_group_id, customization_hash) WHERE combo_group_id IS NOT NULL |
| `cart_item_components` | `(cart_item_id, component_no)` |  |  |
| `vouchers` | `(voucher_id)` | `(code)` |  |
| `voucher_products` | `(voucher_id, product_id)` |  |  |
| `orders` | `(order_id)` | `(order_code)` |  |
| `order_items` | `(order_item_id)` |  |  |
| `order_item_components` | `(order_item_id, component_no)` |  |  |
| `voucher_redemptions` | `(order_id)` |  |  |
| `order_status_history` | `(history_id)` |  |  |
| `order_item_version_history` | `(history_id)` |  |  |
| `refunds` | `(refund_id)` |  |  |
| `reviews` | `(review_id)` | `(user_id, order_item_id)` |  |
| `email_outbox` | `(email_id)` | `(event_key)` |  |
| `product_views` | `(user_id, product_id)` |  |  |
| `product_relations` | `(product_id, related_product_id, relation_type)` |  |  |
| `product_promotions` | `(promotion_id)` |  |  |
| `banners` | `(banner_id)` |  |  |
| `addresses` | `(address_id)` |  | UX_addresses_one_default: (user_id) WHERE is_default=1 |
| `shipping_rates` | `(rate_id)` | `(zone_code, rate_version)` |  |
| `cod_collections` | `(cod_id)` | `(order_id)` |  |
| `payment_attempts` | `(attempt_id)` | `(txn_ref)`; `(order_id, attempt_no)` | UX_payment_attempts_one_success: (order_id) WHERE status = 'succeeded' |
| `payment_events` | `(event_id)` |  |  |
| `shipments` | `(shipment_id)` | `(order_id)` |  |
| `delivery_attempts` | `(delivery_attempt_id)` | `(shipment_id, attempt_no)` |  |
| `shipment_status_history` | `(history_id)` |  |  |

## Kiểm kê toàn bộ khóa ngoại

Bội số trong bảng là cha → con; thông tin cha bắt buộc/tùy chọn được thể hiện riêng để không nhầm NOT NULL với việc một dòng cha bắt buộc có con.

| Ràng buộc | Bảng con và cột FK | Bảng cha và cột đích | Cha cho một dòng con | Con cho một dòng cha |
| --- | --- | --- | --- | --- |
| `FK_provinces_zone` | `provinces(zone_code)` | `shipping_zones(zone_code)` | 1 | 0..N |
| `FK_base_auth_sessions_1` | `auth_sessions(user_id)` | `users(user_id)` | 1 | 0..N |
| `FK_base_password_reset_requests_2` | `password_reset_requests(user_id)` | `users(user_id)` | 1 | 0..N |
| `FK_base_product_components_3` | `product_components(product_id)` | `products(product_id)` | 1 | 0..N |
| `FK_base_product_images_4` | `product_images(product_id)` | `products(product_id)` | 1 | 0..N |
| `FK_base_product_options_5` | `product_options(product_id)` | `products(product_id)` | 1 | 0..N |
| `FK_base_product_option_values_6` | `product_option_values(product_id, option_code)` | `product_options(product_id, option_code)` | 1 | 0..N |
| `FK_base_files_7` | `files(user_id)` | `users(user_id)` | 1 | 0..N |
| `FK_base_templates_8` | `templates(preview_file_id)` | `files(file_id)` | 0..1 | 0..N |
| `FK_base_template_products_9` | `template_products(template_id)` | `templates(template_id)` | 1 | 0..N |
| `FK_base_template_products_10` | `template_products(product_id, component_no)` | `product_components(product_id, component_no)` | 1 | 0..N |
| `FK_base_assets_11` | `assets(file_id)` | `files(file_id)` | 1 | 0..N |
| `FK_base_combo_groups_12` | `combo_groups(user_id)` | `users(user_id)` | 1 | 0..N |
| `FK_base_designs_13` | `designs(user_id)` | `users(user_id)` | 1 | 0..N |
| `FK_base_designs_14` | `designs(product_id)` | `products(product_id)` | 1 | 0..N |
| `FK_base_designs_15` | `designs(combo_group_id)` | `combo_groups(combo_group_id)` | 0..1 | 0..N |
| `FK_base_design_versions_16` | `design_versions(design_id)` | `designs(design_id)` | 1 | 0..N |
| `FK_base_design_versions_17` | `design_versions(template_id)` | `templates(template_id)` | 1 | 0..N |
| `FK_base_design_versions_18` | `design_versions(preview_file_id)` | `files(file_id)` | 0..1 | 0..N |
| `FK_base_design_versions_19` | `design_versions(print_file_id)` | `files(file_id)` | 0..1 | 0..N |
| `FK_base_design_version_assets_20` | `design_version_assets(version_id)` | `design_versions(version_id)` | 1 | 0..N |
| `FK_base_design_version_assets_21` | `design_version_assets(asset_id)` | `assets(asset_id)` | 1 | 0..N |
| `FK_base_memories_22` | `memories(owner_user_id)` | `users(user_id)` | 1 | 0..N |
| `FK_base_memories_23` | `memories(design_id)` | `designs(design_id)` | 1 | 0..N |
| `FK_base_memory_photos_24` | `memory_photos(memory_id)` | `memories(memory_id)` | 1 | 0..N |
| `FK_base_memory_photos_25` | `memory_photos(file_id)` | `files(file_id)` | 1 | 0..N |
| `FK_base_cart_items_26` | `cart_items(user_id)` | `users(user_id)` | 1 | 0..N |
| `FK_base_cart_items_27` | `cart_items(product_id)` | `products(product_id)` | 1 | 0..N |
| `FK_base_cart_items_28` | `cart_items(combo_group_id)` | `combo_groups(combo_group_id)` | 0..1 | 0..N |
| `FK_base_cart_items_29` | `cart_items(memory_id)` | `memories(memory_id)` | 0..1 | 0..N |
| `FK_base_cart_items_30` | `cart_items(design_id, version_id)` | `design_versions(design_id, version_id)` | 0..1 | 0..N |
| `FK_base_cart_items_31` | `cart_items(preview_file_id)` | `files(file_id)` | 0..1 | 0..N |
| `FK_base_cart_item_components_32` | `cart_item_components(cart_item_id)` | `cart_items(cart_item_id)` | 1 | 0..N |
| `FK_base_cart_item_components_33` | `cart_item_components(design_id, version_id)` | `design_versions(design_id, version_id)` | 1 | 0..N |
| `FK_base_voucher_products_34` | `voucher_products(voucher_id)` | `vouchers(voucher_id)` | 1 | 0..N |
| `FK_base_voucher_products_35` | `voucher_products(product_id)` | `products(product_id)` | 1 | 0..N |
| `FK_base_orders_36` | `orders(user_id)` | `users(user_id)` | 1 | 0..N |
| `FK_base_orders_37` | `orders(voucher_id)` | `vouchers(voucher_id)` | 0..1 | 0..N |
| `FK_base_order_items_38` | `order_items(order_id)` | `orders(order_id)` | 1 | 0..N |
| `FK_base_order_items_39` | `order_items(product_id)` | `products(product_id)` | 1 | 0..N |
| `FK_base_order_items_40` | `order_items(combo_group_id)` | `combo_groups(combo_group_id)` | 0..1 | 0..N |
| `FK_base_order_items_41` | `order_items(memory_id)` | `memories(memory_id)` | 0..1 | 0..N |
| `FK_base_order_items_42` | `order_items(design_id, version_id)` | `design_versions(design_id, version_id)` | 0..1 | 0..N |
| `FK_base_order_items_43` | `order_items(reviewed_by)` | `users(user_id)` | 0..1 | 0..N |
| `FK_base_order_item_components_44` | `order_item_components(order_item_id)` | `order_items(order_item_id)` | 1 | 0..N |
| `FK_base_order_item_components_45` | `order_item_components(design_id, version_id)` | `design_versions(design_id, version_id)` | 1 | 0..N |
| `FK_base_order_item_components_46` | `order_item_components(reviewed_by)` | `users(user_id)` | 0..1 | 0..N |
| `FK_base_voucher_redemptions_47` | `voucher_redemptions(voucher_id)` | `vouchers(voucher_id)` | 1 | 0..N |
| `FK_base_voucher_redemptions_48` | `voucher_redemptions(order_id)` | `orders(order_id)` | 1 | 0..1 |
| `FK_base_voucher_redemptions_49` | `voucher_redemptions(user_id)` | `users(user_id)` | 1 | 0..N |
| `FK_base_order_status_history_50` | `order_status_history(order_id)` | `orders(order_id)` | 1 | 0..N |
| `FK_base_order_status_history_51` | `order_status_history(order_item_id)` | `order_items(order_item_id)` | 0..1 | 0..N |
| `FK_base_order_status_history_52` | `order_status_history(actor_user_id)` | `users(user_id)` | 0..1 | 0..N |
| `FK_base_order_item_version_history_53` | `order_item_version_history(order_item_id)` | `order_items(order_item_id)` | 1 | 0..N |
| `FK_base_order_item_version_history_54` | `order_item_version_history(old_version_id)` | `design_versions(version_id)` | 1 | 0..N |
| `FK_base_order_item_version_history_55` | `order_item_version_history(new_version_id)` | `design_versions(version_id)` | 1 | 0..N |
| `FK_base_order_item_version_history_56` | `order_item_version_history(actor_user_id)` | `users(user_id)` | 1 | 0..N |
| `FK_base_refunds_57` | `refunds(order_id)` | `orders(order_id)` | 1 | 0..N |
| `FK_base_refunds_58` | `refunds(attempt_id)` | `payment_attempts(attempt_id)` | 0..1 | 0..N |
| `FK_base_refunds_59` | `refunds(requested_by)` | `users(user_id)` | 1 | 0..N |
| `FK_base_refunds_60` | `refunds(confirmed_by)` | `users(user_id)` | 0..1 | 0..N |
| `FK_base_reviews_61` | `reviews(user_id)` | `users(user_id)` | 1 | 0..N |
| `FK_base_reviews_62` | `reviews(product_id)` | `products(product_id)` | 1 | 0..N |
| `FK_base_reviews_63` | `reviews(order_item_id)` | `order_items(order_item_id)` | 1 | 0..N |
| `FK_base_email_outbox_64` | `email_outbox(user_id)` | `users(user_id)` | 1 | 0..N |
| `FK_base_email_outbox_65` | `email_outbox(order_id)` | `orders(order_id)` | 0..1 | 0..N |
| `FK_base_product_views_66` | `product_views(user_id)` | `users(user_id)` | 1 | 0..N |
| `FK_base_product_views_67` | `product_views(product_id)` | `products(product_id)` | 1 | 0..N |
| `FK_base_product_relations_68` | `product_relations(product_id)` | `products(product_id)` | 1 | 0..N |
| `FK_base_product_relations_69` | `product_relations(related_product_id)` | `products(product_id)` | 1 | 0..N |
| `FK_base_product_promotions_70` | `product_promotions(product_id)` | `products(product_id)` | 1 | 0..N |
| `FK_base_addresses_71` | `addresses(user_id)` | `users(user_id)` | 1 | 0..N |
| `FK_base_addresses_72` | `addresses(province_code)` | `provinces(province_code)` | 1 | 0..N |
| `FK_base_orders_73` | `orders(province_code)` | `provinces(province_code)` | 1 | 0..N |
| `FK_base_orders_74` | `orders(shipping_zone)` | `shipping_zones(zone_code)` | 1 | 0..N |
| `FK_shipping_rates_zone` | `shipping_rates(zone_code)` | `shipping_zones(zone_code)` | 1 | 0..N |
| `FK_shipping_rates_approved_by` | `shipping_rates(approved_by)` | `users(user_id)` | 0..1 | 0..N |
| `FK_shipping_rates_updated_by` | `shipping_rates(updated_by)` | `users(user_id)` | 0..1 | 0..N |
| `FK_cod_collections_order` | `cod_collections(order_id)` | `orders(order_id)` | 1 | 0..1 |
| `FK_cod_collections_confirmed_by` | `cod_collections(confirmed_by)` | `users(user_id)` | 0..1 | 0..N |
| `FK_payment_attempts_order` | `payment_attempts(order_id)` | `orders(order_id)` | 1 | 0..N |
| `FK_payment_attempts_reconciled_by` | `payment_attempts(reconciled_by)` | `users(user_id)` | 0..1 | 0..N |
| `FK_payment_events_attempt` | `payment_events(attempt_id)` | `payment_attempts(attempt_id)` | 0..1 | 0..N |
| `FK_shipments_order` | `shipments(order_id)` | `orders(order_id)` | 1 | 0..1 |
| `FK_shipments_updated_by` | `shipments(updated_by)` | `users(user_id)` | 0..1 | 0..N |
| `FK_delivery_attempts_shipment` | `delivery_attempts(shipment_id)` | `shipments(shipment_id)` | 1 | 0..N |
| `FK_delivery_attempts_recorded_by` | `delivery_attempts(recorded_by)` | `users(user_id)` | 1 | 0..N |
| `FK_shipment_history_shipment` | `shipment_status_history(shipment_id)` | `shipments(shipment_id)` | 1 | 0..N |
| `FK_shipment_history_actor` | `shipment_status_history(actor_user_id)` | `users(user_id)` | 0..1 | 0..N |

## Kiểm tra đã thực hiện

- XML đọc lại được, 9 trang; 46 bảng chính không trùng, đủ 377 cột. Bảng tham chiếu không được đếm thành bảng mới.
- Tên/kiểu/NULL/IDENTITY đối chiếu độc lập với verify-schema.sql; PK/UNIQUE/FK và chỉ mục có lọc lấy từ DDL, không suy diễn từ tên cột.
- 89 đường nối tương ứng đúng 89 tên ràng buộc và bộ bảng/cột SQL; khóa ngoại ghép giữ nguyên thứ tự cột.
- Nội dung mxGraphModel của bản nháp Yến được giữ nguyên. Các hình trong ERD là đối tượng chỉnh sửa được, không phải ảnh chụp.
- Chưa chạy SQL Server/Azure hoặc kiểm thử nghiệp vụ. Đối chiếu tĩnh không thay kiểm tra migration thật; không khẳng định các khoảng trống ở trên đã sửa.
