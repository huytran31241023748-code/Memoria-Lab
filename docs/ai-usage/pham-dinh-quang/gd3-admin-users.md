# GĐ3 — Người dùng trong Admin

- Công cụ: Codex. Hỗ trợ nối danh sách tài khoản từ bảng `users` vào vùng Người dùng trong khung Admin, giới hạn API cho phiên Admin và phân trang.
- Đã chạy kiểm thử mô phỏng API và khung Admin: 15 ca đạt. Chưa kiểm thử dữ liệu SQL thật hoặc giao diện tích hợp với Figma.
- Chưa triển khai thay đổi vai trò. Dữ liệu ảnh đại diện vẫn dùng luồng riêng, chưa hiển thị trong danh sách.
- Bổ sung ngày tạo tài khoản tại hồ sơ và danh sách Admin, lấy từ `users.created_at`. Chạy 30 ca mô phỏng hồ sơ, phiên và Admin: 30 đạt; chưa kiểm thử SQL thật.
- Bổ sung khóa/mở khóa, thu hồi phiên khi khóa và kiểm tra quyền/Origin. Chạy 16 ca mô phỏng Admin và phiên: 16 đạt; chưa kiểm thử transaction trên SQL thật.
