# Khai báo sử dụng AI — Trần Lâm Huy

- Ngày: 09/12/2026. Công cụ: ChatGPT/Codex.
- Phần việc: đối chiếu migration upload của Yến với baseline 46 bảng; sửa khả năng cập nhật bảng files đã có trong PR25.
- AI hỗ trợ: kiểm tra metadata thay vì bắt tên khóa; giữ kiểu cột và FK cũ; bổ sung ràng buộc/index còn thiếu với transaction; viết phép thử SQL local và hướng dẫn chạy.
- Tệp: backend/database/migrations/006-uploads-files-schema.sql, migrations/README.md, backend/tests/uploads-schema.sql.test.js, docs/architecture/modules/uploads.md, docs/database/tu-dien-du-lieu.md.
- Kiểm tra đã chạy: npm test — 110 đạt, 0 lỗi; 1 phép thử SQL bỏ qua do chưa cấu hình SQL Server local. npm run check đạt. npm run build đạt. git diff --check đạt.
- Giới hạn: chưa thực thi bản migration đã sửa trên SQL Server/Azure; chưa nghiệm thu R2/auth/upload thực tế. Huy hoặc Yến phải chạy thử trên database riêng, chạy lại và ghi bằng chứng trước khi áp dụng Azure. Không sửa dữ liệu chung, không tự merge PR.
- Người chịu trách nhiệm kiểm tra và tiếp nhận: Trần Lâm Huy; giữ đóng góp upload của Vũ Hà Phi Yến.
