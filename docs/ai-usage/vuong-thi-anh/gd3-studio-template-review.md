# Rà phản hồi và nối dữ liệu template cho Studio

- **Thành viên:** Vương Thị Anh (Vanh).
- **Giai đoạn:** 3.
- **Công cụ AI được ghi nhận:** Codex; Gemini hỗ trợ đối chiếu scope và lập prompt kiểm thử.

## 3. Rà phản hồi và nối dữ liệu template cho Studio — 2026-12-12 đến 2026-12-14

- **Mục đích và việc AI hỗ trợ:** sửa các điểm review của PR #46, nạp template sản phẩm từ API thay cho suy đoán cấu hình, đồng bộ dữ liệu khung và bổ sung ca hồi quy cho xuất/tải lại.
- **Phần việc cụ thể:** xử lý phản hồi UI và trạng thái lưu; nối product templates API vào bước chọn và khởi tạo canvas; chuẩn hóa cấu hình khung dùng chung; bổ sung test cho template API, preview, export và retry upload.
- **Tự kiểm tra và trách nhiệm:** tôi rà hợp đồng API và fixture, cập nhật test liên quan trong các commit. Lịch sử commit xác nhận các tệp test được thêm/sửa, nhưng không cung cấp kết quả chạy có số đếm cho từng commit này; vì vậy khai báo không khẳng định các lượt đó có số test đạt cụ thể.
- **Bằng chứng:** `7f94f2d` (xử lý 8 ý kiến review PR #46), `ce3a7f9` (nối product templates API), `e9c9d08` (test export và retry upload), `4bd975a` (gom cấu hình khung), `7528803` (trả template Studio mới nhất từ API sản phẩm).
