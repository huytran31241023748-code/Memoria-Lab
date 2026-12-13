# Kiểm thử sửa Dashboard PR #65 — 13/12/2026

Nhánh feature/admin-dashboard-gd3, merge local 605b6b7; origin/main 5ff4833 đã chứa PR #49 c0bfb13. Các thay đổi sửa PR chưa commit/chưa push.

## Phạm vi và môi trường

Node 24.24.0; SQL Server local PhuCuong\SQLEXPRESS02; database riêng MemoriaLab_CuongGD3_AdminDashboard. Đã có cột print_file_id/print_file_status của 015, lease 019 và ràng buộc quyền sở hữu 021/017. Không truy cập Azure. Chỉ phiên Admin được giả lập khi thử HTTP; truy vấn SQL, model, API và renderer DOM dùng mã thật.

## Kết quả

| Lệnh/kiểm tra | Kết quả |
| --- | --- |
| node --env-file=backend/.env.auth-local --test --test-concurrency=1 backend/tests/admin-dashboard-local.integration.js | 2 pass, 0 fail; đủ ma trận SQL và đối chiếu HTTP/DOM cùng fixture |
| node --test backend/tests/admin-dashboard-frontend.test.js | 8 pass, 0 fail; có nhãn mới/cũ, aria-label, link #print |
| npm test | 634 pass, 0 fail, 4 skip, 2 TODO; toàn repo có 640 ca |
| npm run check | Đạt: 556 JavaScript; 1060 liên kết; 369 tệp có trách nhiệm; 48 dòng thành viên/giai đoạn; 230 mục báo cáo |
| npm run build | Đạt: 373 file public |
| git diff --check | Đạt |

Hai TODO có sẵn trong studio-workflow.test.js: “cart accepts Cart-ready designs from all four supported products” và “cart rejects drafts with CART_DESIGN_NOT_READY”. Chúng vẫn in lỗi DB_NOT_CONFIGURED khi chạy nhưng tổng suite fail=0, todo=2; không sửa phần Studio/Cart ngoài phạm vi.

Trước sửa, test nhãn trả Đã duyệt thay vì Chờ sản xuất; ca SQL SP7 có file thiết kế ready nhưng chưa có QR trả 4 đơn thiếu thay vì 5. Sau sửa, ma trận SQL đạt; cùng fixture SP7 failed chưa có file qua SQL/API/DOM khớp **1 dòng lỗi, 5 đơn thiếu** (baseline 4 + fixture 1). approved hiển thị Chờ sản xuất.

Ma trận gồm SP7 thiếu QR dù file gốc ready; pending/processing/failed; QR hợp lệ; sai chủ/purpose; file chưa ready/đã xóa; lỗi cả hai nguồn; một đơn hai dòng thiếu/lỗi; unpaid; cancelled; SP8 thiếu một thành phần/đủ hai/hai file lỗi. File lỗi mồ côi không làm tăng chỉ số dòng đơn. Ghi nhận rõ trường hợp SP7 failed còn được đếm khi file đã xóa, vì lỗi tạo vẫn nằm trên dòng đơn.

Fixture SQL yêu cầu transaction và đúng database, từ chối Azure. Ca SQL rollback; ca API/DOM commit fixture độc lập để kết nối API đọc thật rồi dọn theo ID trong finally. Không đổi dữ liệu đơn cũ. Chưa kiểm tra trình duyệt thật, Azure/Vercel hoặc tạo QR trên R2; lượt này kiểm tra công thức dữ liệu và kết xuất DOM. DB baseline dùng CK_files_1…7 nên 022 báo thiếu CK_files_status; không sửa/bỏ ràng buộc để ép chạy. Truy vấn Dashboard đã được thử với schema cần thiết từ 015; không tuyên bố toàn bộ hạ tầng PR #49 sẵn sàng.

Xem [bàn giao](../ban-giao/gd3-admin-dashboard.md) và [API](../api/README.md).

Bằng chứng tổng hợp: [kết quả JSON](bang-chung/admin-dashboard-pr65-2026-12-13.json). Kiểm tra sau bộ thử không còn order/file mang prefix fixture PR65.

## Dashboard phân tích PR #69

- Node 24.24.0. 124 ca Admin/Dashboard/Orders, gồm validator, service, phân quyền, refresh lỗi, kỳ trước, CSV, DOM và modal. DB QA là SQL Server Express riêng trên máy local. Không chạy browser automation.
- Batch SQL 7 ngày và 30 ngày đo một lần mỗi khoảng trước/sau bằng đồng hồ SQL Server. Lần lượt 292 → 720 ms và 308 → 366 ms. Bộ dữ liệu nhỏ, chưa đo đồng thời hay trên Azure.
- HTTP 401 khi thiếu phiên Admin. Trên phiên QA, HTTP 200 cho hai kỳ. Tuần 07–13/12 có 6 đơn chưa hủy, 5 đánh giá hiển thị, 0 lượt voucher. SQL độc lập khớp với API. Kiểm tra DOM dùng API thật thấy 8 KPI, 5 đơn gần đây, 56 ô khung giờ và 5 nhóm sao.
- SELECT trên bộ VALUES đọc qua SQL Express kiểm tra dữ liệu biên lúc 17:00 UTC ngày Chủ nhật. Ô thứ Hai 0–2h có 2 đơn. Sau khi loại lượt đã hoàn, đơn hủy và lượt ngoài kỳ, còn 1 lượt giảm 55 VND, 3 lượt tích lũy đang giữ hoặc đã dùng. Điều kiện hiển thị và thời gian giữ lại 1 đánh giá 5 sao.
- Bộ duyệt tự động chặn lệnh npm test toàn repo và test tạo fixture SQL bằng INSERT, kể cả khi dự kiến rollback. Đã chạy các suite liên quan và SELECT thay thế. Đánh giá chưa phản hồi chờ hợp đồng PR #67. Bố cục Dashboard mới chờ kiểm tra trực tiếp ở 1440/1366, 1024/768 và 390/375 px.
