# Danh sách người dùng trong Admin

`GET /api/admin/users?page=1&limit=20` yêu cầu phiên Admin, mỗi trang tối đa 50 tài khoản. Trả `data` gồm `page`, `limit`, `total`, `users`; mỗi dòng có `user_id`, `display_name`, `email`, `phone`, `birth_date`, `gender`, `role`, `status`, `created_at`. Ngày tạo là ngày UTC `YYYY-MM-DD` từ `users.created_at`, cùng dữ liệu API hồ sơ. Không trả mật khẩu băm, token, phiên hoặc ảnh đại diện.

Dữ liệu lấy trực tiếp từ `dbo.users`, cùng nguồn cập nhật hồ sơ; cần schema `users` có các cột hồ sơ đã bàn giao, gồm `birth_date` và `gender`. Không thêm migration hay tự sửa database. Module `js/admin/users.js` tải dữ liệu khi mở mục Người dùng trong shell hiện tại; thay đổi của chủ shell cần đối chiếu khi tích hợp.

`PATCH /api/admin/users/:userId/status` yêu cầu phiên Admin và Origin hợp lệ, nhận duy nhất `{ "status": "locked" }` hoặc `{ "status": "active" }`. Khi khóa, backend cập nhật trạng thái và thu hồi các phiên hiện hành trong cùng transaction; mở khóa không khôi phục phiên đã thu hồi. Tài khoản không tồn tại trả 404. Không đổi mật khẩu hoặc vai trò.

Chưa thử SQL thật trong lượt này; kiểm thử mô phỏng quyền, dữ liệu đầu vào và giao dịch. Việc đổi vai trò chưa được triển khai.

## Bảo vệ tài khoản quản trị — bản sửa review PR #67

Danh sách bổ sung `data.current_user_id` lấy từ phiên, để giao diện vô hiệu hóa thao tác khóa chính Admin đang đăng nhập. Không thay ý nghĩa `total` hoặc thêm chức năng đổi vai trò.

Backend từ chối tự khóa bằng 409 `ADMIN_SELF_LOCK` trước khi gọi model và kiểm tra lại trong transaction. Các cập nhật trạng thái dùng `sys.sp_getapplock` Exclusive/Transaction trên resource `memorialab:admin-user-status`, kiểm tra lại người thao tác còn là Admin active sau khi nhận khóa, giữ ít nhất một Admin active (409 `ADMIN_LAST_ACTIVE`), rồi cập nhật trạng thái/thu hồi phiên. Khi chờ khóa không thành công, transaction rollback; không tiếp tục cập nhật. Không thêm schema hoặc migration cho bản sửa này. Các ca mới dùng DB mock; chưa chạy SQL/Azure để xác minh khóa đồng thời thực tế.

PR có chức năng phản hồi đánh giá và migration riêng `review-admin-reply.sql` (xem admin-reviews.md). Trên Azure, lần đối chiếu ngày 13/12 của Huy ghi nhận `reviews.admin_reply` còn thiếu; không triển khai truy vấn review mới trước khi áp dụng migration này. Chưa xác nhận SQL/R2 thật của phản hồi đánh giá trong lượt sửa.
