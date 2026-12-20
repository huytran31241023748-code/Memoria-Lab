# Icon tìm kiếm công việc sản xuất — 18/12/2026

- Bỏ nút tìm kiếm dạng chữ bên ngoài; đổi biểu mẫu thành một khung có input bên trái và nút submit kính lúp ở mép phải.
- Icon có tên truy cập, tooltip, focus/hover. Giữ endpoint, từ khóa, thao tác Enter và xử lý về trang 1 khi tìm kiếm; giữ kiểu nút quay lại hiện có.
- Môi trường: Windows, Node.js v26.13.1, JSDOM/API mock; không ghi dữ liệu thật.
- `node --test backend/tests/admin-print-ui.test.js`: 7/7 đạt. JSDOM bổ sung đạt: không còn nút chữ, icon sau input, click gửi từ khóa đã trim ở trang 1, tìm rỗng xóa điều kiện từ khóa. Đã rà `git status`, `git diff`; `git diff --check` đạt.
- Chưa kiểm tra trực quan trên trình duyệt.

AI hỗ trợ: Codex sửa giao diện, chạy kiểm tra và ghi hồ sơ theo yêu cầu người dùng. Thành viên phụ trách rà trước khi nghiệm thu.

## Viền focus trùng khung tìm kiếm

- Tắt outline/box-shadow riêng của input khi focus; dùng `:focus-within` đổi màu viền ngoài và thêm inset shadow 1px cho cả khung, gồm icon.
- Giữ chỉ báo focus của nút icon và chức năng tìm kiếm. Đối chiếu độ ưu tiên CSS với focus dùng chung; `git diff --check` đạt. Chưa kiểm tra trực quan trên trình duyệt.
