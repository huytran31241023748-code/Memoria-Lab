# Sửa bảo vệ Admin — review PR #67, 13/12/2026

Huy yêu cầu kiểm tra PR #67 và sửa trực tiếp nếu phạm vi nhỏ. Nền PR 5a061bb; main đối chiếu b716fe5. Giữ lịch sử và mã của Quang; không sửa vai trò/tài khoản thật hoặc chạy SQL Azure.

## Lỗi và sửa

- Backend/API và UI vẫn cho Admin tự khóa tài khoản. Ca regression trước sửa thất bại vì service gọi model thay vì từ chối; sau sửa validator trả ADMIN_SELF_LOCK trước model, model kiểm tra lại, giao diện vô hiệu hóa thao tác trên current_user_id lấy từ phiên.
- Cập nhật trạng thái lấy khóa transaction bằng sp_getapplock, kiểm tra lại actor là Admin active sau khi nhận khóa và giữ ít nhất một Admin active. Tránh request cũ đã qua middleware vẫn khóa Admin còn lại sau khi chính actor bị khóa. Thu hồi phiên/cập nhật trạng thái vẫn trong cùng transaction; mở khóa không phục hồi phiên.
- Danh sách bổ sung current_user_id, không nhận ID người thao tác từ body. Không đổi API phản hồi đánh giá hay thêm đổi vai trò/tìm kiếm người dùng.
- Mô tả PR cũ ghi không có migration/phản hồi đánh giá đã sai so với code. Cần review-admin-reply.sql trước triển khai backend review mới; Azure của Huy còn thiếu admin_reply ở lượt đối chiếu trước.

## Kiểm thử và giới hạn

Test bổ sung cho tự khóa trước model, actor mất quyền, Admin cuối, nhánh cho phép khóa tài khoản khác và vô hiệu hóa UI. SQL được mock; chưa kiểm chứng sp_getapplock/khóa chéo trên SQL Server/Azure thật, chưa thử ảnh R2 hay phản hồi review thật. Không coi test mock là nghiệm thu môi trường chung.
