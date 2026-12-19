# Bổ sung chú thích cho kiểm thử và tích hợp Backend Studio

- **Thành viên:** Vương Thị Anh (Vanh).
- **Giai đoạn:** 3.
- **Thời điểm:** 2026-12-18 đến 2026-12-19.
- **Công cụ AI được ghi nhận:** Codex

## Công việc và bằng chứng nhóm chú thích

- **Phạm vi GD3:** `backend/tests/designs-version-links.test.js`, `backend/tests/studio-preview-cart.test.js` và `backend/tests/studio-scope.test.js`; các comment giải thích mục đích test liên kết phiên bản, preview-cart và giới hạn scope. `backend/tests/studio-page.test.js` dùng chung; controller, model Designs, routes, services, validator và hai test persistence/export được phân GD2. Hai test tích hợp local được rà ở đợt F, ghi trong khai báo rà comment tiếng Anh.
- **Bằng chứng:** commit Backend `c8f0f83` ghi 34 comment trên 16 file; hồ sơ không tách số riêng GD3.
- **Kiểm tra:** rà diff và chạy `git diff --check`; không chạy test chức năng trong đợt chú thích.
