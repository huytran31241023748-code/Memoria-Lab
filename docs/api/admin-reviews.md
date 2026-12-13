# Đánh giá trong Admin

Mục Đánh giá của shell gọi `GET /api/admin/reviews` để đọc sao, nhận xét, khách, sản phẩm, trạng thái và mã ảnh. `GET /api/admin/reviews/images/:fileId` đọc ảnh gắn đánh giá qua R2; cả hai yêu cầu phiên Admin. `PATCH /api/admin/reviews/:reviewId/status` đổi `visible`/`hidden` và kiểm tra Origin. Bảng đánh giá và ảnh cần được Huy xác nhận đã áp dụng trước khi thử trên Azure.

Module `js/admin/reviews.js` kết nối khi mở panel. Bản hiện tại là giao diện nền, chờ đối chiếu Figma. Kiểm thử hiện có dùng dữ liệu giả lập, không xác nhận SQL hay R2 thật.

Phản hồi: sau khi Huy áp dụng `backend/database/migrations/review-admin-reply.sql` (yêu cầu bảng `dbo.reviews`), Admin gọi `PUT /api/admin/reviews/:reviewId/reply` với `{ "reply": "..." }`, yêu cầu phiên Admin và Origin tin cậy. Nội dung sau khi bỏ khoảng trắng đầu/cuối dài 1–1000 ký tự; lần lưu sau thay phản hồi cũ. Danh sách Admin và API đánh giá công khai trả `admin_reply`; chỉ đánh giá `visible` được hiển thị công khai. Script chạy lại an toàn, không tạo hoặc xóa dữ liệu thử. Kiểm tra cột bằng `COL_LENGTH('dbo.reviews', 'admin_reply')`, rồi thử lưu/sửa bằng tài khoản Admin và đọc lại qua API sản phẩm. SQL riêng và Azure chưa được kiểm thử trong lượt này; phải áp dụng migration trước khi triển khai code vì truy vấn đánh giá dùng cột mới.
