# Khai báo sử dụng AI - Giai đoạn 2 (Module Studio)

- **Thành viên thực hiện:** Vương Thị Anh (Vanh)
- **Nhánh làm việc:** `feature/product-customization`
- **Công cụ AI sử dụng:** GitHub Copilot (Agent Mode)

## 1. Mục đích và phạm vi sử dụng AI
- Hỗ trợ rà soát cấu trúc database hiện có, middleware xác thực (`req.user`) và đặc tả module Studio trong repo.
- Hỗ trợ sinh mã nguồn SQL migration (`designs-schema.sql`) và dữ liệu mẫu (`designs-seed.sql`) cho bảng `designs`, `design_versions`, `design_combos` (tạo thiết kế mẫu v1 có người sở hữu là tài khoản khách hàng thử `khach.a@example.test`, gắn với sản phẩm 7).
- Hỗ trợ viết các API backend (`POST /api/designs`, `PUT /api/designs/:id`, `GET /api/designs/:id`) phục vụ lưu trữ, mở lại thiết kế theo phiên bản, xuất ảnh preview/PNG ổn định và viết unit test (`backend/tests/designs-persistence.test.js`).

## 2. Kiểm tra và chỉnh sửa thủ công
- Đối chiếu kiểu dữ liệu khóa chính/khóa ngoại (`INT` cho `user_id`, `product_id`, `combo_group_id`) để đảm bảo đồng bộ với module Tài khoản (Quang), Sản phẩm (Kim Anh) và Giỏ hàng/Đơn hàng (Quyên).
- Kiểm tra đường dẫn tài nguyên ảnh mẫu tĩnh (`/images/products/product-07.jpg` và `/images/5.png`) để tránh lỗi 404 khi tích hợp giỏ hàng và đơn hàng.
- Chạy kiểm thử thực tế qua `node --test backend/tests/designs-persistence.test.js` (7/7 test đạt), `npm test` (111/111 đạt) và `npm run build` trước khi tạo Pull Request.
