# Bỏ hoa văn nền và cố định slot ảnh

- **Thành viên:** Vương Thị Anh (Vanh).
- **Giai đoạn:** 2.
- **Công cụ AI được ghi nhận:** GitHub Copilot (Agent Mode), theo khai báo GD2 hiện có.

## Bỏ hoa văn nền và cố định slot ảnh (2026-12-09)

- **Yêu cầu:** chỉ giữ chọn màu nền; khóa vị trí slot và cho phép pan/scale ảnh bên trong vùng cắt.
- **AI hỗ trợ:** xóa dropdown và trạng thái pattern; tạo slot group với clip và backing cố định; ảnh nguồn được cover giữa slot, kéo bị clamp để không lộ khe, scale không nhỏ hơn khung; cập nhật cấu hình transform cho lần mở lại.
- **Tệp cập nhật:** `studio.html`, `js/studio/canvas.js`, `js/studio/state.js`, `js/studio/background.js`, `js/studio/page.js`, `backend/tests/studio-page.test.js`, `docs/ai-usage/vuong-thi-anh/gd2-studio-image-slots.md`, `docs/kiem-thu/ket-qua.csv`.
- **Kiểm tra:** `node --test backend/tests/studio-page.test.js` PASS 14/14; `npm run build` PASS (178 file); `cd backend && npm test` PASS (213 đạt, 0 lỗi, 1 SQL local test skipped); `npm run check` và `git diff --check` PASS.
- **Giới hạn:** xác minh bằng unit test/build, chưa có trình duyệt để kiểm tra thao tác kéo/scale trực quan. Test SQL local bị skip vì chưa cấu hình xác nhận DB.
