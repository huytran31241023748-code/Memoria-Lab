# Khai báo sử dụng AI - Giai đoạn 2 (Module Studio)

- **Thành viên thực hiện:** Vương Thị Anh (Vanh)
- **Nhánh làm việc:** `feature/product-customization`
- **Công cụ AI sử dụng:** GitHub Copilot (Agent Mode)

## 1. Mục đích và phạm vi sử dụng AI
- **Xây dựng luồng lưu trữ dữ liệu Studio:** Hỗ trợ thiết kế cấu trúc database (`designs`, `design_versions`, `design_combos`) để lưu trữ trạng thái thiết kế từ giao diện Studio (cấu trúc lớp/layer Konva.js, nền, ảnh, chữ, sticker) gắn với tài khoản sở hữu và lịch sử phiên bản.
- **Tạo dữ liệu thiết kế mẫu & xuất tệp tĩnh:** Hỗ trợ viết script seed (`designs-seed.sql`) khởi tạo thiết kế mẫu v1 trên Studio cho tài khoản khách hàng thử (`khach.a@example.test`, sản phẩm 7) kèm đường dẫn ảnh xem trước (`preview_url`) và tệp `PNG` (`png_url`) ổn định để bàn giao cho module Giỏ hàng và Đơn hàng.
- **Hoàn thiện API kết nối Studio:** Hỗ trợ xây dựng các endpoint (`POST /api/designs`, `PUT /api/designs/:id`, `GET /api/designs/:id`) có xác thực quyền sở hữu, cho phép Studio lưu mới, cập nhật phiên bản và nạp lại chính xác nội dung thiết kế đã lưu, kèm unit test (`backend/tests/designs-persistence.test.js`).

## 2. Kiểm tra và chỉnh sửa thủ công
- Đối chiếu cấu trúc dữ liệu của Studio với các module liên quan: đảm bảo kiểu khóa ngoại (`INT`) khớp với bảng Tài khoản (Quang), Sản phẩm (Kim Anh) và Giỏ hàng/Đơn hàng (Quyên).
- Kiểm tra tính sẵn sàng của tài nguyên mẫu tĩnh (`/images/products/product-07.jpg` và `/images/5.png`) dùng làm ảnh xem trước và tệp PNG đầu ra của Studio.
- Chạy kiểm thử tự động toàn bộ luồng lưu/mở thiết kế Studio (`7/7` test đạt), kiểm tra tích hợp toàn dự án (`111/111` test đạt) và build giao diện thành công trước khi tạo Pull Request.
