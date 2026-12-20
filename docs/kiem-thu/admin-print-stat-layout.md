# Thẻ thống kê Thiết kế và file sản xuất — 18/12/2026

- Đổi bốn thẻ thống kê sang nền trắng, số màu `#33252c` cùng màu chữ trang Tài nguyên; nhãn trái, số phải.
- Tăng cỡ nhãn từ 12px lên .94rem và số từ 26px lên 28px. Màn nhỏ dùng nhãn .84rem, số 24px căn phải trên dòng riêng; giữ lưới hai cột hiện có.
- Chỉ sửa CSS, giữ dữ liệu API và các chức năng sản xuất.
- Môi trường: Windows, Node.js v26.13.1; JSDOM/API mock, không ghi dữ liệu thật.
- `node --test backend/tests/admin-print-ui.test.js`: 7/7 đạt. Đã rà `git status`, `git diff`; `git diff --check` đạt.
- Chưa kiểm tra trực quan trên trình duyệt.

AI hỗ trợ: Codex sửa CSS, chạy kiểm tra và ghi hồ sơ theo yêu cầu người dùng. Thành viên phụ trách rà trước khi nghiệm thu.

## Đậm chữ hàng tiêu đề

- Tăng font-weight của `th` trong trang Thiết kế và file sản xuất từ 500 lên 700; giữ màu, cỡ chữ và bố cục.
- Kiểm tra bằng rà CSS/diff; `git diff --check` đạt. Chưa kiểm tra trực quan trên trình duyệt.
