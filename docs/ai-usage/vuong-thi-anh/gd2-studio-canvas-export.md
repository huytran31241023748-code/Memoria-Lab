# Sửa viewport, clip slot và xuất PNG

- **Thành viên:** Vương Thị Anh (Vanh).
- **Giai đoạn:** 2.
- **Công cụ AI được ghi nhận:** GitHub Copilot (Agent Mode), theo khai báo GD2 hiện có.

## Sửa viewport, clip slot và xuất PNG (2026-12-09)

- **Yêu cầu:** xử lý Stage tràn viewport, ảnh tràn slot, cache filter mờ, pattern nền không rõ và lỗi tải PNG.
- **AI hỗ trợ:** fit Stage cao 520 px; clip từng slot bằng Konva Group; cache filter theo pixel ratio tối thiểu 2; vẽ tile nền lặp có nền màu; đặt CORS cho ảnh, tạm ẩn/khôi phục Transformer và guides khi export, tạo blob PNG đúng khổ sản phẩm rồi tải xuống.
- **Tệp cập nhật:** `js/studio/canvas.js`, `js/studio/export.js`, `js/studio/page.js`, `css/studio.css`, `backend/tests/studio-page.test.js`, `docs/ai-usage/vuong-thi-anh/gd2-studio-canvas-export.md`, `docs/kiem-thu/ket-qua.csv`.
- **Kiểm tra:** `node --test backend/tests/studio-page.test.js` PASS 13/13; `npm run build` PASS (178 file); `cd backend && npm test` PASS 212, 0 lỗi, 1 SQL local test skipped; `npm run check`, cú pháp JS và `git diff --check` PASS.
- **Giới hạn:** không có browser thật để đo bố cục/render trực quan hoặc kiểm tra CORS của storage thật. Export yêu cầu pixel ratio tối thiểu 2 và giữ độ phân giải đầu ra theo khổ sản phẩm; không khẳng định đã thử tải trên thiết bị thật.
