# Kiểm tra tích hợp SQL Server của Studio

- **Thành viên:** Vương Thị Anh (Vanh).
- **Giai đoạn:** 2.
- **Công cụ AI được ghi nhận:** GitHub Copilot (Agent Mode), theo khai báo GD2 hiện có.

## Kiểm tra tích hợp SQL Server thật (2026-12-09)

- **Yêu cầu:** kiểm tra schema/dữ liệu và thử lưu/đọc sản phẩm đơn, SP8 combo cùng các ca lỗi trên cấu hình hiện tại; không chạy lại baseline SQL trên Azure dùng chung.
- **AI hỗ trợ:** truy vấn read-only metadata/dữ liệu `MemoriaLab_Dev`, kiểm tra API HTTP qua backend, ghi trạng thái và điều kiện chặn vào hồ sơ kiểm thử/API.
- **Kiểm chứng:** chín bảng Studio/phụ thuộc tồn tại; product 1 và 8 active; SP8 có hai component. `GET` thiếu phiên trả 401; GET/PUT tài nguyên vắng mặt trả 404 trong harness; test hồi quy `node --test backend/tests/designs-persistence.test.js` đạt 10/10.
- **Giới hạn:** DB chung hiện không có users, templates, template_products hoặc files; `.env` không có cấu hình R2. Upload trả 503, export trả 501. Không tạo fixture, file giả hoặc ghi nghiệp vụ; không có payload thành công hay ID thiết kế/phiên bản/file mới. Không thể thử quyền sửa thiết kế của user khác nếu chưa có account/design hợp lệ. Hợp đồng combo còn thiếu `component_no` và chưa đảm bảo đúng hai thành phần; chi tiết ở `docs/kiem-thu/ket-qua.csv` và mục Designs của API docs.
