# Bố cục thanh công cụ người dùng — 18/12/2026

- Đổi thứ tự markup thành tìm kiếm trước, Tổng tài khoản sau. Hoán đổi hai cột grid để ô tìm kiếm rộng tối đa 520 px ở mép trái, thống kê 240 px ở mép phải.
- Giữ bố cục một cột trên màn nhỏ, cơ chế tìm kiếm và dữ liệu thống kê.
- Môi trường: Windows, Node.js v26.13.1, JSDOM/API mock; không gọi Azure hoặc ghi dữ liệu thật.
- `node --test backend/tests/admin-users-ui.test.js`: 19/19 đạt, gồm tìm kiếm, giữ tổng toàn hệ thống và phân trang. Đã rà `git status`, `git diff`; `git diff --check` đạt.
- Chưa kiểm tra trực quan trên trình duyệt.

AI hỗ trợ: Codex sửa giao diện, chạy kiểm tra và ghi hồ sơ theo yêu cầu người dùng. Thành viên phụ trách rà trước khi nghiệm thu.
