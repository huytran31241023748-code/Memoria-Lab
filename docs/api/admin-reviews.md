# Đánh giá trong Admin

Mục Đánh giá của shell gọi `GET /api/admin/reviews` để đọc sao, nhận xét, khách, sản phẩm, trạng thái và mã ảnh. `GET /api/admin/reviews/images/:fileId` đọc ảnh gắn đánh giá qua R2; cả hai yêu cầu phiên Admin. `PATCH /api/admin/reviews/:reviewId/status` đổi `visible`/`hidden` và kiểm tra Origin. Bảng đánh giá và ảnh cần được Huy xác nhận đã áp dụng trước khi thử trên Azure.

Module `js/admin/reviews.js` kết nối khi mở panel. Bản hiện tại là giao diện nền, chờ đối chiếu Figma; chưa có chức năng Admin trả lời đánh giá. Kiểm thử hiện có dùng dữ liệu giả lập, không xác nhận SQL hay R2 thật.
