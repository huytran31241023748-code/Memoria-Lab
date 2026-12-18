# Nhãn bộ lọc vận chuyển Admin — 18/12/2026

- Đổi lựa chọn rỗng “Tất cả” thành “Trạng thái giao”; vẫn có nghĩa không giới hạn trạng thái.
- Chuyển hướng dẫn tìm mã đơn, mã vận đơn hoặc số điện thoại thành placeholder mờ, tự ẩn khi nhập. Ô từ khóa rộng tối đa 400 px, co theo chiều rộng khả dụng.
- Bỏ nhãn phía trên hai ô, giữ `aria-label`. Giữ nút Lọc, quy tắc kiểm tra từ khóa và hợp đồng API.
- Môi trường: Windows, Node.js v26.13.1, JSDOM/API mock; không gọi SQL/Azure hoặc ghi dữ liệu thật.
- `node --test backend/tests/admin-payments-shipping-ui.test.js backend/tests/admin-payments-shipping-mount.test.js`: 25/25 đạt. Đã rà `git status`, `git diff`; `git diff --check` đạt.
- Chưa kiểm tra trực quan trên trình duyệt.

AI hỗ trợ: Codex sửa giao diện, chạy kiểm tra và ghi hồ sơ theo yêu cầu người dùng. Thành viên phụ trách rà trước khi nghiệm thu.
