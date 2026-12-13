# Bản Admin chuẩn bị commit sạch — 13/12/2026

**Cập nhật review PR #69:** đã đồng bộ main 5ff4833 và giữ liên kết ảnh nguồn/sticker; trạng thái phụ thuộc, migration và bằng chứng mới ở [bàn giao review](gd3-admin-pr69-review.md). Các mốc bên dưới giữ lịch sử chuẩn bị.

## Nền và phạm vi

Worktree chuẩn bị: D:\Temp\Memoria-Lab-admin-commit-ready, detached HEAD a42e977e8b8f2a80a8564bfa68f6aaed24dd18bd. Workspace chính và bản nghiệm thu cổng 3119 được giữ nguyên. Giữ lịch sử Tài nguyên 4c3f9c9, #print b6bc440 và Voucher 6edc14d.

Main đọc lại qua GitHub vẫn là ccaac2cf1e16a166409047e5d310d88aa3dc7ff9. PR #49, #65 và #67 còn mở, chưa merge. Bản sạch không nhận source, migration, test nền, fixture hoặc cấu hình của các PR đó. Không có migration mới thuộc phần sửa UI/SP7/chi tiết đơn của đợt này; các migration đã có trong lịch sử được giữ nguyên.

## Giao diện cuối đã giữ

- Sidebar: Voucher ở Bán hàng, giữ #vouchers; Danh mục sản phẩm có Danh mục / Sản phẩm / Sản phẩm khuyến mãi; Khách hàng có Người dùng / Đánh giá. Bỏ breadcrumb, nhóm menu màu badge Voucher đang hoạt động.
- Tiêu đề dùng cùng font Playfair, cỡ chữ, màu và vị trí như Voucher; Đơn hàng và Tài nguyên chỉ viết hoa đầu. Giữ thống kê Tài nguyên gọn và cách mô tả; Tổng tài khoản cùng hàng với search, chữ/số cùng baseline, số dịch trái; icon search mép phải và không có nút xóa riêng.
- Voucher: nhãn trang, các nút/header đậm theo tiêu đề, tìm bằng icon/Enter. Đánh giá: danh sách/chi tiết cân chiều cao, reset dạng viên thuốc; phản hồi và ẩn/hiện riêng. Thanh toán: chi tiết dạng thẻ; Vận chuyển giữ hai nút gọn có khoảng cách.
- #print: SP7 giữ bought snapshot / QR / quyền / paid / đơn hủy; match order_item_id + component_no và tải theo file_id. Giữ nút Start/retry khóa. Xem nhanh chỉ dùng nút Đóng phía dưới; mobile có khoảng cách giữa nội dung và nút.
- Chi tiết Đơn hàng dùng GET /api/admin/orders/:orderId dưới guard Admin; Customer route và quyền sở hữu không thay đổi.

## Hai phần chờ nền, giữ delta riêng

Dashboard dùng PR #65 tại 318cbf82e18e5dd8e713fa2681e43e722ed3bafa. Phần sửa tiếp gồm 8 KPI, các biểu đồ theo KPI, donut và hai Grid riêng: hàng chính 2:1, hàng dưới 1:1, stretch từng cặp, mỗi hàng cao theo nội dung, <=1000px một cột. Cần xử lý: chữ 16px (mobile14px), các hàng giãn đều và dời nhóm xuống bằng margin-top32px. Bản sạch chưa có implementation Dashboard của PR65 nên giữ placeholder; không được coi trang này là Dashboard nghiệm thu đầy đủ.

Backend Users cần PR #67 tại 5a061bb6192d8b57b786d66c3a8592d6387ffd6e, rồi delta tìm kiếm q theo mã/tên/email/phone, SQL tham số hóa, cùng predicate trước phân trang, total_all độc lập. UI Users trong bản sạch đã giữ đầy đủ, nhưng API Users của nền a42e977 chưa có route. Không hạ kiểm tra total_all để giả hỗ trợ tìm kiếm.

Hai patch chỉ chứa phần sửa tiếp, lưu ngoài repo tại D:\Temp\Memoria-Lab-admin-commit-preparation\patches:

- admin-dashboard-after-pr65.patch: js/admin/dashboard.js, css/admin.css và backend/tests/admin-dashboard-frontend.test.js. Khi ghép CSS, giữ CSS shell của bản sạch và đưa CSS Dashboard nền PR65 sau nó theo blob before trong hồ sơ chuẩn bị. Không chép đè nguyên admin.css của một phía.
- admin-users-search-after-pr67.patch: model/service/validator Users, hunk cập nhật test list và hai test search. Giữ nguyên nghiệp vụ khóa/thu hồi phiên nền PR67.

Đã có worktree kiểm chứng riêng D:\Temp\Memoria-Lab-admin-commit-dependency-test: nhận phần sạch + đúng source phụ thuộc + áp hai patch với git apply --check trước. Không commit hoặc chạy migration/seed trong worktree thử này.

## Các phụ thuộc chạy đầy đủ

| Phần | Phải có trước | Giới hạn bản sạch |
| --- | --- | --- |
| SP7/PNG/SP8 | PR49 07879035cc6b1e924d56c09e85bd1e2b7f185eaa, schema print-files và PNG QR đã tạo | Workspace đọc được; xác nhận file qua endpoint còn thiếu thì UI khóa tải đúng lý do |
| Dashboard | PR65 + delta Dashboard nêu trên | API nền trả 501, placeholder UI |
| Reviews ảnh/phản hồi | PR67 + review-admin-reply.sql và schema review-images hiện hành | UI đầy đủ; route ảnh/reply chưa có thì hiện lỗi, không báo đã lưu giả |
| Users/tìm kiếm | PR67 + delta Users/search nêu trên | API route còn thiếu; hiện lỗi tải và retry |
| Danh mục / Sản phẩm khuyến mãi | Chưa có nghiệp vụ được giao | Placeholder Chức năng đang được hoàn thiện |
| Bắt đầu sản xuất / retry | Chờ API và quy trình xử lý file | Vẫn khóa; không bật worker để giả lập |

## URL nghiệm thu và bằng chứng

URL cuối dùng một phiên Admin: http://127.0.0.1:3119/admin.html#dashboard. Đây là môi trường tích hợp có phụ thuộc, không phải runtime chỉ từ HEAD bản sạch. Không thay cấu hình, credential hoặc restart server 3119 trong đợt chuẩn bị.

Bằng chứng cuối đã chọn: [verification.json](../kiem-thu/bang-chung/admin-integration-final/verification.json), [Dashboard desktop](../kiem-thu/bang-chung/admin-integration-final/dashboard-desktop-final.png), [Dashboard iPad](../kiem-thu/bang-chung/admin-integration-final/dashboard-ipad-final.png), [Đánh giá](../kiem-thu/bang-chung/admin-integration-final/reviews-desktop-final.png), [Người dùng](../kiem-thu/bang-chung/admin-integration-final/users-desktop-final.png), [Voucher](../kiem-thu/bang-chung/admin-integration-final/voucher-desktop-final.png). Ảnh và số liệu dùng dữ liệu tổng hợp QA; không phải khách/tiền production. Không nhận các ảnh Dashboard trước khi đổi hai Grid làm bằng chứng cuối.

Lỗi GET Dashboard 500 đã tái diễn khi rà bản cuối. Wrapper quan sát trên server kiểm chứng riêng3131 đã ghi mssql ETIMEOUT tại readDashboardMetrics/calculateDashboard: request vượt timeout15000ms (thực đo khoảng18,9giây). Đây là nguyên nhân trực tiếp đã xác nhận; chưa xác định vì sao SQL chậm (tải máy, khóa hoặc kế hoạch truy vấn). Không sửa source/timeout của PR65 hoặc server3119. Giữ report lỗi đầu và report mới; 8lần Dashboard gọi tuần tự sau đó đều200, độ trễ0,8–11,2giây; browser12kiểm tra/5viewport đạt. API khác cũng có một số503/500 gián đoạn trong lượt đầu; xem hồ sơ retest và không tính chúng là đạt giả.

## Kiểm tra và commit

Kết quả chạy cuối, danh sách đường dẫn theo từng commit và hash bảo toàn được ghi trong hồ sơ ngoài repo D:\Temp\Memoria-Lab-admin-commit-preparation. Index bản sạch để rỗng. Không add cả worktree; dùng danh sách đường dẫn đã rà. File dùng chung admin.html / css/admin.css / hai CSV gom vào commit tích hợp UI để tránh commit trung gian thiếu panel/style/test. Hunk Admin getOrder trong admin.routes.js đi cùng js/admin/orders.js và test chi tiết đơn.

Không đưa .qa, .env, credential, DB dump, config/manifest QA, browser profile, log hay ảnh nháp vào Git. Bộ source chỉ có test opt-in chính thức; chúng không tự đọc env hay chạy migration/seed.


Kết quả cuối trên bản sạch (Node24.24.0): npm test752ca,746pass,0fail,4skip,2TODO có sẵn; check571JS/1072liên kết; build369file; diff/cached-check đạt, index rỗng. Test delta có nền phụ thuộc61/61đạt. Kết quả API cuối và danh sách file đầy đủ nằm trong hồ sơ chuẩn bị ngoài repo; không dùng testmock để thay kết luận SQL/R2.

Lượt API cuối sau ghi nhận timeout: bản sạch3130 đạt12kiểm tra (gồm Dashboard501/Users404/print-files404 đúng phụ thuộc còn thiếu); bản có phụ thuộc3131 đạt16kiểm tra; bản nghiệm thu3119 đạt16kiểm tra. Hai server kiểm chứng3130/3131 đã dừng sau thử, bản3119 vẫn PID21372. Không có thay đổi SQL/schema/fixture/R2 trong đợt chuẩn bị.
