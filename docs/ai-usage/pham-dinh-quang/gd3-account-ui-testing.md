# GĐ3 — Cập nhật giao diện tài khoản

- Công cụ: Codex. Hỗ trợ chỉnh màu, khoảng cách và trạng thái hover theo ảnh mẫu cho khu vực tài khoản và đơn hàng.
- Kiểm thử các luồng tài khoản, đơn hàng bằng dữ liệu giả lập. Preview dùng máy chủ local và hai đơn hàng mẫu, không ghi vào database nhóm.
- Cần đối chiếu trực quan thêm trên trình duyệt và thiết bị di động trước khi nghiệm thu.
- Bổ sung nút đóng thông báo lỗi Wishlist và xóa thông báo khi tải lại thành công. Preview local có danh sách yêu thích mẫu.
- Đổi lựa chọn giới tính sang radio, giữ lựa chọn để trống trong chỉnh sửa hồ sơ.
- Trang trí sổ địa chỉ theo mẫu Giáng sinh bằng tài nguyên sẵn có trong repo, có điều chỉnh kích thước cho điện thoại.
- Đồng bộ dây trang trí phía trên các mục cùng cấp trong trang tài khoản.
- Codex hỗ trợ cảnh báo từng trường đổi mật khẩu khi rời ô và đối chiếu xác nhận ngay khi nhập. Kiểm thử DOM trên biểu mẫu Customer và Admin, API đổi mật khẩu được mô phỏng.
- Codex hỗ trợ dùng chung danh mục phường/xã với checkout, tìm không dấu, cảnh báo khi không khớp, kiểm tra mã theo tỉnh, sửa lỗi lặp số nhà và viết migration 030. Đã thử DOM, Chrome với API mô phỏng và SQL riêng có hoàn tác. Chưa chạy Azure.
