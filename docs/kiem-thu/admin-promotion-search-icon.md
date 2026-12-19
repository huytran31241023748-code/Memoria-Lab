# Ô tìm kiếm Khuyến mãi Admin — 18/12/2026

- Phạm vi: giới hạn ô tìm kiếm desktop ở 30rem (khoảng 480px), đặt icon kính lúp thành nút submit ở mép phải; tablet/mobile tiếp tục co theo hàng bộ lọc. Giữ tên truy cập và viền focus chung quanh ô.
- Dùng handler submit sẵn có trong `js/admin/promotions.js`, không đổi API hoặc quy tắc lọc. Click icon hoặc submit biểu mẫu áp dụng từ khóa và trở về trang 1.
- Môi trường: Windows PowerShell, Node.js 24.24.0, JSDOM và API giả lập. Không gọi SQL/Azure hoặc ghi dữ liệu thật.
- `node --test backend/tests/product-promotions.test.js backend/tests/admin-shell.test.js`: 23/23 đạt.
- Kiểm tra JSDOM bổ sung: click icon tìm theo tên sản phẩm không dấu, không có kết quả, từ khóa rỗng, submit biểu mẫu, đặt lại và phân trang đều đạt; không gọi thêm API khi tìm kiếm.
- `npm run check`, `npm run build` và `git diff --check`: đạt. Đã rà `git status`, `git diff` và vùng stage; chỉ có bốn file của đầu việc này, vùng stage trống.
- Chưa kiểm tra trực quan trên trình duyệt thật trong lượt này.

Codex hỗ trợ sửa HTML/CSS, chạy kiểm tra và ghi hồ sơ. Không stage, commit hoặc push; người dùng tự thực hiện.
