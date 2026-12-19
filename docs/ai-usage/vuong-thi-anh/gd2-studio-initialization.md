# Tối giản giao diện và trạng thái khởi tạo Studio

- **Thành viên:** Vương Thị Anh (Vanh).
- **Giai đoạn:** 2.
- **Công cụ AI được ghi nhận:** GitHub Copilot (Agent Mode), theo khai báo GD2 hiện có.

## Tối giản màn hình Studio và sửa trạng thái khởi tạo (2026-12-09)

- **Yêu cầu:** chỉ giữ một mẫu Photostrip 1×3; hiển thị canvas trước khi kiểm tra phiên/tải thiết kế, hỗ trợ chỉnh sửa cục bộ, ảnh xem trước, 8 biểu tượng, quản lý lớp, lưu API có trạng thái rõ và xuất PNG.
- **AI hỗ trợ:** sắp xếp lại khởi tạo để Konva dựng mẫu mặc định trước yêu cầu mạng; bổ sung ảnh xem trước bằng object URL, fallback placeholder khi ảnh riêng tư chưa tải được, sửa chữ đang chọn trực tiếp, biểu tượng Konva kéo/xoay/xóa, snapshot undo/redo và thao tác export; bỏ chọn nhiều sản phẩm và nút checkout khỏi màn hình này.
- **Tệp cập nhật:** `studio.html`, `css/studio.css`, `js/studio/page.js`, `js/studio/canvas.js`, `js/studio/layers.js`, `js/studio/stickers.js`, `js/studio/export.js`, `backend/tests/studio-page.test.js`, `docs/architecture/modules/designs.md`, `docs/kiem-thu/ket-qua.csv`.
- **Kiểm tra:** `node --test backend/tests/studio-page.test.js` PASS 10/10; `cd backend && npm test` PASS 209, 0 lỗi, 1 test SQL local skipped do không bật xác nhận DB; `npm run build` PASS (178 file); `npm run check` và `git diff --check` PASS.
- **Giới hạn:** không có kiểm thử trình duyệt thật trong lượt này nên thời gian khởi tạo <200 ms chưa được đo. Chưa kiểm thử SQL Server/Azure, R2 hoặc API thật. Ảnh cục bộ chỉ lưu trong phiên làm việc cho tới khi upload thành công; các biểu tượng được lưu thành glyph trong `text_layers` để không tạo `asset_id` giả khi `/api/assets` chưa triển khai.
