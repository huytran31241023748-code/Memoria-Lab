# Kiểm tra bộ lọc đơn hàng Admin — 18/12/2026

- Phạm vi: bỏ nút Tìm kiếm; hàng đầu trên desktop gồm ô từ khóa co giãn và hai ô trạng thái ở mép phải. Giữ quy tắc responsive hiện có.
- Từ khóa tự lọc sau khi ngừng gõ 300 ms. Đổi trạng thái, ngày hoặc đặt lại sẽ hủy lượt tìm từ khóa đang chờ.
- Môi trường: Windows PowerShell, Node.js v26.13.1; API giả lập, DOM qua JSDOM.
- `node --test backend/tests/admin-orders.test.js`: 14/14 đạt, bao gồm bộ lọc, phân trang, quyền truy cập và phản hồi cũ.
- Kiểm tra JSDOM bổ sung chạy trực tiếp: không còn nút submit; hai lần nhập liên tiếp chỉ gọi một lượt tìm với từ khóa cuối; đặt lại hủy timer và xóa từ khóa. Tất cả đạt.
- `npm.cmd run check`: đạt (644 tệp JavaScript, 1451 liên kết). Đã rà `git status`, `git diff`; `git diff --check` không có lỗi.
- Chưa kiểm tra trực quan trên trình duyệt hoặc gọi API với SQL thật.

AI hỗ trợ: Codex sửa `js/admin/orders.js`, `css/admin-orders.css`, chạy kiểm tra và ghi tài liệu theo yêu cầu người dùng. Thành viên phụ trách cần rà giao diện trước khi nghiệm thu.
