# Kế hoạch bước 5 — Thiết kế và file sản xuất

Phạm vi đã được người dùng cho phép triển khai trực tiếp. Thực hiện trong phiên hiện tại bằng executing-plans/TDD; không nhiều agent, không stage/commit/push, không browser. Base 4c3f9c9; giữ các file local ngoài Git.

## Thiết kế

Khung Admin giữ nguyên. Chỉ gắn js/admin/print.js và css/admin-print.css vào panel print. Dữ liệu từ snapshot order_items và order_item_components; không lấy version mới nhất hoặc tên sản phẩm hiện hành để thay snapshot. SP8 có hai dòng thành phần; thiếu thành phần vẫn hiện lý do khóa. Tách thanh toán/file/sản xuất. Preview và tải print đi qua API Admin; không trả storage key hoặc URL R2.

GET /api/admin/print-jobs cung cấp tìm kiếm/lọc/phân trang; GET /api/admin/orders/:orderId/print/detail?item_id=...&component_no=... cung cấp chi tiết và lịch sử thật; /print/preview trả preview; /print hiện có trả PNG attachment của đúng dòng/thành phần. Thiếu item_id hoặc chọn thành phần không khớp thì từ chối. Kiểm tra Admin/paid/chưa hủy/snapshot/owner/file metadata trước đọc R2. SP7 khóa print vì chưa có công đoạn ghép/xác nhận QR trên PNG. Không nối bắt đầu sản xuất/retry vì transitionOrder còn NOT_IMPLEMENTED và không có pipeline tạo lại file; không thay module của chủ khác.

Figma không đọc được bằng công cụ; dùng ảnh người dùng cung cấp. SQL local đã xác minh đúng instance/DB nhưng hiện chưa có orders hoặc files purpose=print. Đã hỏi cách cung cấp fixture local/PNG test; tiếp tục phần độc lập, không ghi R2 production hoặc dùng studio_asset giả làm file print.

## Thực hiện và bằng chứng

- [x] Test service/route: quyền, chọn snapshot và SP8, điều kiện khóa, stream PNG và lỗi metadata.
- [x] Model/validator/service/controller trong lớp Admin; giữ API danh sách Orders và luồng tải khách.
- [x] UI danh sách, summary/tabs/tìm kiếm/lọc, quick view, chi tiết, download, tải/rỗng/lỗi/403; CSS scope print.
- [x] Test jsdom: chỉ tải khi mở print; race; đúng item/component; lỗi/tìm rỗng; header và panel khác không đổi.
- [x] SQL/API/R2 local thật: người dùng cho phép fixture và xác nhận bucket thử; 1 ca SQL rollback và 10 nhóm API thật đạt. Tập trung 57/57; kiểm tra cuối check/build/diff, không chạy toàn suite.
- [x] Bàn giao/AI log/mã đơn/phụ thuộc đã ghi; server mới 3114 chạy, chờ người dùng tự nghiệm thu UI.

Quyết định dữ liệu: người dùng chọn cho phép tạo bộ thử riêng trong DB Assets và PNG mẫu trên bucket R2 test, xác nhận không production. Tạo 7 đơn/8 job/10 object riêng; 2 tài khoản QA có mật khẩu ngẫu nhiên đúng chính sách để thử auth thật rồi logout/khóa. Giữ object và dữ liệu mẫu cho nghiệm thu, không xóa snapshot hoặc sửa các dữ liệu Assets đã có. Credentials chỉ nằm TEMP, bằng chứng JSON công khai chỉ có mã/ID/hash/kích thước và kết quả.

## Rà lại 13/12/2026 — quyết định hiện hành

Phần /print attachment và57ca/10nhóm ở trên là lịch sử trước rà. Hiện workspace tách model/service/controller, giữ print-access/print-file.model đúng HEAD. Chỉ tải qua raw print-files của PR49; không backend trùng hoặc fallback. main/local chưa có API nên tải sản xuất BLOCKED. 67test tập trung và1SQL rollback đạt; preview và object R2 được kiểm tra riêng, không là API download. SP7 chưa có PNG tải về với QR đúng.

- [x] Fetch/đối chiếu main và PR49; mô phỏng merge-file bằng bản sao tạm.
- [x] Rà scope/secret/danh sách đề xuất, không stage.
- [ ] Người dùng nghiệm thu UI.
- [ ] Sau duyệt: commit #print, đồng bộ main trên nhánh tích hợp, xử lý xung đột/kiểm thử chung; một PR cuối.
- [ ] Chủ module tích hợp PR49/migration/QR và thử thật trước khi kết luận tải/QR đạt.
