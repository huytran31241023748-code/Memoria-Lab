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
