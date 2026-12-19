# Mở rộng Studio cho SP1, SP2, SP3 và SP5

- **Thành viên:** Vương Thị Anh (Vanh).
- **Giai đoạn:** 2.
- **Công cụ AI được ghi nhận:** GitHub Copilot (Agent Mode), theo khai báo GD2 hiện có.

## Mở rộng Studio cho SP1, SP2, SP3 và SP5 (2026-12-10)

- **Yêu cầu:** nhận sản phẩm từ query hoặc thiết kế đã lưu; áp dụng đúng template/khổ/số khung; chặn mã ngoài phạm vi và bảo vệ thay đổi canvas chưa lưu khi đổi sản phẩm/mở thiết kế khác.
- **AI hỗ trợ:** cập nhật cấu hình sản phẩm Studio theo danh mục chung, chọn sản phẩm trên giao diện, khởi tạo canvas theo khổ, xác thực dữ liệu thiết kế trước khi nạp, đổi canvas khi sản phẩm khác và xác nhận bỏ thay đổi chưa lưu.
- **Tệp cập nhật:** `js/studio/{page,state,persistence,index}.js`, `studio.html`, `backend/tests/studio-page.test.js`, `docs/api/README.md`, `docs/architecture/{file-map.md,modules/designs.md}`, `docs/kiem-thu/ket-qua.csv`.
- **Kiểm chứng:** `node --test backend/tests/studio-page.test.js` đạt 19/19; `npm test` đạt 223/224, 0 lỗi, 1 test SQL local skipped; `npm run check` đạt (417 JavaScript, 935 liên kết); `npm run build` tạo 181 file; `git diff --check` đạt.
- **Giới hạn:** chưa chạy browser thật nên chưa nghiệm thu thao tác Konva trực quan; chưa chạy SQL Server/Azure/R2. Test xác minh cấu hình/template/khổ/số khung, từ chối sản phẩm ngoài phạm vi và dữ liệu thiết kế lệch bố cục; chưa kiểm thử tương tác UI qua browser. Working tree chưa commit.
