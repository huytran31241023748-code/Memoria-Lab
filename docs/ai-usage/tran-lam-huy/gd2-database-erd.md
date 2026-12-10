# Nhật ký sử dụng AI — Hoàn thiện ERD cơ sở dữ liệu

Người phụ trách: Trần Lâm Huy. Giai đoạn: 2. Ngày thực hiện: 09/12/2026.

## Lần 1 — Đối chiếu đầu vào của Yến và tạo ERD

- Công cụ AI: ChatGPT/Codex; công cụ xử lý XML và Graphviz để sắp xếp sơ đồ.
- Yêu cầu: đọc tài liệu kiến trúc/CSDL Yến cung cấp, báo chỗ không khớp, hoàn thiện ERD dựa trên SQL hiện hành; không áp dụng các đề xuất lệch và không tự merge.
- Nguồn: file Memoria-Lab-Kien-truc-va-Co-so-du-lieu (1).docx; create-tables.sql, verify-schema.sql, schema-baseline.md và erd.drawio tại main e11b978.
- AI hỗ trợ: bóc tách 46 bảng/377 cột/89 FK từ SQL; giữ 7 nhóm của tài liệu; vẽ trang tổng quan và các trang chi tiết, giữ bản nháp gốc; lập bảng sai khác và danh sách khóa/quan hệ.
- Tệp bị tác động: docs/database/erd.drawio; docs/database/erd-doi-chieu.md; file khai báo này. Không sửa SQL/API, Word hoặc AI_USAGE_LOG.md ở gốc.
- Phần kiểm tra/chỉnh sửa: đối chiếu cột với metadata độc lập, kiểm tra đủ PK/FK/UQ và NULL; chỉnh bội số theo UNIQUE thực tế, không thêm quan hệ nhạc/chủ trang QR chưa tồn tại; kiểm tra bố cục các trang và bảo toàn bản nháp.
- Kết quả: kiểm tra cấu trúc XML và đối chiếu dữ liệu đạt; npm run check đạt khi thực hiện kiểm tra trước bàn giao. Chưa chạy SQL trên SQL Server/Azure, chưa nghiệm thu nghiệp vụ hoặc công bố toàn bộ nội dung Word đã đúng. Huy kiểm tra Pull Request và tự merge.
