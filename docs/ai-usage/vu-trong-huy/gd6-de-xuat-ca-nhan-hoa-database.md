# Khai báo sử dụng AI — GĐ6: Đề xuất sản phẩm cá nhân hóa · Database

- **Thành viên:** Vũ Trọng Huy (Vũ Huy)
- **Ngày thực hiện:** 18/12/2026
- **Công cụ AI:** Claude Code (mô hình Claude Opus 5.5) trong ứng dụng Claude Desktop, làm việc trên repo local `D:\PTUD\Memoria-Lab`. Có dùng agent con đọc web cho phần tham khảo.
- **Bàn giao:** nhánh local `feature/vu-huy-faq-redesign` (từ `main` `09f353b`), nối tiếp phần FAQ chưa commit. Chưa commit, chưa push, chưa tạo PR. Thành viên tự kiểm tra rồi quyết định commit.
- **Tài liệu kỹ thuật:** [docs/recommendation](../../recommendation/README.md)

## Yêu cầu đầu vào

Leader giao Vũ Huy làm cá nhân hóa trang chủ theo yêu cầu bổ sung của giảng viên: đề xuất theo lịch sử tìm kiếm và lịch sử đơn đã mua. Master prompt của thành viên yêu cầu:

- Khảo sát schema thật, không giả định tên cột.
- Tạo `dbo.recommendation_events` (`user_id`, `visitor_hash BINARY(32)`, `event_type` view/search/cart_add/wishlist_add, `product_id`, `search_term NVARCHAR(100)`, `created_at`) với PK, FK, CHECK và index.
- Migration có transaction, `XACT_ABORT`, `NOCOUNT`, kiểm tra phụ thuộc, chạy lại được, THROW khi cấu trúc sai; có verify và rollback.
- Chỉ chạy trên SQL Server local riêng; không thêm dữ liệu thử hay đổi schema DB chung; không sửa `create-tables.sql` hay bảng cũ.

## Phần AI hỗ trợ

- **Khảo sát:**
  - Đọc `create-tables.sql`, các migration 006–030, model sản phẩm/đơn hàng.
  - Truy vấn catalog chỉ đọc (`sys.tables`, `sys.foreign_keys`, `sys.check_constraints`, `INFORMATION_SCHEMA`) trên DB local và Azure `MemoriaLab_Dev`: xác nhận đủ 10 bảng, FK, CHECK; Azure chưa có bảng đề xuất.
  - Đọc thuộc tính SP1–SP8 từ `products` và `product_components`.
  - Tìm các giá trị `payment_status` hoàn tiền trong code (`refund_requested`, `refunded`).
- **Môi trường:** cài SQL Server 2022 Express local (thành viên đã chọn "Cài SQL Express" và tự bấm đồng ý UAC). Tạo DB riêng `MemoriaLab_Reco_Local` cùng login ứng dụng; mật khẩu do máy sinh, lưu trong `backend/.env.reco-local` mà Git bỏ qua. Dựng 35 tệp schema theo Setup Guide.
- **Migration:** viết `031-recommendation-events.sql`, `-verify.sql` (7 kiểm tra), `-rollback.sql` (từ chối khi còn dữ liệu) và `-fixture.local.sql`:
  - Fixture có khách A đã mua; khách B chỉ có đơn chưa thanh toán, đã hủy và đã hoàn tiền; 5 khách mua thử để tạo cặp "mua cùng" đạt đúng ngưỡng 3.
  - Fixture tự chặn DB khác và Azure.
- **Sửa trong lúc làm:**
  - Bản nháp đầu dùng 2 bảng (`recommendation_visitors` + events) và loại `product_view/rec_click`. AI viết lại theo đặc tả 1 bảng, xóa bản nháp trên DB local.
  - Guard kiểm tra cấu trúc không chạy được vì SQL Server biên dịch cả lô trước. AI bọc ALTER/CREATE INDEX trong `EXEC` để THROW 53102 hoạt động.
  - Fixture thiếu `design_versions.user_id` (cột của migration 017). AI bổ sung.
  - Đơn hoàn tiền thử với SP7 vi phạm `CK_order_items_7` (SP7 cần memory). AI đổi sang SP2.

## Tệp đã tạo hoặc sửa

- **Tạo:** `backend/database/migrations/031-recommendation-events.sql`, `031-recommendation-events-verify.sql`, `031-recommendation-events-rollback.sql`, `031-recommendation-events-fixture.local.sql`, `docs/recommendation/database-design.md`.
- **Sửa:** `backend/database/migrations/README.md` (thêm mục 031).

## Kết quả kiểm thử (chạy thật trong phiên)

| Kiểm tra | Kết quả |
| --- | --- |
| 031 ×2 trên DB local | OK cả hai lần. |
| Verify | 7/7 `problem_rows = 0`. |
| Rollback → 031 → verify | OK, 7/7. |
| Bảng giả khác cấu trúc | THROW 53102. |
| Fixture ×2 | OK. |
| `test:reco-sql` | 6/6 đạt, gồm 7 INSERT sai bị CHECK/FK từ chối. |
| Azure | Chỉ `db:check` (`SELECT 1`) và truy vấn chỉ đọc. Không chạy 031, không ghi dữ liệu. |

## Phần thành viên trực tiếp kiểm tra

_(Vũ Huy tự ghi sau khi đọc diff và thử lại: luồng đã kiểm tra, phần chỉnh sửa thêm, quyết định commit. AI không điền thay phần này.)_

## Hạn chế

- 031 chưa áp dụng trên Azure; cần người có quyền DDL.
- Chưa có lịch tự xóa sự kiện cũ hơn 180 ngày.

## Nguồn tham khảo

Microsoft Learn – SQL Server index design guide; Amazon Personalize – interactions dataset. URL trong [research-and-design.md](../../recommendation/research-and-design.md).
