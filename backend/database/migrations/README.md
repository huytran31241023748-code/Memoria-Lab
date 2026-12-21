# Cập nhật cơ sở dữ liệu

## Xóa tài khoản khách hàng · 20/12/2026

Áp dụng [auth-account-removal.sql](auth-account-removal.sql) **trước khi cập nhật backend** vì danh sách người dùng Admin cần cột `users.deleted_at`. Cần baseline, các migration hồ sơ, avatar, Wishlist và `auth-otp-social.sql`. Script tạo bảng mã xác nhận xóa và ràng buộc giữ hồ sơ đã xóa ở trạng thái khóa. Đã thử trên SQL Express riêng và xác nhận đã áp dụng trên `MemoriaLab_Dev`. Xem [kết quả xác minh](#xác-minh-gợi-ý-và-xác-thực-trên-azure-sql). [Quyền và thứ tự triển khai](../../../docs/api/account-otp-social.md).

Nếu phải quay lại bản ứng dụng cũ, giữ cột, bảng và ràng buộc để bảo vệ hồ sơ đã xóa. Việc gỡ bản cập nhật không khôi phục dữ liệu đã ẩn danh.

Để dựng database SQL Server mới trên máy cá nhân, theo [Setup Guide](../../../docs/SETUP_GUIDE.md). Bảng và ghi chép dưới đây mô tả từng đợt thay đổi, kết quả đã áp dụng và quy trình đối chiếu database hiện có.

## Xác minh gợi ý và xác thực trên Azure SQL

Database được kiểm tra là `MemoriaLab_Dev`. Huy chạy bằng Azure Query editor và cung cấp ảnh kết quả. Các mục dưới đây ghi đúng đầu ra đã đối chiếu.

| Migration | Kết quả đọc lại trên Azure | Phạm vi xác nhận |
| --- | --- | --- |
| [031-recommendation-events.sql](031-recommendation-events.sql) · [PR #100](https://github.com/huytran31241023748-code/Memoria-Lab/pull/100) | Bảy kiểm tra đều có `problem_rows = 0`. | Xác nhận bảng, cột, khóa ngoại, CHECK, chỉ mục, dữ liệu định danh và việc giữ nguyên `product_views`. |
| [auth-otp-social.sql](auth-otp-social.sql) · [PR #103](https://github.com/huytran31241023748-code/Memoria-Lab/pull/103) | `registration_codes` có 5 cột, `social_identities` có 4 cột. | Xác nhận hai bảng phục vụ OTP đăng ký và liên kết. Facebook đã rút khỏi phạm vi ứng dụng theo [Change Log](../../../CHANGELOG.md). |
| [auth-account-removal.sql](auth-account-removal.sql) · [PR #113](https://github.com/huytran31241023748-code/Memoria-Lab/pull/113) | `deleted_at_bytes = 8`, bảng `account_deletion_codes` tồn tại và `lock_constraint_ok = 1`. | Xác nhận cột, bảng OTP và ràng buộc đã bật, được SQL Server tin cậy. |

Kết quả này là kiểm tra cấu trúc. Kiểm thử thao tác và trạng thái giao diện được lưu riêng trong [hồ sơ kiểm thử](../../../docs/kiem-thu/) và [nhật ký triển khai](../../../docs/trien-khai/phien-ban.md).

## Trạng thái SQL dùng chung — cập nhật 14/12/2026 (giờ Việt Nam)

**Database: `MemoriaLab_Dev`.** Huy chạy bằng Azure Query editor/SSMS; trợ lý đối chiếu ảnh/kết quả Huy gửi, không trực tiếp chạy SQL trên Azure. Mục này cập nhật các ghi chú “chưa chạy Azure/chưa xác minh” ở phần bàn giao lịch sử bên dưới. Không dùng kết quả local của thành viên để thay bằng chứng Azure.

### Các phần đã chạy hoặc đã đối chiếu

| Bộ SQL / chức năng | Kết quả đã ghi nhận | Cách xử lý lần sau |
| --- | --- | --- |
| Baseline; Studio 007/008/012; 010/011/013; Wishlist và Review Images | Giữ kết quả xác nhận các lượt trước trong README; biểu phí đã đối chiếu. | Không chạy lại baseline, seed hoặc fixture local. |
| 014 → 021 → 022 → 015 → 016 → 017 → 018 → 019 → 020 | Đã áp dụng và đối chiếu; lượt cuối 17/17 CHECK/FK/index đạt. Chi tiết ở mục trạng thái Azure ngày 13/12 bên dưới. | Không chạy lại chỉ vì database thành viên còn thiếu. |
| Auth: hồ sơ, avatar, địa chỉ và giới tính | Có các cột hồ sơ; FK_users_avatar_file bật/trusted. Đã đối chiếu đầy đủ định nghĩa CK_addresses_street_location, CK_files_1, CK_files_avatar, CK_files_purpose và CK_users_profile_gender ở lượt trước khi chạy bộ Studio mới. | Đây là mốc trước 026/027: hai bộ mới mở rộng quy tắc file; không áp lại CHECK Auth cũ để ghi đè. |
| 009 — giỏ hàng | Đã đối chiếu định nghĩa CK_cart_items_3 và CK_cart_items_4; bật/trusted. Các cột design_id/version_id/combo_group_id cho phép NULL. | Giữ giỏ thiếu ảnh; đủ điều kiện thanh toán vẫn do backend kiểm tra. |
| Phản hồi đánh giá Admin | COL_LENGTH của reviews.admin_reply = 2000 byte. | Đã có cột; không kết luận toàn bộ kiểu/nullability chỉ từ độ dài. |
| 023-product-categories.sql và 023-product-categories-verify.sql | Verify đã trả 4 danh mục active: cards 2, combo 1, frames 2, photostrip 3; tổng 8 sản phẩm. FK sản phẩm–danh mục bật/trusted. | Đã có và đã kiểm tra; không cần chạy lại. |
| 024-product-promotions.sql và 024-product-promotions-verify.sql | Đã chạy khi còn ở PR78, sau đó PR đã merge. Đã xác nhận cấu trúc khuyến mãi và FK; tại thời điểm verify: campaign_count = 0, product_links = 0, legacy_rows_not_imported = 0; 8 sản phẩm có sale_price/campaign_id NULL. | Đây là snapshot lúc kiểm tra, không khẳng định số chương trình hiện tại vẫn bằng 0. Không chạy lại chỉ vì PR vừa merge. |
| 025-administrative-wards.sql → 025-administrative-wards-seed.sql → 025-administrative-wards-verify.sql | Huy đã thực hiện chuỗi hướng dẫn và gửi bảng verify cuối gồm 34 tỉnh; các dòng hiển thị (13–34) có expected = actual. | Đã có cấu trúc/dữ liệu; không chạy lại. Chưa lưu ảnh bảng đầu 15 check_name/problem_rows nên không ghi “15/15 đạt” hoặc đã chứng minh đủ 3321 đơn vị chỉ từ ảnh này. Khi cần chốt nghiệm thu, chỉ chạy lại file verify chỉ đọc. |
| 026-admin-studio-assets.sql → 027-admin-studio-asset-media.sql → 028-studio-approved-template-versions.sql | Huy xác nhận qua từng bước; truy vấn cuối trả 8 phiên bản: 7 mẫu hiện hành active/confirmed, TPL-SB-01 v1 active/pending và v2 active/confirmed đúng dự kiến. | Không chạy lại bộ 026–028. Kết quả này xác nhận trạng thái mẫu; không thay kiểm thử toàn bộ ràng buộc, upload và R2. |
| [029-order-print-copy-pricing.sql](029-order-print-copy-pricing.sql) → [029-order-print-copy-pricing-verify.sql](029-order-print-copy-pricing-verify.sql) — PR #89 | Đã áp dụng và Huy gửi kết quả verify trên MemoriaLab_Dev: order_item_count = 17, items_with_copy_price = 0, inconsistent_amounts = 0. File verify đồng thời chặn thiếu cột, CHECK cũ còn tồn tại hoặc CHECK mới chưa bật/trusted. | Đã chạy, không cần áp lại 029. Đây là snapshot 17 dòng tại thời điểm kiểm tra; 0 dòng có giá bản in thêm không phải lỗi và chưa chứng minh đã thử tạo đơn mới theo cách tính giá này. |
| studio-background-links-backfill.sql | Đã chạy chế độ mặc định @apply = 0; trả bảng version_id/asset_id/decision rỗng (0 dòng). | Không có ứng viên theo tiêu chí script tại thời điểm rà; không cần đổi @apply = 1. Không coi đây là kiểm chứng toàn bộ lịch sử ảnh nền. |

Bảy phiên bản mẫu confirmed đã thấy: **TPL-CD-01 v1, TPL-FR-01 v1, TPL-PC-01 v1, TPL-PS-01 v1, TPL-PS-02 v1, TPL-QR-01 v1, TPL-SB-01 v2**. Giữ nguyên TPL-SB-01 v1 pending; không xóa hoặc chuyển thiết kế cũ sang mẫu khác.

### Tài nguyên Studio và sơ đồ — đối chiếu bổ sung 14/12/2026

- Ảnh truy vấn template Huy gửi sau 026–028 có 8 phiên bản; toàn bộ `preview_path` và `preview_file_id` đều NULL. Đây là mốc trước khi nạp preview, không ghi nhận đã có ảnh xem trước.
- [seed-studio-catalog-assets.sql](../seed-studio-catalog-assets.sql) của Cường đã được đưa lên main qua PR #92. Bản bổ sung preview nằm ở [PR #94](https://github.com/huytran31241023748-code/Memoria-Lab/pull/94), tại thời điểm cập nhật chưa merge. Chưa có kết quả Azure do Huy gửi xác nhận đã chạy seed 29 asset hoặc bản bổ sung preview; không đánh dấu hai phần này đã hoàn tất. Kết quả SQL Server local của thành viên chỉ là bằng chứng môi trường local.
- Bản bổ sung dự kiến chỉ điền preview còn thiếu của 7 phiên bản bootstrap đủ điều kiện; giữ TPL-SB-01 v1 pending, preview Admin đã chỉnh và thiết kế cũ. Số 29 asset/7 preview là kỳ vọng khi dữ liệu đủ điều kiện, không phải số đã nạp trên Azure.
- Huy đã kết nối SSMS bằng tài khoản quản trị và mở được sơ đồ các bảng trong MemoriaLab_Dev. Ảnh còn dấu `Diagram_0*`: chưa xác nhận đã lưu sơ đồ hoặc xuất file bàn giao. Đây là thao tác xem cấu trúc, không phải migration nghiệp vụ mới. Không ghi mật khẩu hoặc cấp tài khoản quản trị chung để chia sẻ sơ đồ.
- Khi bàn giao cấu trúc cho thành viên: xuất `Schema only` kèm khóa ngoại bằng Generate Scripts, bỏ bảng hỗ trợ `sysdiagrams` nếu có; thành viên dựng trên DB riêng. File cấu trúc không mang theo bố cục sơ đồ. Trong lượt này mới hướng dẫn, chưa nhận file xuất hoặc xác nhận đã bàn giao.

### Phần còn cần kiểm chứng

- Bộ 025 đã nạp dữ liệu; code chọn phường/xã checkout đã được tích hợp qua PR #91. Việc merge code không yêu cầu áp lại 025 và chưa thay kết quả kiểm thử thao tác checkout/địa chỉ trên bản triển khai thực tế.
- Chưa có bằng chứng trong lượt này về toàn luồng lưu/mở thiết kế, PNG có QR SP7, hai file SP8, quyền file R2, giao dịch VNPay/IPN và gửi/retry email Brevo thật. Chỉ ghi đạt khi có kết quả kiểm thử tương ứng.
- Không chạy các script `*.local.sql`, `*.draft.sql`, seed/fixture local hoặc baseline lên Azure để xử lý lỗi giao diện.
- Khi main có migration mới: đối chiếu thay đổi và phụ thuộc với bảng này; chỉ áp dụng phần chưa có. Không suy ra đã chạy/chưa chạy từ số thứ tự file hoặc việc PR được merge.
- Chưa có SHA chính xác của file tại thời điểm Huy sao chép chạy SQL; không gán SHA main hiện tại thành bằng chứng phiên bản đã chạy.


## 031 · Đề xuất sản phẩm cá nhân hóa — Vũ Huy, 18/12/2026

- [031-recommendation-events.sql](031-recommendation-events.sql) tạo `dbo.recommendation_events` (`user_id`/`visitor_hash` SHA-256, `event_type` view/search/cart_add/wishlist_add, `product_id`, `search_term`, `created_at`) cùng FK, 3 CHECK, 3 index. Chạy sau baseline và 014, có transaction, `XACT_ABORT`, chạy lại được; bảng sẵn có nhưng khác cấu trúc thì THROW. Không seed, không sửa bảng cũ (kể cả `product_views`). Lịch sử mua đọc trực tiếp `orders` đã thanh toán, chưa hủy.
- [031-recommendation-events-verify.sql](031-recommendation-events-verify.sql) chỉ đọc, trả 7 dòng `problem_rows = 0`.
- [031-recommendation-events-rollback.sql](031-recommendation-events-rollback.sql) chỉ xóa bảng mới; từ chối khi còn dữ liệu nếu chưa đặt `@confirm_delete_events = 1`.
- [031-recommendation-events-fixture.local.sql](031-recommendation-events-fixture.local.sql) là dữ liệu thử, chỉ chạy được trên `MemoriaLab_Reco_Local`, chặn Azure.
- Đã chạy local 18/12/2026 (SQL Server 2022 Express `SQLEXPRESS`, DB `MemoriaLab_Reco_Local` dựng đủ nhóm 1–5 + 030): 031 ×2, verify 7/7, rollback rồi chạy lại, fixture ×2 đều OK.
- **Đã xác minh trên `MemoriaLab_Dev` (Azure).** Cả bảy kiểm tra cấu trúc đều có `problem_rows = 0`. Fixture gợi ý chỉ dùng trên SQL Server local. Chi tiết: [docs/recommendation/database-design.md](../../../docs/recommendation/database-design.md).

## Sửa tên template — Assets local, 12/12/2026

[admin-assets-template-names.local.sql](admin-assets-template-names.local.sql) chỉ sửa `name` và `updated_at` của năm mã/phiên bản: CD/FR/PS-02/QR v1, SB v2. Script kiểm tra instance `PhuCuong\SQLEXPRESS02`, DB `MemoriaLab_CuongGD3_AdminAssets`, EngineEdition 4; dùng transaction và so sánh nhị phân với tên cũ đã đọc từ SQL. Thiếu bản ghi, trùng bản ghi hoặc tên khác dự kiến thì rollback. Tên đã đúng được bỏ qua; không đổi cấu hình, mapping, phiên bản, đường dẫn hay snapshot lịch sử. Không sửa/chạy lại 007 hoặc 012; không dùng trên Azure/DB chung.

Chạy từ repo root với cấu hình Assets local đang được Git bỏ qua: `node --env-file=backend/.env.auth-local backend/scripts/repair-admin-assets-names-local.js`. Runner đọc byte file bằng UTF-8 nghiêm ngặt rồi gửi SQL Unicode qua `mssql`; không dùng `Get-Content` mặc định hoặc pipeline ANSI. File nguồn phải giữ UTF-8. Hai tên không dấu có sẵn trong 007; ba tên mojibake đã tồn tại trong SQL và API trước lần sửa này, phù hợp với lỗi giải mã UTF-8 trước khi lưu (chưa xác định được lệnh nhập cũ). Cột `templates.name` là NVARCHAR và API bind NVarChar, frontend không chuyển mã. Manifest bổ sung tên chuẩn cho năm mẫu; seed mới bind tên đó bằng NVarChar, không sửa bản ghi đã có.

Lượt áp dụng local trả `repaired=5`, chạy lại `repaired=0`; một lần kết nối trước đó bị ETIMEOUT. Đối chiếu toàn bộ template/mapping/asset trước–sau xác nhận chỉ năm tên/thời điểm cập nhật đổi. Kiểm tra SQL/API/tìm kiếm thật: `node --env-file=backend/.env.auth-local --test backend/tests/admin-assets-names.integration.js`. Ca này chỉ đọc DB riêng và API 3114. Kiểm tra giao diện mới vẫn chờ người dùng.

## Nháp Admin Studio Assets — chỉ DB thử riêng

`admin-assets-metadata.draft.sql` thêm metadata/license/thời gian cập nhật cho `assets` và `templates`, cho phép asset tĩnh trong repo không có `file_id`, thêm `asset_products`, và bổ sung `studio_asset` vào cả hai CHECK purpose của `files` sau 006/avatar. `admin-assets-media-ready.draft.sql` giữ yêu cầu kích thước với ảnh `ready`, cho phép font Studio `ready` không có width/height và giới hạn MIME/10 MB ở DB. Cả hai script chặn sai instance, sai DB và Azure; Huy chốt thứ tự/tên chính thức trước khi áp dụng DB chung. Không sửa baseline đã triển khai.

Thứ tự đã chạy trên DB thử `MemoriaLab_CuongGD3_AdminAssets` ngày 12/12/2026: baseline và seed sản phẩm đã có từ lượt trước → 006 qua `admin-assets-local-006.sql` → 007/008/012 qua `admin-assets-local-studio.sql` → `admin-assets-metadata.draft.sql` → `admin-assets-media-ready.draft.sql` → `node backend/scripts/seed-admin-assets-local.js` hai lần → `admin-assets-verify.sql` chỉ đọc. Wrapper SQLCMD kiểm tra đúng local instance/DB, chặn Azure. Hai migration Assets chạy lặp exit 0; seed lượt 1 thêm 29 asset, lượt 2 thêm 0; 8 template và 10 mapping gồm SP6 v1/v2, 7 template/9 mapping hiện hành. Không có bản ghi trùng theo mã/phiên bản/mapping. `admin-assets-media-verify.sql` thử hai metadata hợp lệ và một ảnh thiếu kích thước bị từ chối, sau rollback còn 0 dòng thử; IDENTITY có thể tăng dù rollback. `verify-schema.sql` gốc báo lệch `assets.file_id` vì Assets cố ý cho NULL; bản kiểm tra tạm chỉ đổi kỳ vọng nullable cột đó đạt 46 bảng, file gốc không sửa. Seed chỉ thêm dữ liệu thiếu, giữ metadata Admin đã sửa và dùng transaction. Chưa thử trên Azure hoặc R2.

Từ điều chỉnh 07/12, Huy quản lý cấu trúc CSDL, quan hệ và thứ tự script. Yến bàn giao schema/ERD/script đã làm; giữ nguyên đóng góp và kết quả GĐ1. Sau bản schema đầu, mỗi thay đổi dùng tệp riêng theo module có thứ tự `001-<noi-dung>.sql`; Huy thống nhất số thứ tự trước khi gộp để không trùng.
Ghi điều kiện chạy, thay đổi bảng/cột, ảnh hưởng dữ liệu/API, cách xác minh và hướng khôi phục.
Không sửa riêng DB trên từng máy rồi chỉ gửi mã nguồn. Không có migration nghiệp vụ trong PR dựng khung.

## Admin Dashboard — truy vấn chỉ đọc

Dashboard dùng cột hiện có trong baseline (`users`, `orders`, `order_items`, `order_item_components`, `payment_attempts`, `shipments`, `products`, `product_images`, `design_versions`, `files`); không thêm schema, seed production hoặc migration. Truy vấn tham số hóa tại [admin-dashboard.sql](../queries/admin-dashboard.sql) chỉ đọc dữ liệu nghiệp vụ; status aggregation độc lập trước khi ghép. Tên/ảnh bán chạy lấy từ catalog. Các action kiểm tra khả năng tồn tại của bảng/cột; riêng `contact_messages` chưa được áp dụng thì trả `available = 0`, `item_count = NULL`, không giả số 0. Công thức và contract API nằm trong [docs/api/README.md](../../../docs/api/README.md).

Để kiểm tra độc lập trên SQL Server local, chuẩn bị database thử riêng tên `MemoriaLab_CuongGD3_AdminDashboard`, sau đó chạy theo thứ tự: `create-tables.sql` → `verify-schema.sql` → `seed.sql` → `admin-dashboard-fixture-local.sql` → `verify-admin-dashboard-local.sql`. Verify trả bảy resultsets: summary, daily series, best sellers, waiting summary, waiting products, order statuses và action items. Fixture chỉ thêm dữ liệu có mã `DASH-GD3-*`, `dashboard.cuong.*@example.test` và tài nguyên `TPL-DASHBOARD-LOCAL-*`; fixture và verify so sánh đúng tên DB và chặn Azure, fixture kiểm tra dấu baseline và các sản phẩm phụ thuộc trước transaction. Chạy lại là idempotent. Không chạy fixture trên Azure hoặc DB đang có dữ liệu thật.

Khi kiểm thử qua API với phiên Admin thật, sau baseline chạy [migration trường hồ sơ Auth](auth-profile-fields.draft.sql) trên DB thử local trước khi đăng nhập. Kiểm tra `dbo.users.birth_date DATE NULL` và `dbo.users.gender VARCHAR(16) NULL`. Middleware phiên đọc cả hai cột khi nhận cookie hợp lệ. Thiếu cột khiến SQL Server báo lỗi 207 và `GET /api/auth/me` trả `503 AUTH_STORAGE_UNAVAILABLE` dù `GET /api/ready` báo kết nối thành công. Migration chỉ bổ sung cột và ràng buộc hồ sơ, có thể giữ chúng khi lùi phiên bản backend. Lượt kiểm thử ngày 12/12/2026 đã áp dụng script trên `MemoriaLab_CuongGD3_AdminDashboard`.

## 014 · Admin Sản phẩm

- Chạy [014-admin-product-catalog.sql](014-admin-product-catalog.sql) trên database của ứng dụng trước khi triển khai API mới. Script thêm mốc cập nhật, mã chống gửi trùng, mốc xóa khỏi danh mục và ràng buộc để sản phẩm đã xóa không còn mở bán. Chạy lại được và không nạp sản phẩm, đơn, ảnh hoặc tài khoản mẫu.
- Chạy [014-admin-product-catalog-verify.sql](014-admin-product-catalog-verify.sql) để xác nhận cột, ràng buộc và chỉ mục. Kịch bản chỉ đọc. Số đếm phụ thuộc dữ liệu đang có. Khi lùi phiên bản ứng dụng, giữ cột và chỉ mục để bảo toàn lịch sử vận hành.
- [Bàn giao Admin Sản phẩm và API cho Dashboard](../../../docs/api/admin-products-handoff.md). Đã thử trên SQL Server local. Azure SQL do Huy áp dụng theo quy trình triển khai của nhóm.

## 013 · Hộp thư Liên hệ

- Chạy [013-contact-messages.sql](013-contact-messages.sql) trên database của ứng dụng trước khi triển khai API Liên hệ. Migration độc lập với seed và các bảng đơn hàng. Script tạo `dbo.contact_messages` cùng các ràng buộc và chỉ mục, không seed nội dung, chạy lại được và rollback nếu lỗi.
- API dùng cấu hình SQL Server và `APP_BASE_URL` hiện có. Tài khoản ứng dụng cần quyền đọc, thêm và cập nhật bảng này để nhận form và xử lý yêu cầu trong Admin. Migration không tạo tài khoản hay cấp quyền.
- Sau khi chạy, gửi một yêu cầu thử từ `contact.html`, đối chiếu mã trả về với `contact_id` trong `dbo.contact_messages`, rồi thử chuyển trạng thái trong **Admin → Liên hệ**. Khi cần lùi phiên bản ứng dụng, giữ bảng để bảo toàn các yêu cầu đã gửi.
- Đã chạy trên SQL Server local riêng, gồm gửi form và đọc lại dữ liệu. Chưa áp dụng trên Azure SQL.

## 011 · Chỉ mục màn Admin Thanh toán/Vận chuyển — Vũ Huy

Ba tệp, chạy theo thứ tự sau baseline `create-tables.sql` → `verify-schema.sql` → `seed.sql` (baseline đã gồm 001–004; không chạy 005 COD):

1. [011-payment-shipping-admin.sql](011-payment-shipping-admin.sql) — **cấu trúc**: thêm 3 chỉ mục `IX_orders_payment_admin`, `IX_shipments_status_updated`, `IX_shipments_tracking_code` (lọc). Không đổi bảng/cột/dữ liệu, không DROP/TRUNCATE. `IF NOT EXISTS`, trong transaction; in số chỉ mục tạo mới/đã có.
2. [011-payment-shipping-admin-seed-local.sql](011-payment-shipping-admin-seed-local.sql) — **seed chỉ dùng local**: thêm lô vận chuyển `not_ready` (kèm lịch sử) cho đơn chưa hủy tạo trước khi có bước tạo lô. Không tạo đơn, tài khoản, lần thanh toán, mã vận đơn; không ghi `approved_by`. Chạy lại không tạo trùng. Có chốt chặn: từ chối Azure SQL (EngineEdition 5/8), database `MemoriaLab_Dev` và database có tên không chứa `Local`, `Test` hoặc `GD3`.
3. [011-payment-shipping-admin-verify.sql](011-payment-shipping-admin-verify.sql) — **kiểm tra** chỉ SELECT: biểu phí 20.000/30.000/40.000 và ngưỡng 300.000, Lâm Đồng thuộc Z3, mỗi đơn tối đa một lần thử thành công, đơn `paid` có lần thử khớp tổng tiền, tiền tệ/`txn_ref`, lô vận chuyển mâu thuẫn, giao thất bại thiếu lý do, lô từ `ready_to_ship` của đơn VNPay chưa `paid` (11c), snapshot phí trong đơn khớp biểu phí và ngưỡng sau voucher (14). Mong đợi 0 ở cột `problem_rows`.

**Đã chạy SQL Server local (11/12/2026, Vũ Huy)** — SQL Server 2019 Express 15.0.2220.5, instance mặc định, xác thực Windows, `sqlcmd -b`; hai database thử riêng `MemoriaLab_VuHuyGD3_Empty` (baseline + seed rồi 011) và `MemoriaLab_VuHuyGD3_Data` (baseline + seed + 5 đơn VNPay thử rồi mới 011). Cả hai: mọi script exit 0, verify toàn 0 lỗi, chạy lại 011/seed-local tạo 0 chỉ mục/0 lô; 29/29 ca ràng buộc (rollback) đạt. Chưa chạy trên Azure (chỉ Huy áp dụng). Kiểm thử ở tầng CSDL, chưa phải backend Node kết nối SQL thật. Kết quả trên thuộc phiên bản script trước review cuối. **Bản sau review** (seed-local có chốt chặn môi trường; verify tách nhóm lỗi/tham khảo và thêm mục 11d "lô từ `ready_to_ship` trở đi nhưng đơn VNPay chưa vào sản xuất") **đã chạy lại 11/12/2026 19:15–19:18** trên đúng hai database thử, có guard kiểm tra máy, instance mặc định, `DB_NAME()` và dấu baseline: 011 và seed-local chạy 2 lần tạo 0 chỉ mục, 0 lô; verify mọi mục lỗi = 0; cài 11 lỗi rồi rollback, verify phát hiện 11/11; 29/29 ca ràng buộc đạt; không tạo `approved_by`. Vẫn là kiểm thử tầng CSDL, không phải backend Node trên SQL thật.

API dùng chỉ mục: `GET /api/payments/admin`, `GET /api/shipping/admin` ([bàn giao GĐ3](../../../docs/api/payments-shipping-gd3-handoff.md)). Khôi phục: có thể giữ chỉ mục khi lùi backend.

## 010 · Tiêu đề trang kỷ niệm SP7

Chạy [010-memories-title.sql](010-memories-title.sql) sau baseline có `dbo.memories` và `dbo.order_items.memory_id`. Script thêm `title NVARCHAR(120) NOT NULL DEFAULT N''`, giữ dữ liệu đã lưu và thêm chỉ mục tra dòng đơn theo `memory_id`. Script chạy lại được và rollback khi gặp lỗi. Kiểm tra cột bằng `sys.columns` và thử đọc/lưu tiêu đề qua [API QR](../../../docs/api/memory-order-handoff.md). Khi cần lùi phiên bản backend, có thể giữ cột và chỉ mục để bảo toàn tiêu đề đã lưu.

## Baseline dùng chung ngày 09/12/2026 — Huy

**Trạng thái lúc lập baseline:** đã xây bộ SQL thực thi và kiểm tra ngoại tuyến; khi đó chưa chạy DDL/seed trên SQL Server hoặc Azure. Kết quả áp dụng sau đó được ghi riêng trong mục trạng thái database chung bên dưới. Không coi file có nội dung hoặc kiểm thử JavaScript đạt là nghiệm thu CSDL thật.

### Chạy trên database thử mới

1. Chủ module dùng SQL Server của mình, mở SSMS bằng tài khoản có quyền tạo cấu trúc và chọn một database thử mới. Không chọn master. Không dùng bước thử này để thay đổi database Azure; trạng thái áp dụng Azure được ghi riêng bên dưới.
2. Mở và Execute [create-tables.sql](../create-tables.sql). File tạo đủ 46 bảng, liên kết và chỉ mục; không tạo database hoặc tài khoản đăng nhập, không xóa dữ liệu. Toàn lượt nằm trong transaction; lỗi thì rollback.
3. Chạy [verify-schema.sql](../verify-schema.sql). Mong đợi 46 dòng bảng đã đối chiếu và không có THROW; kiểm tra 377 cột về kiểu/độ dài/precision/scale/NULL/IDENTITY, cùng FK/CHECK được bật và trusted. Kiểm tra này không thay thử nghiệp vụ hoặc quyền ứng dụng.
4. Chạy [seed.sql](../seed.sql) để nạp danh mục/dữ liệu demo, rồi đọc kết quả: 8 sản phẩm, 2 voucher, 34 tỉnh (Z1=1/Z2=7/Z3=26), 3 biểu phí DRAFT. Chạy lại bỏ qua dữ liệu giống nhau; khác dữ liệu thì dừng/rollback, không UPDATE hoặc xóa dữ liệu cũ.
5. Tự cấu hình backend/.env tới DB này và chạy npm.cmd run db:check rồi npm.cmd start tại gốc repo. Kiểm thử module và ghi môi trường, commit, ca thử thực tế. File .env chỉ cấu hình kết nối, không tạo hoặc chuyển bảng/dữ liệu.

Baseline đánh dấu phiên bản bằng extended property MemoriaLabBaseline=2026-12-09-v1. Nếu DB đã có bảng nghiệp vụ nhưng chưa có dấu này, script dừng trước khi tạo bảng; không xóa bảng của người khác để chạy tiếp. Giữ DB đã có, dùng DB thử mới hoặc soạn migration đối chiếu riêng. Khi cần sửa baseline đã triển khai, dùng migration mới; không đổi file cũ rồi chạy đè.

### Nguồn và thứ tự đã thống nhất

| Phần | Nguồn kế thừa | Cách dùng với baseline |
| --- | --- | --- |
| Tài khoản, phiên, token, địa chỉ, outbox | Hợp đồng và SQL của Quang trong PR #23, mốc b32b08e | Code Auth đã có trên main; giữ kiểu/độ dài/collation của các cột mà code sử dụng. Azure chưa có fixture Auth để nghiệm thu luồng thật; không chạy các bản auth draft để tự ALTER schema. |
| Shipping, payments, COD | [001-shipping-payments-schema.sql](001-shipping-payments-schema.sql) của Vũ Huy | Baseline tạo bảng cha, sau đó thực thi nội dung 001 được nhúng nguyên văn. Không đổi file 001. Không cần chạy 001 thêm lần nữa. |
| Sản phẩm/lựa chọn/ảnh | js/products.js trên main 41098c9 và QUY ƯỚC CHUNG | ID 1–8, giá cơ bản, 24 đường dẫn ảnh; SP1 không QR, chỉ SP7 có QR; SP8 hai thành phần. |
| Voucher, template, tài nguyên | Đặc tả của Cường và QUY ƯỚC CHUNG | Tạo bảng có đủ quan hệ để Cường viết và tự kiểm thử chức năng; không viết thay service voucher/Admin. |
| Vùng/tỉnh/phí mẫu | seed.sql | Seed đã có dữ liệu tương ứng phạm vi 002/003/004. Không chạy chồng các seed cũ: 003 còn mã NULL, 004 còn thời điểm NULL; file cũ giữ làm dấu vết bàn giao. 005 chỉ dùng sau khi có đơn và tài khoản thử hợp lệ. |

Các bảng được tạo trước, khóa ngoại nối sau khi đủ bảng cha; vì vậy không còn vòng chờ orders → shipping → addresses. Khóa cặp design_id/version_id kiểm tra phiên bản thuộc thiết kế. Không CASCADE DELETE dữ liệu nghiệp vụ.

**Nguồn mã tỉnh:** [Phụ lục I Quyết định 19/2025/QĐ-TTg](https://xaydungchinhsach.chinhphu.vn/bang-danh-muc-va-ma-so-cua-34-tinh-thanh-moi-cac-don-vi-hanh-chinh-cap-xa-moi-11925070418263625.htm). Mã giữ dạng chuỗi hai chữ số; tên hiển thị rút gọn theo bộ vận chuyển nhóm. Phân vùng là quy tắc giao hàng đã chốt của nhóm, không phải phân vùng hành chính: Lâm Đồng ở Z3.

### Cường sử dụng ngay phần nào

- Voucher: dùng vouchers, voucher_products, voucher_redemptions; bảng cha users/products/orders đã có. Seed không tạo đơn, mật khẩu hoặc lượt dùng giả. Có thể thử đọc/tính giảm từ danh mục trước; thử giữ/trừ/hoàn lượt với tài khoản/đơn thử hợp lệ khi đã chuẩn bị đủ.
- Hai mã **đã chốt**, không còn chờ Huy chọn mức giảm: MEMORIA10 = 10%, trần 50.000đ, tiền hàng tối thiểu 200.000đ; MEMORIA20K = 20.000đ, tiền hàng tối thiểu 250.000đ. Mỗi mã 100 lượt tổng, 1 lượt/tài khoản; phạm vi all gồm SP8. Bộ seed demo có hiệu lực [01/12/2026, 01/01/2027) UTC; hết kỳ dùng bộ dữ liệu thử mới, không tự ghi lại mã cũ.
- Templates/assets: dùng files, templates, template_products, assets, design_versions, design_version_assets. Không nạp template, đường dẫn preview hoặc file_id giả để báo có tài nguyên thật; chủ phần việc tự chuẩn bị file/mẫu hợp lệ.
- Quang cung cấp cách seed hai khách/một Admin và code auth tại PR #23. Khi chưa merge, lấy cùng phiên bản code/script trong PR nếu cần dùng wrapper seed; không chỉ sao chép một file SQL thiếu bộ băm. Baseline không tạo mật khẩu mặc định và không cấp role Admin.
- Cách voucher nhận transaction/commit/rollback vẫn do Quyên bàn giao. Schema tạo xong không làm checkout.service.js hết notImplemented; Cường không phải chờ checkout để viết và thử riêng hàm kiểm tra điều kiện/tính giảm, nhưng luồng tạo đơn thật còn cần code của Quyên.

### Đối chiếu bảng dữ liệu nhóm cung cấp

Baseline có đủ các trường trong bảng đối chiếu, gồm orders.updated_at. Backend phải gán updated_at=SYSUTCDATETIME() khi sửa đơn; DEFAULT chỉ ghi thời điểm tạo, không tự chạy lại khi UPDATE.

Các trường bổ sung kế thừa migration vận chuyển là shipping_zones.description/created_at, shipping_rates.rate_id, delivery_attempts.delivery_attempt_id/created_at và cod_collections.created_at. Đây là khóa/lịch sử kỹ thuật phục vụ code hiện có; bổ sung vào bảng mô tả thay vì xóa khỏi schema.

Bảng tổng quát cần ghi ngoại lệ DECIMAL(19,2) cho vouchers.value và orders.voucher_value_snapshot; các cột tiền VND khác vẫn DECIMAL(19,0). cod_collections.collection_status có thêm mismatch để ghi nhận thu sai tiền theo code vận chuyển hiện có. Biểu phí seed đúng số tiền đã thống nhất nhưng còn draft; chỉ dùng vào checkout sau lượt phê duyệt thật của Admin.

Các mốc phiên 30 phút, QR 7/180 ngày, 128 bit ngẫu nhiên, chuẩn PNG 300 ppi/lề 3 mm, quyền xem file, trả lượt voucher và điều kiện sản xuất phải được kiểm thử tại service tương ứng. Việc có bảng/cột không xác nhận các chức năng này đã triển khai.

### Những quy tắc phải giữ trong service

SQL tạo cấu trúc và ràng buộc cơ bản, không thay toàn bộ nghiệp vụ. Chủ module kiểm tra quyền sở hữu, SP8 đủ hai thành phần, đúng template/sản phẩm, khóa bản thiết kế đã đặt, chuyển trạng thái hợp lệ, giới hạn lượt voucher và tính lại tiền trong transaction của Quyên. Không dùng trạng thái trong DB để bỏ kiểm tra quyền ở API.

Tiền VND dùng DECIMAL(19,0). Riêng vouchers.value/voucher_value_snapshot dùng DECIMAL(19,2) vì cùng cột chứa phần trăm; CHECK bắt fixed là số nguyên. JSON dùng NVARCHAR(MAX) và ISJSON. Quantity là số nguyên dương, không áp trần 10 cũ. File source tối đa 10.000.000 byte (10 MB), print 20.971.520 byte (20 MiB); kiểm tra MIME/nội dung/ppi thực tế do module upload/export. Hạn/entropy public_code do backend thực thi, CHECK độ dài không chứng minh ngẫu nhiên.

### Khi áp dụng Azure và bàn giao

Huy kiểm tra DB đích rồi chạy cùng thứ tự create-tables → verify-schema → seed bằng tài khoản quản trị. Ghi commit, kết quả thật và phần còn thiếu ở hướng dẫn này và docs/trien-khai/phien-ban.md; không điền trước ngày áp dụng. Chủ module sau đó tự đổi cấu hình sang Azure và kiểm thử tích hợp riêng. Đổi .env local không thay biến môi trường Vercel, merge code không tự chạy SQL.

Biểu phí seed là demo-v1, hiệu lực demo từ 01/12/2026, trạng thái draft, chưa có approved_by/approved_at. Không giả phê duyệt. Không seed thanh toán, COD đã thu, đơn hàng, thiết kế hoặc file cá nhân. Không chạy backup/restore hoặc cấp quyền trong baseline này.

Bản đồ đầy đủ 46 bảng/cột nằm ở [schema-baseline.md](../../../docs/database/schema-baseline.md). Từ điển/ERD GĐ1 giữ nguyên lịch sử; khi lệch bản triển khai, đối chiếu SQL baseline và migration mới, không lấy ghi chú cũ để đổi tên cột.

## Ai thực hiện

| Người | Dữ liệu và trách nhiệm |
| --- | --- |
| Huy | Cấu trúc chung, khóa/quan hệ, thứ tự áp dụng; tự làm dữ liệu trang kỷ niệm; tổng hợp kiểm tra tạo lại/khôi phục CSDL và viết tiếp 3.3.6 |
| Yến | Mã lớp kết nối mssql, pool, cấu hình mẫu/lỗi kết nối; SQL metadata và quyền file của upload; giữ Word 3.3.4 |
| Quang | Tài khoản, quyền, hồ sơ, địa chỉ, token khôi phục |
| Kim Anh | Sản phẩm, biến thể, giá, thuộc tính lọc và đánh giá |
| Vanh | Thiết kế, phiên bản, preview/PNG, hai thiết kế combo |
| Quyên | Giỏ, đơn, dòng đơn, snapshot và bản sửa; điều phối transaction tạo đơn |
| Vũ Huy | Thanh toán, giao dịch, phí và vận chuyển |
| Cường | Voucher/lượt sử dụng, template và tài nguyên; không nhận SQL của toàn nhóm |

## Đầu ra và thứ tự bàn giao

1. Chủ module gửi Huy bảng/cột/khóa/quan hệ cần thêm hoặc sửa, mục đích và người sử dụng. Thống nhất với chủ module bị ảnh hưởng trước khi lập trình phần phụ thuộc; dùng cấu trúc đã chốt không cần duyệt lại từng truy vấn.
2. Chủ module tự viết script và dữ liệu thử, ghi phụ thuộc/thứ tự, cách chạy, ảnh hưởng dữ liệu cũ, kiểm tra và khôi phục. Giữ baseline create-tables.sql/seed.sql; không để nhiều người tự ghi đè cùng một file.
3. Bàn giao Pull Request/commit kèm kết quả tự chạy cho Huy và người sử dụng tiếp. Huy kiểm tra quan hệ, thứ tự và phiên bản; lỗi truy vấn/nghiệp vụ do chủ module sửa. Không ghi thành công nếu script chưa chạy.
4. Huy thiết lập môi trường SQL Server dùng chung và cấu hình kết nối thực tế, tổng hợp kết quả chạy trên DB mới/cập nhật phù hợp. Mỗi người phát triển trên DB riêng theo cùng script; không bắt cả nhóm dùng DB máy Huy hoặc Yến. Merge code không tự chạy SQL và không cấp quyền thay đổi DB Production.
5. SQL dùng cho phần tích hợp ngày 05 phải có trước từ ngày 04; thay đổi bàn cuối 05 dùng từ 06. Module ngày 06 dùng cấu trúc ổn định ngày 05; thay đổi cuối 06 dùng từ 07. Bộ SQL ngày 08 phục vụ triển khai 09; patch SQL 11 phục vụ ứng viên 12 và nghiệm thu 13.

Các ngày là kế hoạch gốc; phần còn thiếu ghi trạng thái/hạn bù thống nhất trước khi bên nhận tích hợp, không ghi hồi tố. Yến và chủ module cung cấp nội dung/bằng chứng để Huy tiếp tục Word 3.3.6; không yêu cầu viết lại phần đã hoàn thành. Quyên bàn cách nhận transaction/rollback ngày 04 cho Cường; voucher tham gia transaction đó, không tự commit đơn. Yến không phải viết lại transaction nghiệp vụ thay Quyên.
## Trạng thái database chung — 09/12/2026

**Người thực hiện:** Trần Lâm Huy.
**Máy chủ:** memorialab-dev-huy-jp.database.windows.net
**Database:** MemoriaLab_Dev.

### Đã thực hiện

- Thử bộ SQL trên database local MemoriaLab_SchemaTest trước khi áp dụng Azure.
- Trên Azure: chạy create-tables.sql → cập nhật upload 006-uploads-files-schema.sql → seed.sql → verify-schema.sql.
- Kết quả: đối chiếu 46 bảng thành công; migration upload và seed chạy lại không báo lỗi.
- Dữ liệu nền: 8 sản phẩm, 2 voucher MEMORIA10/MEMORIA20K, 34 tỉnh/thành và 3 biểu phí trạng thái draft.
- Bản tạo bảng/seed/kiểm tra lấy từ bộ chung trên main; migration upload dùng bản sửa trong PR25. Chưa ghi nhận mã commit chính xác của các tệp đã chạy.

### Thành viên tiếp tục

- Dùng cấu hình Azure đã được cấp trong backend/.env; chạy npm.cmd run db:check trước khi kiểm thử module.
- Không chạy lại bộ tạo bảng hoặc các script vận chuyển 001–004: cấu trúc và dữ liệu tương ứng đã có trong bộ chung.
- Quang chuẩn bị tài khoản thử theo hướng dẫn seed xác thực; công bố mã tài khoản thực tế trên Azure cho người sử dụng.
- Chủ module kiểm thử đọc/ghi, quyền truy cập và tình huống lỗi; ghi kết quả tại docs/kiem-thu/ket-qua.csv.
- Thay đổi cấu trúc tiếp theo phải có migration riêng để Huy kiểm tra và áp dụng.

### Chưa nghiệm thu

- Chưa nạp tài khoản thử; chưa chạy 005-cod-shipment-test-data.sql vì cần Admin và các đơn COD hợp lệ.
- Biểu phí đang draft, chưa được coi là biểu phí đã duyệt.
- Kết quả SQL không xác nhận auth, checkout, thanh toán, upload/R2, email, QR hoặc kết nối Vercel–Azure đã hoạt động.

Chỉ ghi đã áp dụng Azure khi có kết quả thật; bảng này không chặn việc chủ module tự tạo/test DB riêng. SQL kết nối được không chứng minh có bảng/dữ liệu hay SMTP hoạt động. Chủ module cập nhật kết quả đọc/ghi thật trên DB riêng trước khi bàn giao, rồi ghi lượt Azure riêng sau khi môi trường chung được công bố sẵn sàng tại docs/kiem-thu/ket-qua.csv; bản ghi này không thay báo cáo Word.

## Thiết kế, phiên bản và combo — Vanh

Schema Studio phụ thuộc Users, Products, Files và Templates trong baseline. Trên Azure `MemoriaLab_Dev`, các bảng `combo_groups`, `designs` và `design_versions` đã được xác nhận tồn tại; không chạy lại baseline hoặc tự áp dụng DDL trên database chung. Với database riêng mới, Huy thống nhất thứ tự/tên migration trước khi chạy [designs-schema.sql](https://github.com/huytran31241023748-code/Memoria-Lab/blob/b72c2d9be316d83df6108b69a9a7680232eb8c86/backend/database/migrations/designs-schema.sql), script chỉ quản lý bảng Studio và kiểm tra kiểu cột, JSON cùng FK phụ thuộc.

Chỉ chạy [designs-seed.sql](https://github.com/huytran31241023748-code/Memoria-Lab/blob/b72c2d9be316d83df6108b69a9a7680232eb8c86/backend/database/migrations/designs-seed.sql) trên database thử riêng sau khi chủ module đã cung cấp Customer A đang active, sản phẩm 7 và template `TPL-QR-01` active được liên kết với sản phẩm. Seed không gán cứng ID và không ghi đè phiên bản đã có; thiếu customer thì lỗi, thiếu product/template thì báo `SKIPPED`. Ghi lại các ID thực tế trả về; ID DB riêng không mặc định trùng Azure.

`combo_group_id` là INT và thiết kế đơn để NULL. `design_versions.template_id` là INT, bắt buộc theo baseline; `preview_file_id` và `print_file_id` có thể NULL ở bản nháp và nếu có phải tham chiếu file thật trong `files`. JSON dùng `canvas_config_json` dạng `NVARCHAR(MAX)`/`ISJSON`; không lưu URL file trực tiếp trong phiên bản. API hiện chưa ghi file hoặc tạo metadata Files; route đọc asset trả 501 cho tới khi Files tích hợp truy xuất theo file ID. Tình trạng thiếu user/template/file trên Azure và các ca Studio bị chặn được ghi trong [sổ kiểm thử](../../../docs/kiem-thu/ket-qua.csv).

## Bộ SQL xác thực GĐ2 — mốc 18:00

Thứ tự phát triển riêng: [tài khoản/thử sai](auth-accounts-and-attempts.draft.sql) → [phiên](auth-sessions.draft.sql) → [seed tài khoản](auth-seed-accounts.sql) qua [wrapper](../../scripts/seed-auth.js) → [xác minh 19 cột và ràng buộc](auth-verify.sql). Phiên phụ thuộc users; seed cần cấu hình/mật khẩu riêng và không chạy lặp để ghi đè. Nếu bảng đã có từ baseline, đối chiếu cấu trúc trước, không tạo lại DB chung. Huy thống nhất số/thứ tự migration.

Task 08:30 bổ sung [migration trường hồ sơ](https://github.com/huytran31241023748-code/Memoria-Lab/blob/cf4ef0cef12e3684b604e39f98584b22a0b03d1a/backend/database/migrations/auth-profile-fields.draft.sql) sau khi có `dbo.users` và trước khi triển khai code đọc hồ sơ mới. Thêm `birth_date DATE NULL` và `gender VARCHAR(16) NULL`; tài khoản cũ và mới chưa khai báo giữ NULL. Migration chạy lại được với kiểu cột đúng, không nạp dữ liệu. Kiểm tra metadata hai cột và chạy `npm.cmd run test:auth-sql` trên SQL Server thử riêng.

[Migration số nhà/tên đường](https://github.com/huytran31241023748-code/Memoria-Lab/blob/cf4ef0cef12e3684b604e39f98584b22a0b03d1a/backend/database/migrations/auth-address-street.draft.sql) chạy sau baseline có addresses, trước bản code sổ địa chỉ mới. Thêm street_address và giữ NULL ở dữ liệu cũ. Form/API mới yêu cầu quận/huyện, phường/xã và số nhà/tên đường. Khi sửa địa chỉ cũ, người dùng điền các trường còn thiếu. Migration chạy lại được. Detail tiếp tục chứa số nhà/tên đường ghép thông tin bổ sung cho checkout.

Cách chạy, dữ liệu hai Customer/một Admin, môi trường và xử lý lỗi tại [bàn giao auth](auth-handoff.md); [nội dung PR](auth-pr-description.md). Kết quả tại [sổ kiểm thử](../../../docs/kiem-thu/ket-qua.csv). Trạng thái áp dụng Azure giữ theo phần Huy công bố ở trên.

Khôi phục mật khẩu task 08:30 kế thừa `password_reset_requests` và `email_outbox` trong baseline `create-tables.sql`; không tự tạo bảng từ request/start. Kiểm thử riêng dùng baseline đủ phụ thuộc, gồm `users` và `orders` do FK của outbox, không dựng bảng cha giả. Bộ thử `backend/tests/auth-reset-sql.integration.js` chỉ chấp nhận DB riêng `MemoriaLab_AddressTest` tại `127.0.0.1`, tạo và dọn tài khoản giả trong mỗi lượt; HTTP Brevo giả lập, không gửi thư thật. Không chạy lại baseline trên Azure đã có dữ liệu.

[Migration avatar](https://github.com/huytran31241023748-code/Memoria-Lab/blob/cf4ef0cef12e3684b604e39f98584b22a0b03d1a/backend/database/migrations/auth-avatar.draft.sql) cần baseline `users` và `files`. Thêm `users.avatar_file_id INT NULL` với FK không cascade, mở rộng CHECK `files.purpose` bằng loại riêng `avatar` và giới hạn JPEG/PNG/WebP tối đa 10 MB. Không sửa dữ liệu cũ; kiểm tra định nghĩa CHECK baseline trước khi thay, chạy lại được. Đã chạy hai lượt trên SQL riêng; chưa áp dụng Azure. Huy cần chạy trước code avatar. Bộ thử `backend/tests/auth-avatar-sql.integration.js` cần `SQL_SERVER=127.0.0.1`, `SQL_DATABASE=MemoriaLab_AddressTest`, `AUTH_AVATAR_DATABASE_CONFIRM=MemoriaLab_AddressTest`; dùng cấu hình riêng `--env-file=backend/.env.auth-local`, kho R2 giả lập và dọn tài khoản/file metadata do lượt thử tạo. Không gửi object lên kho thật.
## Upload metadata

**Thử trên database riêng trước:** chạy bộ 46 bảng → verify-schema.sql → 006 → chạy lại 006 → verify-schema.sql. Sau đó chạy phép thử trong `backend/tests/uploads-schema.sql.test.js` bằng tài khoản quản trị local (lệnh bên dưới). Phép thử tạo dữ liệu tạm trong transaction rồi rollback; bộ đếm IDENTITY có thể tăng dù dữ liệu đã rollback. Không chạy phép thử trên database chung/Production.

```powershell
# Chạy tại thư mục gốc dự án. .env.upload-local là file riêng trong backend, không commit.
# Cấu hình SQL_SERVER/SQL_DATABASE/... tới database LOCAL thử nghiệm bằng quyền tạo bảng.
$env:UPLOAD_SQL_TEST_DATABASE_CONFIRM="MemoriaLab_SchemaTest"
node --env-file=backend/.env.upload-local --test backend/tests/uploads-schema.sql.test.js
```

File cấu hình riêng tuân theo backend/.env.example; không dùng cấu hình Azure cho phép thử trên. Kiểm tra file cấu hình được Git bỏ qua trước khi lưu mật khẩu. `UPLOAD_SQL_TEST_DATABASE_CONFIRM` phải khớp database thử được chọn và kết nối phải là máy local.

**Azure:** trạng thái `create-tables.sql`, `006`, `seed.sql` và `verify-schema.sql` đã áp dụng được ghi ở phần trên; không chạy lại chúng trên database chung chỉ để kiểm thử upload. Với thay đổi mới, chủ module thử bằng migration và bài kiểm tra local trước; Huy rà soát rồi mới áp dụng theo đợt, ghi commit, database, thời điểm và kết quả thật. Nếu schema không khớp thì dừng đối chiếu, không xóa bảng để chạy tiếp.

`files.status`: pending, ready, failed, deleted; purpose: source, preview, print, share_copy, music. API khách chỉ upload source. Không seed file/object R2 giả; SQL thành công không thay kiểm thử auth/R2/email hay upload thực tế.
Cách chạy, dữ liệu hai Customer/một Admin, môi trường và xử lý lỗi tại [bàn giao auth](auth-handoff.md); [nội dung PR](auth-pr-description.md). Kết quả tại [sổ kiểm thử](../../../docs/kiem-thu/ket-qua.csv). Trạng thái áp dụng Azure giữ theo phần Huy công bố ở trên. Script địa chỉ/reset/email thuộc task sau.

### Bản sửa tương thích avatar và Studio — 11/12

Chạy 006 trước migration avatar; migration avatar phải mở rộng cả CHECK loại file baseline và 006 nếu cùng tồn tại. Upload dùng chung nhận source/preview/print; avatar chỉ qua endpoint tài khoản riêng. Bản sửa code không xác nhận các migration mới đã chạy Azure.

### 012 — Scope ảnh SP4/SP6

`012-product-photo-scope.sql` đổi SP4 thành đúng 1 ảnh, SP6 thành đúng 3 ảnh (`stack-3`), thêm `TPL-SB-01` v2 có 3 ô trên A5. Mẫu v1, thiết kế, phiên bản và đơn hàng cũ không bị ghi đè. Không thay đổi SP8 (3 ảnh dải + 1 ảnh khung).

- **Database hiện có:** sau khi đã có baseline, seed, 007 và 008, chạy **toàn bộ 012**. Không chạy lại create-tables hoặc seed chỉ để cập nhật scope. Script dừng và rollback nếu quy cách hiện tại khác cả bản cũ lẫn bản mới hoặc mẫu v2 đã tồn tại với nội dung khác.
- **Database mới:** giữ chuỗi tạo mới hiện hành; seed mới đã có số ảnh mới, nhưng vẫn cần chạy 007 → 008 → **012** để có mẫu SP6 v2.
- Chạy lại 012 được. Không đổi cấu hình v1 trong 007 để tránh xung đột các database đã nạp mẫu. Các migration còn lại vẫn theo phụ thuộc riêng.
- Phối hợp triển khai frontend/backend và 012 trong cùng đợt. API chi tiết sản phẩm lấy số ảnh từ `product_components`, backend kiểm tra số ô theo scope mới.
- Bản nháp/ảnh chờ trong giỏ theo quy cách cũ không tự cắt/xóa ảnh. Khách cần tạo lại cấu hình SP4/SP6 đúng số ô mới; các file cũ và bản đã đặt hàng vẫn được giữ. Khôi phục ảnh chờ có số ô cũ sẽ báo không tương thích thay vì âm thầm bỏ ảnh.
- Công cụ căn/cắt/xuất của upload riêng SP4/6/7/8 trên main vẫn chờ bàn giao; 012 và việc đổi số ảnh không xác nhận luồng đó đã nghiệm thu.
- Đã thử SQL Server local trên hai database riêng tạo mới: seed cũ và seed mới, chạy 012 hai lượt, kiểm tra giữ nguyên mẫu v1/SP8 và từ chối dữ liệu ngoài dự kiến.

**Trạng thái Azure `MemoriaLab_Dev` — xác nhận ngày 12/12/2026 (Huy):** 007, 008 và 012 đã được áp dụng; đối chiếu bằng hai truy vấn SELECT trên Query editor, không chạy lại migration.

- `dbo.product_components`: đủ 9 dòng cho 8 sản phẩm, tất cả `layout`, `min_photos`, `max_photos` và `has_qr` khớp `seed.sql` hiện hành. SP4 `single` 1/1, SP6 `stack-3` 3/3, SP7 3/3 có QR, SP8 `strip-3` 3/3 + `single` 1/1.
- `dbo.templates` liên kết `dbo.template_products`: đủ 10 dòng liên kết; các mẫu v1 vẫn có mặt, tất cả giá trị nền là `#F7EEE8`; `TPL-SB-01` v1 giữ 4 ô, v2 có 3 ô và liên kết SP6 thành phần 1. Cả hai phiên bản đang active theo kết quả truy vấn.
- **Không cần chạy lại 007/008/012 hoặc seed trên Azure** để sửa quy cách ảnh. Local database của thành viên có thể còn dữ liệu cũ; áp dụng migration theo phụ thuộc trên database riêng nếu chưa có (007 → 008 → 012). Khi tạo thiết kế SP6 mới cần chọn mẫu v2; giữ nguyên mẫu v1 cho dữ liệu cũ.
- Phạm vi xác nhận: dữ liệu quy cách và mẫu; chưa xác nhận lưu thiết kế, R2, tích hợp Studio, checkout hay xuất file in qua kiểm tra này.

## Trạng thái Azure — xác nhận ngày 12/12/2026 (Huy)

Database `MemoriaLab_Dev`, main mốc `3087e4a` (sau PR #62). Huy chạy lần lượt năm migration còn thiếu qua Azure Query editor; đối chiếu kết quả bằng SELECT sau từng file. Cả năm file đã được thử trên SQL Server local riêng trước đó, cả lần đầu và lần chạy lại đều đạt.

| Script | Kết quả trên Azure |
| --- | --- |
| 010-memories-title.sql | Đã chạy; memories.title NVARCHAR(120) (240 byte), có IX_order_items_memory_id |
| 011-payment-shipping-admin.sql | Đã chạy; đủ 3 chỉ mục IX_orders_payment_admin, IX_shipments_status_updated, IX_shipments_tracking_code |
| 013-contact-messages.sql | Đã chạy; bảng dbo.contact_messages tồn tại |
| wishlist-items.sql | Đã chạy; bảng dbo.wishlist_items tồn tại |
| review-images.sql | Đã chạy; bảng dbo.review_images tồn tại |

**Phê duyệt biểu phí:** Huy xác nhận mức phí Z1 20.000đ, Z2 30.000đ, Z3 40.000đ; miễn phí từ 300.000đ tiền hàng sau voucher, không phụ phí. Tài khoản demo `admin@memorialab.test` đã được cấp role admin; user_id 8 trên database này, không giả định ID trên database khác. Huy chạy SQL có kiểm tra đúng database, tài khoản active và ba dòng demo-v1, kiểm tra không có biểu phí approved khác còn/sắp hiệu lực, cập nhật trong transaction. Kết quả thật: cả 3 approved, approved_by=8, approved_at và effective_from=2026-12-12T07:24:35.911 UTC (14:24:35 giờ Việt Nam). Script duyệt đã thử local hai lượt, lần hai không đổi thời điểm duyệt. Không chạy lại seed/004 để ghi đè trạng thái.

**Kiểm tra tổng thể sau cập nhật:** đủ 49 bảng dbo, 3 biểu phí approved còn hiệu lực, memories.title 240 byte, cả ba bảng mới tồn tại (OBJECT_ID khác NULL). Quy cách 9 component và 10 liên kết mẫu đã xác nhận ở mục 012 bên trên. Asset Studio hiện 0 metadata; main đang dùng sticker/tài nguyên tĩnh, không nạp file R2 giả. Chỉ bổ sung SQL asset nếu chức năng thực tế cần dữ liệu động.

Không chạy 005 COD, 011 seed-local hoặc thiết kế/tài khoản seed thử trên Azure chỉ để bổ sung dữ liệu. PR #49 chưa merge; chưa áp dụng các migration file in/email mới của Yến, cần sửa lỗi và thống nhất số thứ tự trước. Bằng chứng ngày này xác nhận cấu trúc và biểu phí, không thay thế kiểm thử tích hợp R2, Studio, Review, Wishlist, Liên hệ, checkout, VNPay và vận chuyển.

## File, thành phẩm SP7 và email từ PR #49

Trên bản sao SQL Server có dữ liệu cũ và đã áp dụng schema chính, chạy theo thứ tự phụ thuộc sau. Mã 021 và 022 thay tên hai script 011 và 014 của nhánh upload để tránh trùng mã với main.

1. [021-design-version-source-files.sql](021-design-version-source-files.sql)
2. [022-file-processing-statuses.sql](022-file-processing-statuses.sql)
3. [015-order-print-files.sql](015-order-print-files.sql)
4. [016-email-outbox-retry-lease.sql](016-email-outbox-retry-lease.sql)
5. [017-design-version-file-ownership.sql](017-design-version-file-ownership.sql)
6. [018-email-idempotency-window.sql](018-email-idempotency-window.sql)
7. [019-order-print-file-lease.sql](019-order-print-file-lease.sql)
8. [020-file-verification-lease.sql](020-file-verification-lease.sql)

Đối chiếu schema và dữ liệu trước khi chạy lại script đã từng được áp dụng dưới tên cũ. Kiểm tra số lượng file, liên kết phiên bản và dòng đơn đã thanh toán trước và sau migration. Migration 020 giữ nguyên các hàng hiện có. Lượt xác minh cũ thiếu lease có thể được nhận lại khi khách thử lại. Các script này chưa được áp dụng lên Azure chung trong lần sửa này.

## Bộ Tài nguyên đề xuất sau review PR #69

026-admin-studio-assets.sql → 027-admin-studio-asset-media.sql → 028-studio-approved-template-versions.sql. Huy rà số và thứ tự trước áp dụng chung. Ba script đã thử trên DB local riêng, không chạy Azure; license chưa xác minh giữ pending. Danh sách phụ thuộc, đối chiếu Studio và các draft/local không triển khai nằm trong [hướng dẫn triển khai Tài nguyên](admin-studio-assets-deployment.md).
## Trạng thái Azure — xác nhận ngày 13/12/2026 (Huy)

**Database:** `MemoriaLab_Dev`. **Người thực hiện:** Trần Lâm Huy, chạy bằng Azure Query editor; trợ lý đối chiếu kết quả/ảnh do Huy cung cấp, không kết nối trực tiếp Azure. Nguồn script: các file trên main trong đợt cập nhật ngày 13/12; chưa ghi nhận SHA chính xác của từng file tại thời điểm sao chép. Ghi nhận này cập nhật trạng thái “chưa áp dụng Azure” trong phần bàn giao PR #49 phía trên, không sửa kết quả lịch sử ngày 12/12.

### Các script đã áp dụng và xác minh

Thứ tự thực hiện: **014 → 021 → 022 → 015 → 016 → 017 → 018 → 019 → 020**.

| Script | Bằng chứng đối chiếu trên Azure |
| --- | --- |
| 014-admin-product-catalog.sql | Trước chạy thiếu cả ba cột quản trị products. Sau chạy, verify hoàn tất; kết quả cuối removed = 0. Chỉ mục UX_products_admin_create_request và CHECK CK_products_admin_removed_inactive đạt ở lượt kiểm tra cuối. |
| 021-design-version-source-files.sql | Bảng dbo.design_version_files tồn tại, đủ năm cột design_id/version_id/file_id/slot_index/filter_name. Khóa ngoại tới phiên bản/file và CHECK slot đều đạt. |
| 022-file-processing-statuses.sql | CK_files_status có verifying, unavailable, processing; kiểm tra định nghĩa trả Đạt, CHECK bật và trusted. |
| 015-order-print-files.sql | order_items.print_file_id INT (4 byte), print_file_status VARCHAR(16); FK_order_items_print_file và CK_order_items_print_file_status đạt. |
| 016-email-outbox-retry-lease.sql | email_outbox.last_attempt_at DATETIME2 (8 byte). |
| 017-design-version-file-ownership.sql | Hai cột user_id ở design_versions/design_version_files có kiểu INT (4 byte); năm FK quyền sở hữu và ba unique index liên quan có mặt, bật; các FK trusted. |
| 018-email-idempotency-window.sql | email_outbox.first_attempt_at DATETIME2 (8 byte). |
| 019-order-print-file-lease.sql | print_file_claimed_at 8 byte, print_file_claim_token 16 byte, print_file_attempts 4 byte; IX_order_items_print_claim có và bật. |
| 020-file-verification-lease.sql | files.verification_token 16 byte, verification_until 8 byte. |

Lượt đối chiếu cuối trả **17/17 dòng Đạt**: bốn CHECK, tám FK và năm chỉ mục. Các kiểm tra này xác nhận sự tồn tại/trạng thái bật và trusted của các ràng buộc được liệt kê; không phải so sánh toàn bộ định nghĩa schema hay kiểm thử ghi dữ liệu. Không cần chạy lại các migration trên chỉ vì database thành viên còn thiếu.

### Phần đã có và phần còn chờ

- Truy vấn trước cập nhật xác nhận đã có users.birth_date, users.gender, users.avatar_file_id và addresses.street_address. Không chạy lại migration Auth chỉ để thêm các cột này; lượt này không nghiệm thu toàn bộ ràng buộc Auth.
- Cột reviews.admin_reply còn thiếu ở lượt kiểm tra đầu. Chưa có bằng chứng đã chạy migration phản hồi đánh giá; áp dụng đúng migration của phiên bản PR #67 khi triển khai phần đó.
- cart_items.design_id, version_id và combo_group_id cho phép NULL. Chưa đối chiếu đủ CHECK để kết luận toàn bộ migration 009 đã hoàn chỉnh.
- Giữ nguyên kết quả ngày 12/12 cho 007/008/010/011/012/013, Wishlist, Review Images và biểu phí approved; không chạy lại baseline, seed hoặc seed-local trên Azure.
- PR #65 Dashboard không có migration nghiệp vụ riêng. Không chạy fixture Dashboard lên database chung.
- Chưa nghiệm thu lưu/đọc lại thiết kế, backfill ảnh nguồn đầy đủ, xử lý đồng thời, tạo/tải PNG có QR SP7, hai file SP8, R2 và gửi/retry email thật qua kết quả metadata này. Chủ module tiếp tục kiểm thử tích hợp sau cập nhật.
- Chưa ghi nhận số lượng file/phiên bản/đơn trước và sau đợt chạy; không tuyên bố đã đối chiếu bảo toàn toàn bộ dữ liệu nghiệp vụ chỉ từ ảnh schema.

## 023 · Danh mục sản phẩm

1. Trong database Memoria Lab đã có migration 014, chạy [023-product-categories.sql](023-product-categories.sql) một lần trước khi triển khai mã của PR. Script có thể chạy lại và giữ tên, mô tả, trạng thái đã lưu. Nếu báo mã danh mục cũ chưa ánh xạ, đối chiếu `dbo.products.category_code` với `dbo.product_categories.category_code` trước khi triển khai.
2. Chạy [023-product-categories-verify.sql](023-product-categories-verify.sql). Đối chiếu database, bốn mã danh mục gốc, số sản phẩm theo danh mục và khóa ngoại. Lượt này đã chạy trên SQL Server local riêng. Azure dùng chung chờ quản trị áp dụng script.
3. Sau khi triển khai, đăng nhập Admin, vào `admin.html#categories` và kiểm tra đọc danh sách, thêm danh mục, đổi tên, lọc và bật/ngừng hoạt động. Nút tên sản phẩm trong chi tiết dẫn tới trang quản lý sản phẩm. Chạy lại trang Sản phẩm công khai để kiểm tra nhãn và bộ lọc.

API quản trị dùng `GET/POST /api/admin/product-categories`, `GET/PATCH /api/admin/product-categories/:code` và `PATCH /api/admin/product-categories/:code/status`. Yêu cầu tạo dùng `request_id` UUID để gửi lại an toàn. Yêu cầu sửa gửi `updated_at` vừa đọc để phát hiện thay đổi đồng thời. Dữ liệu cho cửa hàng lấy từ `GET /api/products/categories`. Giá, giỏ, Studio và lịch sử đơn vẫn theo sản phẩm. Khi tắt một danh mục, chỉ đường dẫn từ bộ lọc và mục danh mục trên trang chủ bị ẩn. Sản phẩm đang bán vẫn xuất hiện ở danh sách chung và mở được qua đường dẫn trực tiếp.


## 024 · Khuyến mãi trực tiếp trên sản phẩm

1. Trên database Memoria Lab đã áp dụng 014 và 023, chạy `024-product-promotions.sql` trước khi triển khai mã. Migration tạo hai bảng quản lý chương trình và hàm SQL tính giá. Các bản ghi cũ có lịch hợp lệ và giá sale dương, thấp hơn giá gốc được chuyển thành chương trình giảm tiền cố định. Bảng cũ được giữ để đối chiếu.
2. Chạy `024-product-promotions-verify.sql`. Kiểm tra đúng tên database, số chương trình, số liên kết và giá hiện hành của từng sản phẩm. Nếu `legacy_rows_not_imported` lớn hơn 0, đối chiếu các bản ghi cũ trước khi triển khai.
3. Triển khai backend Render cùng phiên bản mã với frontend Vercel, ưu tiên backend sẵn sàng trước. Tài khoản SQL của ứng dụng cần đọc hai bảng và hàm mới, thêm/sửa chương trình và thêm/xóa liên kết sản phẩm. Nếu đang dùng `db_datareader` và `db_datawriter` thì các quyền này có sẵn. Không cần thêm biến môi trường hay seed.
4. Mở `admin.html#promotions` bằng tài khoản Admin. Tạo chương trình cho sản phẩm đã chọn, kiểm tra giá gốc và giá sale ở cửa hàng, giỏ và checkout, rồi thử tạm dừng để xác nhận giá trở về giá gốc.

Khuyến mãi có hiệu lực từ thời điểm bắt đầu tới trước thời điểm kết thúc. Form hiển thị giờ Việt Nam, API lưu UTC. Giảm phần trăm làm tròn đến đồng. Phụ thu cộng sau giá sale. Voucher chỉ tính trên dòng chưa giảm trực tiếp, kể cả khi giỏ có cả hai loại. Ngưỡng miễn phí giao hàng xét sau voucher. Checkout tính lại tổng và yêu cầu xác nhận nếu giá đã đổi. Đơn đã tạo lưu đơn giá đã bán và VNPay đọc tổng đã lưu.

API Admin dùng `GET/POST /api/admin/promotions`, `GET /api/admin/promotions/products`, `GET/PUT /api/admin/promotions/:id` và `PATCH /api/admin/promotions/:id/status`. Form gửi `request_id` khi tạo và `updated_at` khi sửa hoặc đổi trạng thái. Luồng dùng lại kết nối SQL Server và đơn hàng hiện có.

### PR69 — đối chiếu số trùng, chỉ QA local 13/12

Không sắp xếp mù theo số. Có hai nhánh phụ thuộc độc lập:
- 014-admin-product-catalog.sql → 023-product-categories.sql → 023-product-categories-verify.sql → 024-product-promotions.sql → 024-product-promotions-verify.sql. Khuyến mãi còn cần bảng product_promotions baseline; migration nhập dữ liệu cũ vào campaign và không thay lịch sử đơn.
- Baseline/auth/uploads/Studio theo admin-studio-assets-deployment.md → 026-admin-studio-assets.sql → 027-admin-studio-asset-media.sql; kiểm chứng schema/license bằng bộ test local và ma trận triển khai Tài nguyên.

026 và 027 dành cho Studio. Chạy tiếp [028-studio-approved-template-versions.sql](028-studio-approved-template-versions.sql) sau khi đối chiếu hồ sơ phê duyệt. Giữ lịch sử 023 Danh mục và 024 Khuyến mãi.

Cập nhật sau push da66204: #78 đã merge vào main a4d9e3a. Migration024-product-promotions và mã Khuyến mãi chính thức được ghép vào nhánh thật bằng merge --no-commit; chưa chạy Azure. Studio đã chuyển sang 026–028.

## PR #69 · Bảo toàn ảnh nền Studio

025 thuộc bộ địa giới Vận chuyển trên main. Studio dùng 026-admin-studio-assets.sql → 027-admin-studio-asset-media.sql → 028-studio-approved-template-versions.sql. Với DB từng chạy bản tên cũ, đối chiếu nội dung và lịch sử trước khi áp dụng để tránh chạy lại chỉ vì đổi số.

Sau khi có metadata Studio và bảng design_version_assets, rà [script bổ sung liên kết nền](studio-background-links-backfill.sql) trước khi cho phép thay file trong Admin. Tạm ngừng thao tác ghi thiết kế và thay file khi đối chiếu. Script mặc định @apply = 0 chỉ liệt kê phiên bản thiếu liên kết nền. Huy kiểm tra báo cáo và bản sao lưu, đối chiếu ID, đường dẫn và lịch sử file. Chỉ khi đã xác nhận các dòng eligible mới chạy bản có @apply = 1, rồi chạy lại chế độ đọc để xác nhận. Script chỉ chèn liên kết, không sửa canvas hoặc file.

Các dòng unresolved, review_history, review_file và review_mapping cần đối chiếu thủ công với bản sao lưu, lịch sử object và cấu hình gốc. Giữ nguyên dữ liệu và tạm khóa thao tác đổi file liên quan cho tới khi xác định được chính xác. Nếu file đã bị thay trước đó, liên kết hiện tại không đủ để phục dựng ảnh cũ. Không đổi nội dung file tĩnh tại cùng đường dẫn.

## 029 · Giá bản in thêm theo dòng đơn

1. Trên database đã có bảng đơn hàng, chạy [029-order-print-copy-pricing.sql](029-order-print-copy-pricing.sql) trước khi triển khai backend. Script chạy lặp được và thay ràng buộc tiền dòng trong một transaction.
2. Chạy [029-order-print-copy-pricing-verify.sql](029-order-print-copy-pricing-verify.sql) và xác nhận `inconsistent_amounts = 0`. Cột `additional_copy_unit_price` để trống cho các đơn đã lưu và các sản phẩm nhân nguyên đơn giá. Giá và số lượng đơn cũ được giữ nguyên.
3. Phát hành backend rồi frontend cùng phiên bản. SP1, SP2, SP3, SP5 và SP7 dùng giá hiện hành cho bản đầu, 30.000đ cho từng bản tiếp theo của cùng dòng thiết kế. SP4, SP6 và SP8 giữ đơn giá cho từng sản phẩm. Phụ kiện vẫn tính trên mỗi bản. Không chạy lại baseline/seed trên Azure.
