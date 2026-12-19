# Viền focus tìm kiếm voucher — 18/12/2026

- Nguyên nhân: input bên trong khung tìm kiếm nhận outline/box-shadow từ CSS focus dùng chung, tạo một khung riêng chỉ quanh phần chữ.
- Tắt outline/box-shadow của riêng input tìm voucher khi focus; chuyển viền màu nhấn và inset shadow sang khung `.av-search:focus-within`, ôm cả ô nhập và icon. Giữ chỉ báo bàn phím cho nút icon và các trường khác.
- Môi trường: Windows, Node.js v26.13.1; JSDOM/API mock, không gọi Azure hoặc ghi dữ liệu thật.
- `node --test backend/tests/admin-vouchers-ui.test.js`: 11/11 đạt, gồm tìm bằng icon và submit. Đã rà độ ưu tiên CSS, `git status`, `git diff`; `git diff --check` đạt.
- Chưa kiểm tra trực quan bằng trình duyệt.

AI hỗ trợ: Codex sửa CSS, chạy kiểm tra và ghi hồ sơ theo yêu cầu người dùng. Thành viên phụ trách rà trước khi nghiệm thu.
