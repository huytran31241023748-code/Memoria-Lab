# Nút quay lại trang sửa sản phẩm — 18/12/2026

- Ở trang sửa sản phẩm, ẩn dấu ‹ và thêm lớp riêng cho liên kết Quay lại chi tiết. Nút có nền/viền `--admin-page-title-color` (dự phòng `--accent`), chữ trắng, padding đều và cách nội dung phía dưới 1rem.
- Giữ đích `#products/{id}`; khi mở trang chi tiết, bỏ lớp riêng và hiện lại dấu ‹ cho liên kết Quay lại danh sách.
- Môi trường: Windows, Node.js v26.13.1; JSDOM/API mock, không gọi Azure hoặc ghi dữ liệu thật.
- `node --test backend/tests/admin-products.test.js`: 12/12 đạt. JSDOM bổ sung đạt: ở trang sửa, dấu ‹ ẩn và liên kết về đúng chi tiết sản phẩm; chuyển sang trang đọc thì khôi phục dấu ‹ và liên kết danh sách. Đã rà `git status`, `git diff`; `git diff --check` đạt.
- Chưa kiểm tra trực quan trên trình duyệt.

AI hỗ trợ: Codex sửa giao diện, chạy kiểm tra và ghi hồ sơ theo yêu cầu người dùng. Thành viên phụ trách rà trước khi nghiệm thu.

## Đồng bộ Quay lại danh sách

- Theo yêu cầu bổ sung, áp dụng cùng nền/viền màu tiêu đề, chữ trắng và khoảng cách dưới 1rem cho liên kết Quay lại danh sách ở trang chi tiết.
- Bỏ dấu ‹ trong markup, dùng chung kiểu `.admin-product-back` cho hai chế độ. Giữ đường dẫn về `#products` từ trang chi tiết và `#products/{id}` từ trang sửa.
- `node --test backend/tests/admin-products.test.js`: 12/12 đạt trên Node.js v26.13.1, JSDOM/API mock, gồm chuyển giữa danh sách, chi tiết và chỉnh sửa. Đã rà `git status`, `git diff`; `git diff --check` đạt.
- Chưa kiểm tra trực quan trên trình duyệt.
