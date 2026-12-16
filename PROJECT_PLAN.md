# Kế hoạch dự án cuối kỳ Memoria Lab

> Hồ sơ kế hoạch và phân công theo giai đoạn. Xem [yêu cầu hiện hành](REQUIREMENTS.md), [thay đổi phạm vi](CHANGELOG.md) và [môi trường triển khai](docs/trien-khai/vercel.md) khi đối chiếu kết quả cuối.

[Mục lục chính thức](docs/report-outline.md) · [Quyết định kỹ thuật](docs/quyet-dinh-ky-thuat.md).

Kế hoạch hiện hành: [sáu giai đoạn 02–13/12](docs/ke-hoach/6-giai-doan.md).
Mỗi giai đoạn có đủ tám thành viên, đầu ra kỹ thuật, mục báo cáo và hạn theo từng sản phẩm.
Giai đoạn 1 dùng hướng dẫn chi tiết tại [docs/giai-doan-1](docs/giai-doan-1/README.md).

Phân công là kế hoạch, không xác nhận công việc đã hoàn thành. Báo cáo/slide có phần tổng hợp sau nghiệm thu;
không áp thêm một hạn nộp Word chưa được nhóm xác nhận.

Không dùng phân công theo buổi trước đây cho dự án cuối kỳ. Bản cũ được giữ tại
[lịch sử](docs/lich-su/PROJECT_PLAN.md-truoc-02-12.md) để tra cứu đóng góp trước đó.

Điều chỉnh 07/12: Huy tiếp nhận cấu trúc CSDL và Word 3.3.6; trực tiếp triển khai Vercel, thiết lập SQL Server và cấu hình kết nối thực tế. Yến chuẩn bị mã lớp kết nối mssql/pool, phụ trách upload/email và Figma. Chủ module tự làm SQL. [Giao diện và hiệu ứng](docs/website-refinement.md) ghi người code các trang và phạm vi từng giai đoạn; không dồn tất cả vào GĐ2. Giữ nguyên sản phẩm GĐ1.

### Làm rõ triển khai và kết nối thực tế

Huy trực tiếp đưa frontend/backend lên Vercel, thiết lập môi trường SQL Server dùng chung, quyền truy cập, cấu hình kết nối thực tế và biến môi trường; ghi commit/URL/kết quả thật. Yến chuẩn bị mã lớp kết nối mssql, pool, cấu hình mẫu và xử lý lỗi để Huy sử dụng; không làm thay hosting hoặc thiết lập kết nối SQL Server thực tế. Chủ module tự bàn code/SQL, biến cần dùng và cách kiểm tra. Không đưa secret lên GitHub.

Yến vẫn viết chính 3.3.4 về lớp kết nối, nhận bằng chứng cấu hình thực tế từ Huy ngày 04 để bổ sung ngày 05; Huy viết triển khai tại 3.11 và migration tại 3.3.6. Người viết báo cáo không đồng nghĩa người làm toàn bộ hạ tầng.
