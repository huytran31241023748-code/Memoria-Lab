# GĐ3 — Đánh giá trong Admin

- Công cụ: Codex. Hỗ trợ nối mục đánh giá trong shell Admin với API danh sách và ẩn/hiện có sẵn, bổ sung route đọc ảnh cho Admin và trạng thái tải/lỗi.
- Kiểm thử: 27 ca mô phỏng module Admin, quyền ảnh, review và shell đạt. Chưa kiểm thử SQL/R2 thật hoặc đối chiếu giao diện Figma.
- Phụ thuộc `dbo.reviews`, `dbo.review_images`, `dbo.files` và R2; script ảnh đánh giá chưa được chứng minh đã áp dụng trên môi trường chung. Chưa có phản hồi của Admin tới đánh giá.
