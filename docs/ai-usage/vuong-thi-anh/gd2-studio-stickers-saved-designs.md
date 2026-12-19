# Sticker SVG, phong cách khung và thiết kế đã lưu

- **Thành viên:** Vương Thị Anh (Vanh).
- **Giai đoạn:** 2.
- **Công cụ AI được ghi nhận:** GitHub Copilot (Agent Mode), theo khai báo GD2 hiện có.

## Sticker SVG, phong cách khung và danh sách thiết kế đã lưu

- **Yêu cầu:** thêm 24 sticker nhiều màu, bốn phong cách khung, trạng thái đăng nhập, tải ảnh, lưu và mở thiết kế đã lưu.
- **AI hỗ trợ:** tạo catalog SVG data URI nội bộ; vẽ frame decor trên Konva Layer không nhận tương tác; tái dựng sticker từ marker ngắn trong `text_layers`; nối `/api/uploads` theo giao thức presigned PUT/complete thực tế; thêm `GET /api/designs` liệt kê thiết kế có phiên bản hợp lệ, lọc theo `req.user.id`; thêm dropdown đăng nhập, danh sách và mở lại thiết kế.
- **Tệp cập nhật:** `studio.html`, `css/studio.css`, `js/studio/{page,canvas,layers,persistence,state,sticker-catalog}.js`, `backend/src/{routes/designs.routes.js,controllers/designs/persistence.controller.js,services/designs/persistence.service.js,models/designs/design.model.js}`, `backend/tests/{studio-page.test.js,designs-persistence.test.js}`, `docs/api/README.md`, `docs/architecture/{file-map.md,modules/designs.md}`, `docs/kiem-thu/ket-qua.csv`.
- **Kiểm tra:** `node --test backend/tests/studio-page.test.js backend/tests/designs-persistence.test.js` PASS 25/25; `npm test` PASS 216, 0 lỗi, 1 test SQL local bị skip; `npm run build` PASS (179 file); `npm run check` PASS (420 tệp JavaScript, 945 liên kết); `git diff --check` PASS.
- **Giới hạn/đối chiếu hợp đồng:** repository không có `POST /api/files`; dùng đúng `/api/uploads` hai pha đã có, hiện chỉ hỗ trợ `purpose=source`. `/api/assets` chưa cấp ID asset, vì vậy sticker lưu marker `[[sticker:<id>]]` trong `text_layers` thay vì giả `asset_id`; Studio nhận diện marker khi mở lại. Chưa upload PNG preview/print, chưa gán `preview_file_id`/`print_file_id`; chưa kiểm thử API, SQL Server, R2 hoặc browser thật.
