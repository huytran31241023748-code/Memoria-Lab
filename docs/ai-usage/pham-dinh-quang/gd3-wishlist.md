# GĐ3 — Danh sách sản phẩm yêu thích

- Công cụ: OpenAI Codex.
- Yêu cầu: nút tim trên ảnh và danh sách yêu thích theo tài khoản, bộ lọc, xác nhận trước khi bỏ; khách chưa đăng nhập tiếp tục lưu sau đăng nhập.
- AI hỗ trợ: script SQL, API kiểm tra quyền Customer, giao diện tim và danh sách dùng lại thẻ sản phẩm, luồng đăng nhập và test mô phỏng.
- Kiểm thử: bộ kiểm thử Wishlist riêng đạt 8 ca; `npm test` đạt 508, 0 lỗi, bỏ qua 4 và còn 2 TODO. `npm run check` đạt. Kết nối SQL riêng bằng tài khoản ứng dụng thành công nhưng tài khoản không có quyền tạo bảng.
- Giới hạn: script chưa chạy SQL Server; chưa kiểm thử đầu cuối trên Azure, chưa kiểm tra trực quan trên điện thoại hoặc tích hợp với PR khác.

- Rà bổ sung: sửa xác nhận lưu yêu thích sau đăng nhập để chỉ hiện đã lưu khi API trả đúng mã sản phẩm và trạng thái; thêm ca phản hồi lỗi. Chạy nhóm 38 ca mô phỏng Wishlist, Review và Admin: 38 đạt. Đã xem Wishlist ở 390 px; chưa kiểm thử SQL thật hoặc tích hợp PR.
