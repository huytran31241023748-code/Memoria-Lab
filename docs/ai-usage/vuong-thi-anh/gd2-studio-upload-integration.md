# Hợp nhất Uploads và persistence Studio

- **Thành viên:** Vương Thị Anh (Vanh).
- **Giai đoạn:** 2.
- **Công cụ AI được ghi nhận:** GitHub Copilot (Agent Mode), theo khai báo GD2 hiện có.

## Cập nhật khi hợp nhất Uploads và Studio

- **Yêu cầu:** giải quyết merge PR #23/#25 trên nhánh `feature/studio-konva`, giữ auth/session của Quang, upload/private storage của Yến và persistence Studio.
- **AI hỗ trợ:** hợp nhất nội dung API/migration docs; điều chỉnh Studio gọi `files.findOwnedFile` theo hợp đồng `purposes`/`statuses` của Uploads; xác minh ảnh nguồn, preview và print phải thuộc user hiện tại, đúng purpose và ở trạng thái `ready`.
- **Tệp Vanh sửa trong lượt này:** `backend/src/services/designs/persistence.service.js`, `backend/tests/designs-persistence.test.js`, `backend/database/migrations/README.md`, `docs/api/README.md`, `docs/architecture/modules/designs.md`, `docs/database/tu-dien-du-lieu.md`, `backend/.env.example`. Code/schema upload của Yến được giữ nguyên.
- **Kiểm tra:** `npm test` PASS (199 đạt, 1 bỏ qua vì chưa cấu hình SQL Server local thử nghiệm); `node --test backend/tests/designs-persistence.test.js` PASS 8/8; `npm run build` PASS (173 file); `npm run check` PASS (416 JS, 928 liên kết); `git diff --check` PASS.
- **Giới hạn:** không chạy migration trên SQL Server/Azure, không cấu hình R2 thật; upload cần session, migration Files và cấu hình R2. Không push hoặc áp dụng SQL vào database.
