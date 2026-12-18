# Icon tìm kiếm sản phẩm Admin — 18/12/2026

- Chuyển icon sang sau input, đặt trong nút submit ở mép phải khung tìm kiếm. Giữ tên truy cập của input; nút có tên truy cập, tooltip và viền focus.
- Tái sử dụng submit hiện có: áp dụng từ khóa, về trang 1, hủy timer đang chờ. Giữ tìm khi nhập, bộ lọc và hợp đồng API.
- Môi trường: Windows, Node.js v26.13.1; JSDOM/API mock, không gọi Azure hoặc ghi dữ liệu thật.
- `node --test backend/tests/admin-products.test.js`: 12/12 đạt. JSDOM bổ sung đạt: icon đứng sau input; click gửi từ khóa và trang 1; timer đang chờ được hủy, không gửi lượt tìm trùng; tìm rỗng bỏ điều kiện từ khóa. Đã rà `git status`, `git diff`; `git diff --check` đạt.
- Chưa kiểm tra trực quan trên trình duyệt.

AI hỗ trợ: Codex sửa HTML/CSS, chạy kiểm tra và ghi hồ sơ theo yêu cầu người dùng. Thành viên phụ trách rà trước khi nghiệm thu.
