# Giai đoạn 3 · Trang Liên hệ

- Công cụ hỗ trợ gồm Codex, trình duyệt và ImageGen. Đầu vào gồm Figma của nhóm, ảnh tham chiếu và bộ họa tiết Giáng sinh đã dùng cho trang kỷ niệm.
- AI hỗ trợ triển khai giao diện responsive, tạo ảnh banner, bố trí lại khối hỗ trợ theo Figma và thêm hiệu ứng rê chuột, cuộn, tuyết rơi, dây đèn và chuông Noel.
- AI hỗ trợ triển khai form gửi yêu cầu và mục Liên hệ trong Admin. Form kiểm tra dữ liệu, chống tạo trùng khi gửi lại và chỉ hiện phong thư sau khi nhận mã yêu cầu đã lưu. Admin có thể xem, lọc, đánh dấu đã xử lý và mở lại yêu cầu.
- Đã kiểm tra giao diện trên laptop, tablet và điện thoại. Đã gửi thử qua trình duyệt và đối chiếu mã yêu cầu trong SQL Server local riêng. Kiểm tra phản hồi khi gửi lỗi, quyền truy cập Admin và thay đổi trạng thái trong môi trường thử.
- Giới hạn: migration `013-contact-messages.sql` đã thử trên SQL Server local và chưa áp dụng lên Azure SQL. Chưa kiểm thử tính năng trên bản triển khai chung.
