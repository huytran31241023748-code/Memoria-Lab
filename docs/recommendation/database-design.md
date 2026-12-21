# Đề xuất sản phẩm — Thiết kế database

Bộ tài liệu: [README](README.md). Migration: [031-recommendation-events.sql](../../backend/database/migrations/031-recommendation-events.sql).

## 1. Bảng đã có được tận dụng (chỉ đọc, không đổi cấu trúc)

Đã kiểm tra trực tiếp ngày 18/12/2026 bằng truy vấn catalog chỉ đọc trên DB local `MemoriaLab_Reco_Local` và `MemoriaLab_Dev` (Azure). Cả 10 bảng đều có ở hai nơi; FK và CHECK đều tồn tại. Ở lần rà ngày 18/12, Azure chưa có `recommendation_events`. Mốc xác minh sau khi áp dụng được ghi ở cuối tài liệu.

| Bảng | Cột dùng | Mục đích |
| --- | --- | --- |
| `products` | `product_id, category_code, name, base_price, description, specs_json, is_active, admin_removed_at` | Thông tin và điều kiện còn bán. |
| `product_components` | `layout, min_photos, max_photos, has_qr` | Đặc trưng để tính tương đồng. |
| `product_categories` | `category_code, is_active` | Chỉ đề xuất danh mục đang hoạt động. |
| `orders`, `order_items` | `user_id, payment_status, order_status, created_at, payment_status_updated_at, product_id, quantity` | Lịch sử mua thành công. |
| `product_views` | `user_id, product_id, view_count, last_viewed_at` | Lịch sử xem có sẵn của tài khoản. |
| `cart_items` | `user_id, product_id, quantity, updated_at` | Ý định mua hiện tại của tài khoản. |
| `wishlist_items` | `user_id, product_id, created_at` | Sản phẩm yêu thích của tài khoản. |
| `product_relations` | `product_id, related_product_id, relation_type, sort_no` | Quan hệ khai báo sẵn (hiện chưa có dòng nào; hệ thống vẫn chạy). |
| `users` | `user_id` | Khóa ngoại. |

**Đơn được tính là đã mua:** `payment_status = 'paid' AND order_status <> 'cancelled'`. Các giá trị `payment_status` khác có trong code (`unpaid`, `needs_review`, `refund_requested`, `refunded`) đều khác `'paid'`, nên đơn chưa thanh toán, chờ thanh toán, yêu cầu hoàn tiền và đã hoàn tiền đều bị loại. Logic thanh toán không đổi.

## 2. Thuộc tính SP1–SP8 (dữ liệu thật, Azure `MemoriaLab_Dev`, đọc ngày 18/12/2026)

| SP | Tên | Danh mục | Giá | Thành phần (layout, ảnh, QR) | Phong cách / chất liệu / kích thước |
| --- | --- | --- | --- | --- | --- |
| 1 | Photostrip 1×3 – Hàn Quốc | photostrip | 89.000 | strip-3, 3 ảnh, không QR | Hàn Quốc; Giấy ảnh bóng, Giấy mỹ thuật nhám; 5 × 15 cm |
| 2 | Photostrip 1×4 – Vintage | photostrip | 99.000 | strip-4, 4 ảnh, không QR | Vintage; Giấy ảnh mờ; 5 × 15 cm |
| 3 | Postcard 2×2 – Y2K | cards | 129.000 | grid-2, 4 ảnh, không QR | Y2K; Giấy ảnh; 10 × 15 cm |
| 4 | Khung tranh Desktop Custom | frames | 159.000 | single, 1 ảnh, không QR | Gỗ MDF; 10 × 15 cm |
| 5 | Thiệp kỷ niệm cá nhân hóa | cards | 69.000 | single, 1 ảnh, không QR | Giấy bìa mỹ thuật; A5 |
| 6 | Scrapbook để bàn | frames | 149.000 | stack-3, 3 ảnh, không QR | Giấy mỹ thuật nhám; A5 |
| 7 | Dải ảnh + QR Digital Keepsake | photostrip | 119.000 | strip-3, 3 ảnh, **có QR** | Giấy ảnh bóng; 5 × 15 cm |
| 8 | Set quà combo Photostrip + Frame | combo | 249.000 | strip-3 (3 ảnh) + single (1 ảnh), không QR | Giấy ảnh bóng, Gỗ MDF; 5 × 15 cm, 10 × 15 cm |

## 3. Bảng mới `dbo.recommendation_events`

| Cột | Kiểu | Ý nghĩa |
| --- | --- | --- |
| `event_id` | `BIGINT IDENTITY` PK | Khóa chính. |
| `user_id` | `INT NULL` FK `users` | Khách hàng đăng nhập (server xác định từ phiên). |
| `visitor_hash` | `BINARY(32) NULL` | SHA-256 của cookie khách. Không lưu mã gốc. |
| `event_type` | `VARCHAR(24)` | `view`, `search`, `cart_add`, `wishlist_add`. |
| `product_id` | `INT NULL` FK `products` | Sản phẩm liên quan. |
| `search_term` | `NVARCHAR(100) NULL` | Từ khóa đã chuẩn hóa khoảng trắng. |
| `created_at` | `DATETIME2(3)` mặc định `SYSUTCDATETIME()` | Thời điểm ghi (UTC). |

**Ràng buộc:**

- `CK_recommendation_events_type`: chỉ 4 loại sự kiện.
- `CK_recommendation_events_actor`: phải có `user_id` hoặc `visitor_hash`.
- `CK_recommendation_events_payload`: `search` phải có `search_term` không rỗng; loại khác phải có `product_id` và không có `search_term`. Độ dài `search_term` bị giới hạn bởi kiểu `NVARCHAR(100)`.
- FK tới `users` và `products` (tạo `WITH CHECK`, nên được tin cậy).

**Index:**

- `IX_recommendation_events_user (user_id, created_at DESC) INCLUDE (event_type, product_id, search_term) WHERE user_id IS NOT NULL`
- `IX_recommendation_events_visitor (visitor_hash, created_at DESC) INCLUDE (event_type, product_id, search_term, user_id) WHERE visitor_hash IS NOT NULL`
- `IX_recommendation_events_created (created_at DESC) INCLUDE (event_type, product_id)`: số liệu lượt xem chung 30 ngày.

Filtered index và INCLUDE theo hướng dẫn của Microsoft Learn: truy vấn luôn lọc theo một người, và chỉ cần đọc các cột trong INCLUDE.

**Không làm:** không sửa `products`, `orders`, `product_views` hay bảng nghiệp vụ nào; không tạo bảng purchase hay bảng điểm tính sẵn; không sửa `create-tables.sql`.

## 4. Migration, verify, rollback

| Tệp | Vai trò |
| --- | --- |
| `031-recommendation-events.sql` | `SET NOCOUNT ON`, `SET XACT_ABORT ON`. Chặn DB hệ thống hoặc DB thiếu `users/products/orders/order_items/admin_removed_at` (THROW 53101). Chặn bảng cũ khác cấu trúc (THROW 53102). Tạo bảng và ràng buộc trong transaction có TRY/CATCH; mỗi bước có kiểm tra tồn tại, nên chạy lại được. |
| `031-recommendation-events-verify.sql` | Chỉ đọc. Trả 7 dòng `check_name/problem_rows`, tất cả phải bằng 0: bảng, 7 cột đúng kiểu, 2 FK tin cậy, 3 CHECK tin cậy, 3 index, không có dòng thiếu người phát sinh, `product_views` giữ nguyên 4 cột. |
| `031-recommendation-events-rollback.sql` | Chỉ xóa `recommendation_events`. Từ chối khi còn dữ liệu (THROW 53112), trừ khi đặt `@confirm_delete_events = 1`. |
| `031-recommendation-events-fixture.local.sql` | Dữ liệu thử, chỉ chạy được trên `MemoriaLab_Reco_Local` (chặn Azure). |

**Kết quả trên DB local (SQL Server 2022 Express, 18/12/2026):**

- Migration ×2 OK, verify 7/7 bằng 0.
- Rollback OK, chạy lại migration OK, verify lại 7/7.
- Guard: bảng giả khác cấu trúc bị THROW 53102.
- Test SQL thật: 7 câu INSERT sai (thiếu người, loại lạ, search thiếu từ khóa, view kèm từ khóa, cart_add thiếu sản phẩm, FK sản phẩm/người không tồn tại) đều bị từ chối.

**Đã xác minh trên `MemoriaLab_Dev` (Azure).** Sau khi áp dụng `031`, cả bảy kiểm tra có `problem_rows = 0`. Các kiểm tra này xác nhận bảng, cột, ràng buộc và chỉ mục, chưa xác nhận toàn bộ luồng gợi ý trên website. [Sổ migration Azure](../../backend/database/migrations/README.md#xác-minh-gợi-ý-và-xác-thực-trên-azure-sql).
