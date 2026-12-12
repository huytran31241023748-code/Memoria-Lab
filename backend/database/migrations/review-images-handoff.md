# Bàn giao SQL ảnh đánh giá

- Script: `backend/database/migrations/review-images.sql`; chạy sau `backend/database/create-tables.sql` và `006-uploads-files-schema.sql`, khi đã có `dbo.reviews` và `dbo.files` tương thích.
- Script tạo `dbo.review_images` gồm `review_id`, `file_id`, `position`; khóa ngoại tới review/file, mỗi đánh giá tối đa ba vị trí và mỗi file chỉ gắn một review. Không seed dữ liệu. Script chạy lại nếu bảng và các ràng buộc cùng tên đã có; nếu không tương thích thì dừng, không tự sửa dữ liệu.
- Code Review hiện cần bảng này ngay cả khi khách không tải ảnh. Huy rà và áp dụng trước khi triển khai code mới; không chạy tự động khi khởi động hoặc nhận request.
- Sau khi chạy, kiểm tra bảng và các khóa bằng SSMS; tự chạy script lần hai trên SQL Server riêng để xác nhận, rồi thử gửi review không ảnh và 1–3 ảnh. Thử ảnh sai chủ, chưa `ready`, trùng và ảnh thứ tư đều phải bị từ chối; review ẩn không trả ảnh công khai. Dùng dữ liệu thử, không đưa thông tin thật vào repo.
- Khi thử SQL riêng phải ghi tên database/phiên bản và kết quả. Bản này chưa được kiểm chứng chạy SQL Server; Huy quyết định thứ tự migration chung, do các nhánh khác có thể thêm script đồng thời.
- Ảnh dùng upload `purpose=source` của module Yến, kiểm tra chủ, MIME thực, kích thước và `ready`; chỉ chọn PNG/JPEG tối đa 10 MB/ảnh. Ghi review và liên kết trong một transaction. File upload thất bại/không gắn cần quy trình dọn file mồ côi của nhóm; rollback database không tự xóa object R2.
- Ảnh được công khai qua API chỉ khi review `visible`; chủ đánh giá vẫn được xem ảnh của mình khi review bị ẩn. Không cung cấp storage key hoặc URL ký công khai.

**Cập nhật tích hợp 12/12/2026 (Huy):** script đã chạy hai lượt thành công trên SQL Server local riêng và đã áp dụng Azure `MemoriaLab_Dev`; SELECT sys.tables xác nhận dbo.review_images tồn tại. Không cần chạy lại Azure. Chưa xác nhận kiểm thử upload ảnh Review/R2 và API thật. Xem [trạng thái migration](README.md).
