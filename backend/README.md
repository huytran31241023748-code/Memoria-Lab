# Nền tảng backend Memoria Lab

## Cài và chạy

1. Cài Node.js 24 trở lên. Từ thư mục gốc repository chạy `npm ci`.
2. Sao chép `backend/.env.example` thành `backend/.env`; điền cấu hình SQL Server của nhóm nếu đã có.
3. Từ gốc chạy `npm start`; mở `http://localhost:3000` (hoặc cổng PORT đã đặt).
4. `npm run dev` chạy chế độ theo dõi thay đổi. `npm run check` kiểm tra cấu trúc/cú pháp; `npm test` kiểm tra nền tảng.
5. `npm run db:check` thử kết nối SQL Server thật. Thiếu/sai cấu hình thì lệnh thất bại, không chuyển sang SQLite.

Ứng dụng vẫn phục vụ bản giao diện tĩnh khi SQL chưa cấu hình. `GET /api/health` chỉ báo server đang chạy;
`GET /api/ready` chỉ trả 200 sau khi truy vấn SQL thành công. Kết nối thành công chưa có nghĩa đã có schema nghiệp vụ.

## Trách nhiệm từng lớp

`routes` chọn đường dẫn/middleware → `validators` kiểm tra đầu vào → `controllers` xử lý HTTP →
`services` áp dụng nghiệp vụ → `models` truy vấn SQL tham số hóa qua `config/database.js`.
Trong khung, các validator nghiệp vụ chưa được gắn vì chưa có đặc tả hoàn chỉnh; service chặn bằng 501.
Không thay service bằng kết quả thành công giả để demo. Phần riêng tư bị chặn 401 khi chưa có xác thực server.

`src/server.js` mở/đóng cổng; `src/app.js` lắp ứng dụng; không tạo server riêng cho mỗi chức năng.
Chỉ HTML và css/js/images/assets được phục vụ; tài liệu, .env, SQL và storage không phải tài nguyên web.

## SQL Server và SSMS

SSMS dùng để kết nối/kiểm tra SQL Server. Dùng SQL Authentication của môi trường nhóm, TCP/IP và cổng thực tế;
nếu dùng named instance phải xác định cổng phù hợp. Không sao chép cấu hình ASP.NET/Somee làm cấu hình Node.
Yến đã nhận nhiệm vụ chuẩn bị SQL/ERD ở GĐ1. Từ GĐ2, Huy tiếp nhận cấu trúc chung, ERD/từ điển và thứ tự script; mỗi chủ module hoàn thiện SQL và dữ liệu thử của mình. Giữ nguyên nội dung đã bàn, không ghi đè để làm sai lịch sử.
Hai tệp SQL hiện chủ động báo chưa triển khai: không thể dùng chúng để xác nhận đã có cơ sở dữ liệu nghiệp vụ.
Không tự chạy migration trên DB đang có dữ liệu; đọc hướng dẫn và sao lưu trước thay đổi có ảnh hưởng dữ liệu.

## Triển khai đã chọn

Ứng dụng dùng Vercel; xem [hướng dẫn](../docs/trien-khai/vercel.md). Kết nối SQL Server qua `mssql` trong `src/config/database.js`; không thêm Sequelize/SQLite làm lớp dữ liệu song song. Giữ nguyên mã đang hoạt động. Những điều chỉnh entrypoint/tài nguyên/upload thuộc đầu việc triển khai, chưa được xem là đã làm chỉ vì tài liệu này được cập nhật.

## Tài liệu triển khai tiếp

- [Bản đồ file, chủ module và thời điểm](../docs/architecture/file-map.md)
- [Danh mục API và trạng thái](../docs/api/README.md)
- [Giai đoạn 1](../docs/giai-doan-1/README.md)
- [Sáu giai đoạn](../docs/ke-hoach/6-giai-doan.md)

## Chia nhỏ theo trách nhiệm

Xem [bản đồ từng file](../docs/architecture/file-map.md). Điểm nối module/trang chỉ lắp các phần; xử lý nằm trong thư mục con theo chức năng. Giao diện sản phẩm/giỏ hiện có đã được tách thật; Studio/Admin và nghiệp vụ mới vẫn cần triển khai theo phân công. Mỗi đầu việc tiếp tục phân biệt GitHub, Báo cáo và Cả hai.

## Trách nhiệm SQL và bàn giao

Từ GĐ2, Huy điều phối schema/ERD/quan hệ và thứ tự script; chủ module tự viết, kiểm thử truy vấn/script/dữ liệu mẫu của mình. Yến chuẩn bị mã lớp kết nối mssql, pool, cấu hình mẫu và lỗi kết nối; phụ trách metadata/quyền file. Huy thiết lập SQL Server dùng chung, cấu hình kết nối ứng dụng thực tế và triển khai Vercel. [Quy trình migration](database/migrations/README.md) nêu đầu ra, phụ thuộc và cách cập nhật; merge main không tự chạy SQL.

Module độc lập ngày 04 dùng lớp kết nối ổn định đã có ở GĐ1; không chờ bản sửa lớp kết nối cũng bàn cuối ngày 04. Yến bàn mã/hướng dẫn cho Huy; thay đổi giao tiếp được bên nhận áp dụng từ ngày 05 hoặc theo mốc thống nhất trước. Huy bàn cấu hình mẫu/bằng chứng kết nối thực tế ngày 04 cho chủ module và Yến, secret qua kênh riêng.
