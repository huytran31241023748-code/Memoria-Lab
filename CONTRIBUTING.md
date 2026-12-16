# Cách đóng góp

1. Đọc [yêu cầu hiện hành](REQUIREMENTS.md), [bản đồ file](docs/architecture/file-map.md) và phần bàn giao liên quan.
2. Cập nhật bản `main`. Đặt tên nhánh theo chức năng khi sửa mã, cấu hình, SQL, test hoặc tài nguyên chạy. Tài liệu thuần nội dung áp dụng [quy trình nộp tài liệu](docs/branch-workflow.md) và quyền được giao.
3. Ghi rõ mục tiêu, các module bị ảnh hưởng và cách kiểm tra. Khi thay đổi API hoặc SQL, cập nhật bên gọi, tài liệu và bàn giao người phụ trách theo [quy ước dự án](docs/QUY_UOC_DU_AN.md).
4. Chạy kiểm tra phù hợp. Ghi kết quả và giới hạn. Với PR, chọn base `main`, điền mẫu và gắn người review. Sau khi hợp nhất, kiểm tra bản tích hợp theo phạm vi thay đổi.
5. Cập nhật [Change Log](CHANGELOG.md) khi có thay đổi lớn so với phạm vi đã chốt. Ghi sử dụng AI qua [AI Usage Log](AI_USAGE_LOG.md).

Đầu ra và trách nhiệm bàn giao được mô tả tại [docs/ban-giao](docs/ban-giao/README.md).
