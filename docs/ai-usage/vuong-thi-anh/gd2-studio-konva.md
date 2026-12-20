# Triển khai Studio Konva

- **Thành viên:** Vương Thị Anh (Vanh).
- **Giai đoạn:** 2.
- **Công cụ AI được ghi nhận:** GitHub Copilot (Agent Mode), theo khai báo GD2 hiện có.

## Triển khai trang Studio Konva

- **Yêu cầu:** xây trang `studio.html` theo luồng 4 bước; dùng Konva cho chỉnh sửa ảnh/chữ/lớp; nối session, upload ảnh nguồn và API persistence hiện có.
- **AI hỗ trợ:** đọc hợp đồng `/api/auth/me`, `/api/uploads` (POST → PUT presigned URL → complete) và `/api/designs` (GET/POST/PUT); tạo giao diện, Konva Stage/Transformer, cấu hình `canvas_config_json`, undo/redo, thao tác nền/chữ/lớp, xuất PNG 300 ppi và test tích hợp hợp đồng.
- **Tệp tạo/sửa:** `studio.html`, `css/studio.css`, `js/pages/studio.js`, `js/studio/{page,canvas,state,images,text,background,layers,history,persistence,export,preview,qr,combo,index}.js`, `js/vendor/konva.min.js`, `js/vendor/KONVA-LICENSE.txt`, `package.json`, `package-lock.json`, `scripts/build-public.js`, `backend/tests/studio-page.test.js`, `backend/tests/deployment.test.js`, `docs/architecture/file-map.md`, `docs/architecture/modules/designs.md`, `docs/kiem-thu/ket-qua.csv`.
- **Kiểm tra:** `cd backend && npm test` PASS (207 đạt, 0 lỗi, 1 test schema Uploads bỏ qua vì chưa bật xác nhận SQL local); `npm run build` PASS (178 file); `npm run check` PASS (419 tệp JavaScript, 943 liên kết); `git diff --check` PASS.
- **Giới hạn đã xác minh:** chưa chạy trình duyệt thật, SQL Server/Azure, R2 hoặc in thử. Upload hiện chỉ hỗ trợ `purpose=source`; preview/print ID giữ `null`, PNG chỉ tải về máy và chưa thể thêm giỏ/gửi sản xuất. Chưa có danh mục sticker được cấp quyền nên sticker bị khóa; không dùng asset ID giả. `TPL-CD-01` đang ghi 10x15 trong tài liệu template trong khi SP5 là A5; Studio cảnh báo và chặn xuất để in khi khổ API trả về không khớp. Mẫu/template active, quyền R2 và migration Files cần được chủ module xác nhận trước kiểm thử tích hợp.

## Bằng chứng lịch sử cho phần việc GD2

- Các commit do tôi tạo ghi nhận quá trình từ lưu thiết kế/phiên bản (`34a9a80`), triển khai Studio Konva và mở/lưu canvas (`131c343`), tới xuất file, quyền truy cập và hỗ trợ SP1/SP2/SP3/SP5 (`3ef231f`). Cập nhật kiểm tra SQL/API được ghi ở `a06d70d`; các chi tiết kiểm thử theo từng lượt nằm trong những mục phía trên và `docs/kiem-thu/ket-qua.csv`.
- Công cụ trong khai báo ban đầu là GitHub Copilot (Agent Mode). Commit `3ef231f` ghi nhận Copilot là đồng tác giả. Tôi rà lại hợp đồng và kết quả kiểm thử trước khi nhận các thay đổi; AI không thay thế trách nhiệm của tôi với schema, quyền sở hữu hay kết quả tích hợp.
