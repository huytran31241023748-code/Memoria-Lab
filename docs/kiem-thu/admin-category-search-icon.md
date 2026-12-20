# Icon tìm kiếm danh mục — 18/12/2026

- Đặt icon kính lúp bên phải input trong biểu mẫu tìm kiếm; nút có tên truy cập, tooltip và viền focus.
- Submit bằng click icon hoặc Enter áp dụng từ khóa hiện tại, không điều hướng hoặc tải lại API. Giữ bộ lọc trạng thái và lọc khi nhập hiện có.
- Môi trường: Windows, Node.js v26.13.1, JSDOM/API mock; không gọi Azure hoặc ghi dữ liệu thật.
- `node --test backend/tests/admin-categories.test.js`: 5/5 đạt, gồm tích hợp desktop/mobile. JSDOM bổ sung đạt: icon đứng sau input; click áp dụng từ khóa; kết quả rỗng; submit từ khóa rỗng khôi phục danh sách, ngăn điều hướng và không gọi thêm API. Đã rà `git status`, `git diff`; `git diff --check` đạt.
- Chưa kiểm tra trực quan trên trình duyệt.

AI hỗ trợ: Codex sửa giao diện, nối sự kiện và ghi hồ sơ theo yêu cầu người dùng. Thành viên phụ trách rà trước khi nghiệm thu.
