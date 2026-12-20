# Nút đóng biểu mẫu chỉnh sửa voucher — 18/12/2026

- Khi mở chỉnh sửa voucher, ẩn dấu × ở góc phải tiêu đề. Nút Hủy phía dưới vẫn đóng biểu mẫu theo xử lý hiện có.
- Biểu mẫu dùng chung với tạo mới; khi mở tạo voucher, dấu × hiển thị lại. Giữ nút đóng thẻ chi tiết voucher và logic lưu.
- Môi trường: Windows, Node.js v26.13.1, JSDOM/API mock; không ghi dữ liệu Azure.
- `node --test backend/tests/admin-vouchers-ui.test.js`: 11/11 đạt. Kiểm tra JSDOM bổ sung đạt: chỉnh sửa ẩn dấu ×, Hủy đóng biểu mẫu, tạo mới hiện lại dấu ×, không có request ghi. Đã rà `git status`, `git diff`; `git diff --check` đạt.
- Chưa kiểm tra trực quan trên trình duyệt.

AI hỗ trợ: Codex sửa giao diện, chạy kiểm tra và ghi hồ sơ theo yêu cầu người dùng. Thành viên phụ trách rà trước khi nghiệm thu.
