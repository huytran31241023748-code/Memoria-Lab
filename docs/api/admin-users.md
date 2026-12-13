# Admin — Người dùng

Hợp đồng đích: cần nền PR67 và delta tìm kiếm sau PR67. Các route/model nền này được giữ ngoài diff bản sạch a42e977; URL nghiệm thu đủ API là cổng3119. Không suy rằng chỉ checkout bản sạch đã có API Users.

GET `/api/admin/users?page=1&limit=20&q=ND003` yêu cầu phiên Admin. `q` tùy chọn, chuỗi tối đa200ký tự, trim hai đầu; rỗng/không gửi giữ danh sách hiện có. Phân trang page>=1, limit1–50 (mặc định20), thứ tự created_at DESC/user_id DESC.

Tìm chuỗi con theo mã hiển thị ND001… (user_id đệm tối thiểu3chữ số), họ tên, email hoặc số điện thoại. So khớp không phân biệt hoa/thường/dấu theo Latin1_General_100_CI_AI; số điện thoại khớp chuỗi đang lưu, không tự chuẩn hóa ký tự phân cách. SQL bind @q NVARCHAR(200), CHARINDEX coi %, _ và [ là ký tự thường; không ghép giá trị q vào câu SQL. Cùng predicate dùng cho COUNT và danh sách trước OFFSET/FETCH.

Response giữ `{success:true,data:{page,limit,total,users}}` và thêm `data.total_all`:

- `total`: số tài khoản khớp q, dùng cho phân trang.
- `total_all`: tổng tài khoản toàn hệ thống, không phụ thuộc q; dùng thẻ Tổng tài khoản.
- `users`: các trường user_id, display_name, email, phone, role, status, created_at (YYYY-MM-DD), birth_date, gender; không password/hash/token/session.

Khi q rỗng, total=total_all; khi không khớp, total=0/users=[] nhưng total_all vẫn là tổng hệ thống. q sai kiểu/quá dài trả400 USERS_SEARCH_INVALID; phân trang sai400 USERS_PAGINATION_INVALID; Guest401/Customer403.

PATCH `/api/admin/users/:userId/status` với `{status:"active"}` hoặc `{status:"locked"}` giữ hợp đồng nền PR67: Admin+Origin tin cậy; chỉ nhận status, không sửa vai trò/thông tin khác. Khóa cập nhật trạng thái và thu hồi auth_sessions trong cùng transaction; mở khóa không phục hồi phiên đã thu hồi. Response `{success:true,data:{user_id,status}}`.

UI chờ300ms sau lần nhập cuối, hủy/bỏ phản hồi cũ, về trang1 khi đổi q. Kính lúp hoặc Enter áp dụng ngay, hủy lượt debounce đang chờ; xóa nội dung ô rồi áp dụng sẽ trả danh sách đầy đủ. Không có nút Xóa từ khóa riêng. Lọc luôn ở API, không lọc20bản ghi đang hiển thị. Không có thêm aggregate theo vai trò hoặc chức năng tạo/sửa tài khoản.

Không migration mới cho tìm kiếm. Nền Users của PR67 cần schema auth/profile hiện hành (gồm birth_date/gender); không tự tạo schema từ request/start. Bằng chứng local và giới hạn môi trường: [bàn giao](../ban-giao/gd3-admin-users.md).

## Tương thích và phụ thuộc sau review PR #69

#67 còn mở, patch tìm kiếm chỉ được thử trong worktree tích hợp. UI chỉ bật q sau phản hồi có total_all hợp lệ; API cũ thiếu total_all vẫn hiện danh sách/phân trang và tổng từ total, khóa search và không gửi q. Phản hồi malformed bị từ chối; backend chưa có route thì UI hiện lỗi/thử lại. Tổng độc lập từ total_all và tìm kiếm toàn danh sách chỉ được xác nhận trên #67 + patch, không tuyên bố có trên main. Xem [review PR69](../ban-giao/gd3-admin-pr69-review.md).
# Danh sách người dùng trong Admin

`GET /api/admin/users?page=1&limit=20` yêu cầu phiên Admin, mỗi trang tối đa 50 tài khoản. Trả `data` gồm `page`, `limit`, `total`, `users`; mỗi dòng có `user_id`, `display_name`, `email`, `phone`, `birth_date`, `gender`, `role`, `status`, `created_at`. Ngày tạo là ngày UTC `YYYY-MM-DD` từ `users.created_at`, cùng dữ liệu API hồ sơ. Không trả mật khẩu băm, token, phiên hoặc ảnh đại diện.

Dữ liệu lấy trực tiếp từ `dbo.users`, cùng nguồn cập nhật hồ sơ; cần schema `users` có các cột hồ sơ đã bàn giao, gồm `birth_date` và `gender`. Không thêm migration hay tự sửa database. Module `js/admin/users.js` tải dữ liệu khi mở mục Người dùng trong shell hiện tại; thay đổi của chủ shell cần đối chiếu khi tích hợp.

`PATCH /api/admin/users/:userId/status` yêu cầu phiên Admin và Origin hợp lệ, nhận duy nhất `{ "status": "locked" }` hoặc `{ "status": "active" }`. Khi khóa, backend cập nhật trạng thái và thu hồi các phiên hiện hành trong cùng transaction; mở khóa không khôi phục phiên đã thu hồi. Tài khoản không tồn tại trả 404. Không đổi mật khẩu hoặc vai trò.

Chưa thử SQL thật trong lượt này; kiểm thử mô phỏng quyền, dữ liệu đầu vào và giao dịch. Việc đổi vai trò chưa được triển khai.

## Bảo vệ tài khoản quản trị — bản sửa review PR #67

Danh sách bổ sung `data.current_user_id` lấy từ phiên, để giao diện vô hiệu hóa thao tác khóa chính Admin đang đăng nhập. Không thay ý nghĩa `total` hoặc thêm chức năng đổi vai trò.

Backend từ chối tự khóa bằng 409 `ADMIN_SELF_LOCK` trước khi gọi model và kiểm tra lại trong transaction. Các cập nhật trạng thái dùng `sys.sp_getapplock` Exclusive/Transaction trên resource `memorialab:admin-user-status`, kiểm tra lại người thao tác còn là Admin active sau khi nhận khóa, giữ ít nhất một Admin active (409 `ADMIN_LAST_ACTIVE`), rồi cập nhật trạng thái/thu hồi phiên. Khi chờ khóa không thành công, transaction rollback; không tiếp tục cập nhật. Không thêm schema hoặc migration cho bản sửa này. Các ca mới dùng DB mock; chưa chạy SQL/Azure để xác minh khóa đồng thời thực tế.

PR có chức năng phản hồi đánh giá và migration riêng `review-admin-reply.sql` (xem admin-reviews.md). Trên Azure, lần đối chiếu ngày 13/12 của Huy ghi nhận `reviews.admin_reply` còn thiếu; không triển khai truy vấn review mới trước khi áp dụng migration này. Chưa xác nhận SQL/R2 thật của phản hồi đánh giá trong lượt sửa.

### Tìm kiếm sau tích hợp PR #69

GET /api/admin/users nhận q tối đa 200 ký tự, tìm mã ND, họ tên, email và điện thoại trước phân trang bằng CHARINDEX tham số hóa. total là số khớp, total_all là tổng tài khoản, current_user_id là ID phiên Admin. Khi q rỗng hai tổng bằng nhau.
