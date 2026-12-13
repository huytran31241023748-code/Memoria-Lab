## Hoàn thiện luồng giao diện Sáng tạo, Photobooth & Xem trước (2026-12-11)

- **Yêu cầu:** Hoàn thiện trải nghiệm 4 bước Sáng tạo (`Chọn sản phẩm → Chụp ảnh Photobooth → Chỉnh sửa Studio → Xem trước khi in`) cho SP1, SP2, SP3, SP5 theo scope nhóm; đồng bộ menu/footer `Sáng tạo` trên các trang chính; tối ưu responsive Mobile/Tablet/Laptop.
- **AI hỗ trợ:** Gemini (thiết kế luồng, rà soát UI/UX và quy ước scope), Codex & GitHub Copilot (tạo/cập nhật HTML/CSS/JS cho 4 bước, bộ 8 khung vẽ JS độc lập với màu nền, sửa lỗi `QuotaExceededError` & cart options, đồng bộ menu/footer và cập nhật test/fixture).
- **Tệp cập nhật:** `studio-select.html`, `photobooth.html`, `studio.html`, `studio-preview.html`, `css/{studio-select,photobooth,studio,studio-preview}.css`, `js/{studio-selection,photobooth}.js`, `js/studio/{canvas,page}.js`, `js/pages/studio-preview.js`, 9 trang HTML cập nhật menu/footer `Sáng tạo`, `backend/tests/studio-page.test.js`, `backend/tests/fixtures/static-dom-baseline.json`.
- **Kiểm chứng:** `node --check` 5 tệp JS Studio/Photobooth đạt; `npm.cmd test` đạt **371 pass, 0 fail** (4 skipped môi trường Windows/SQL, 2 todo cart service); `git diff --check` đạt; kiểm thử thực tế trên trình duyệt (`localhost:5500`) với camera và luồng thêm giỏ hàng.
- **Giới hạn:** Thêm giỏ hàng và lưu bản nháp khi chạy static server dùng fallback `localStorage` do môi trường test tĩnh chưa nối backend SQL/cart service (`NOT_IMPLEMENTED`).
## Đồng bộ PR #79 với Studio trên main

- Codex hỗ trợ ghép mẫu theo hai thành phần SP8, khôi phục canvas theo phiên bản đã lưu, chuẩn hóa khổ in và lọc mẫu đủ điều kiện trước khi chọn phiên bản mới nhất. Giữ các điểm tích hợp tài nguyên từ Admin.
- Kiểm thử tự động dùng API và kho file giả lập để đối chiếu khởi tạo sản phẩm, draft lịch sử, vị trí/zoom/crop của SP8 và hai lượt gắn thành phẩm. Chưa kiểm chứng camera, SQL Server và R2 trên bản triển khai chứa thay đổi này.
