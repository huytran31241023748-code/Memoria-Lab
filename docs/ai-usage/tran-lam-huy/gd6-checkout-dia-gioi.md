# Giai đoạn 6 · Địa giới trên trang thanh toán

- Codex hỗ trợ bỏ ô quận/huyện, nối ô Phường/Xã với API theo tỉnh/thành và khôi phục địa chỉ đã lưu khi tên phường khớp danh mục. Backend kiểm tra phường thuộc đúng tỉnh, lưu mã và tên chính thức theo bộ dữ liệu migration 025.
- Đã kiểm tra giao diện Chrome ở 390, 768 và 1366 px, gồm đổi tỉnh, thử tải lại khi API lỗi, địa chỉ cũ, phí giao hàng và dữ liệu gửi khi đặt đơn. Bộ kiểm thử dự án có 961 bài đạt, không lỗi, 3 bài bỏ qua.
- SQL Server local dùng database thử trong giao dịch hoàn tác. Đã kiểm tra 3.321 đơn vị thuộc 34 tỉnh/thành, lưu mã phường vào đơn và khóa ngoại chặn mã thuộc tỉnh khác.
