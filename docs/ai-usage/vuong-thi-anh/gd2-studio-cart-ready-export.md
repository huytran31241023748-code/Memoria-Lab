# Hoàn thiện lưu nháp và xuất bản Cart-ready

- **Thành viên:** Vương Thị Anh (Vanh).
- **Giai đoạn:** 2.
- **Công cụ AI được ghi nhận:** GitHub Copilot (Agent Mode), theo khai báo GD2 hiện có.

## Hoàn thiện lưu nháp và xuất bản Cart-ready (2026-12-10)

- **Yêu cầu:** tách lưu draft khỏi gắn preview/PNG in; chụp snapshot đồng bộ trước upload; kiểm tra quyền sở hữu, metadata file và tính bất biến của version đã tham chiếu đơn hàng; chỉ cho chủ thiết kế đọc asset riêng tư.
- **AI hỗ trợ:** triển khai luồng snapshot → lưu draft → upload/complete Files → xác minh và gắn cặp file trong API export; promote object staging sang key cuối trước khi đọc/xác minh; thêm kiểm tra 300 ppi cho PNG in, export dimensions, order references và regression tests. Cập nhật hợp đồng API/kiến trúc.
- **Tệp cập nhật:** `js/studio/{page,canvas,export,images,persistence,index}.js`, `studio.html`, các service/model/validator Designs và Uploads, `backend/tests/{designs-export,designs-persistence,uploads,studio-page}.test.js`, `docs/api/README.md`, `docs/architecture/{file-map.md,modules/designs.md,modules/uploads.md}`.
- **Kiểm chứng local:** `node --test backend/tests/uploads.test.js` đạt 6/6; `npm test` đạt 222/223, 0 lỗi, 1 test SQL local skipped; `npm run check` đạt (417 JavaScript, 935 liên kết); `npm run build` tạo 181 file; `git diff --check` đạt. Bằng chứng chi tiết ở `docs/kiem-thu/ket-qua.csv`.
- **Giới hạn:** chưa chạy SQL Server/Azure, R2 hoặc browser thật; chưa xác minh quyền CopyObject trên R2. Nếu upload lỗi, version vẫn draft với hai file ID null và UI báo lỗi; file hoàn tất chưa tự thêm giỏ hay duyệt sản xuất. Chưa quyết định dọn staging/orphan/unreferenced vì Q07 còn mở. Working tree chưa commit.
