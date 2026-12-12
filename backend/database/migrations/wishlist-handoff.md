# Bàn giao SQL Wishlist

- Script: `backend/database/migrations/wishlist-items.sql`; chạy sau `backend/database/create-tables.sql` khi `dbo.users` và `dbo.products` đã sẵn sàng. Tạo `dbo.wishlist_items` với khóa chính `(user_id, product_id)`, thời điểm lưu và hai khóa ngoại. Không có seed hay thay đổi dữ liệu cũ.
- Chạy lại được khi bảng và các ràng buộc tên script tạo còn nguyên; dừng nếu thiếu cột/khóa để người phụ trách rà. Không gọi script từ start/build/API.
- Chủ module cần thử script hai lần trên SQL Server riêng, thử hai Customer lưu/bỏ cùng một sản phẩm, thêm lặp không trùng, sản phẩm không tồn tại hoặc ngừng bán, sai vai trò và đổi phiên. Chưa chạy script trên SQL Server; kết quả hiện có chỉ là test mô phỏng.
- Huy kiểm tra tương thích schema/thứ tự và áp dụng trên Azure theo quy trình, sau đó công bố version trước khi tích hợp thật. Không tự tạo bảng bằng tài khoản app Azure.
- API `GET /api/wishlist` trả mã sản phẩm của chủ phiên; `PUT` và `DELETE /api/wishlist/:productId` yêu cầu Customer và kiểm tra Origin. Không nhận user_id từ trình duyệt. SQL phải sẵn sàng cho danh sách theo tài khoản. Khách chưa đăng nhập lưu yêu thích trên trình duyệt, không gọi các API này.
- Hợp đồng trang sản phẩm của Kim Anh giữ nguyên: dùng `createProductCard` để dựng thẻ, gắn tim trên ảnh; cần đối chiếu lại khi tích hợp PR của Kim Anh.

**Cập nhật tích hợp 12/12/2026 (Huy):** script đã chạy hai lượt thành công trên SQL Server local riêng và đã áp dụng Azure `MemoriaLab_Dev`; SELECT sys.tables xác nhận dbo.wishlist_items tồn tại. Không cần chạy lại Azure. Chưa xác nhận kiểm thử ghi/đọc API thật với hai Customer. Xem [trạng thái migration](README.md).
