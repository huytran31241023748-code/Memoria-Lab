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

### Điểm vào Vercel và build frontend

Từ gốc chạy `npm run build` để tạo `public/`; tiếp tục sửa HTML/CSS/JS/ảnh tại vị trí nguồn đã phân, không sửa hoặc commit thư mục sinh tự động này. `app.js` ở gốc xuất Express cho Vercel, dùng `createApp({ serveFrontend: false })`; API giữ `/api/...`, frontend do CDN phục vụ. `backend/src/server.js` vẫn là điểm chạy local qua `npm start`/`npm run dev`. Root Directory của dự án Vercel là gốc repository. `vercel.json` khai báo riêng bước build tài nguyên tĩnh (`@vercel/static-build`, đầu ra `public/`) và Function Express (`@vercel/node`, điểm vào `app.js`); tuyến filesystem được xét trước tuyến API dự phòng. Node.js cố định dòng 24.x.

Sau build chạy `npm run check` và `npm test`. Kiểm tra local không xác nhận kết nối Azure từ Vercel; cần cấu hình môi trường/firewall và kiểm tra URL thật trước khi ghi deployment thành công. Các module còn trả 401/501 vẫn giữ đúng trạng thái, không được đổi thành thành công để deploy.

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

## Kết nối Azure SQL dùng chung

Môi trường phát triển dùng chung: `memorialab-dev-huy-jp.database.windows.net`, database `MemoriaLab_Dev`, cổng `1433`. Database chạy trên Azure, độc lập với máy Huy; SSMS chỉ là công cụ quản trị. Kết nối thành công chưa xác nhận bảng và dữ liệu nghiệp vụ đã đủ.

### 1. Đăng ký IP và nhận tài khoản

Mở https://api4.ipify.org bằng máy và mạng đang làm việc, gửi IPv4 cho Huy. Huy thêm đúng IP vào firewall Azure. Khi đổi mạng, nếu không kết nối được, gửi lại IP hiện tại; không cần tạo database mới. Huy gửi riêng mật khẩu tài khoản ứng dụng `memorialab_app`; không dùng tài khoản quản trị để cấu hình ứng dụng.

### 2. Tạo cấu hình trên máy thành viên

Trong VS Code, sao chép `backend/.env.example` thành `backend/.env`, đặt trực tiếp trong thư mục `backend`, không đặt trong `tests`. Nếu đã có `.env`, chỉ cập nhật phần SQL và giữ các cấu hình khác đang dùng.

```dotenv
SQL_SERVER=memorialab-dev-huy-jp.database.windows.net
SQL_PORT=1433
SQL_DATABASE=MemoriaLab_Dev
SQL_USER=memorialab_app
SQL_PASSWORD="MAT_KHAU_NHAN_RIENG_TU_HUY"
SQL_ENCRYPT=true
SQL_TRUST_SERVER_CERTIFICATE=false
```

Thay mật khẩu mẫu bằng mật khẩu nhận riêng; giữ giá trị trong dấu nháy kép. Mỗi biến chỉ xuất hiện một lần. Lưu file trước khi chạy. Không commit `.env` hoặc mật khẩu thật.

### 3. Cài và kiểm tra kết nối

Mở Terminal tại thư mục gốc có `package.json` và thư mục `backend`. Trên PowerShell Windows chạy:

```powershell
npm.cmd ci
npm.cmd run db:check
```

Nếu đã cài phụ thuộc đúng phiên bản thì chỉ chạy lệnh kiểm tra. Trên terminal không gặp lỗi PowerShell có thể dùng `npm ci` và `npm run db:check`.

Kết quả mong đợi là `Kết nối SQL Server thành công. Chưa xác nhận schema hoặc chức năng thương mại.` Gửi Huy kết quả cùng tên người kiểm tra; nếu lỗi, gửi phần lỗi Terminal, không gửi ảnh mật khẩu. Kiểm tra IP đã được cho phép, đường dẫn/file `.env`, mật khẩu và việc lưu file trước khi báo lỗi. Không đổi sang database local để coi như đã kiểm tra Azure.

### 4. Kết nối bằng SSMS khi cần

Chọn Database Engine, Server name `memorialab-dev-huy-jp.database.windows.net`, SQL Server Authentication, Login `memorialab_app` và mật khẩu nhận riêng. Trong Connection Properties nhập Connect to database là `MemoriaLab_Dev`; bật mã hóa và không bật Trust server certificate. Mở New Query từ đúng kết nối Azure, không dùng lại tab query đang nối localhost.

```sql
SELECT @@SERVERNAME AS server_name,
       DB_NAME() AS database_name,
       CURRENT_USER AS database_user;
```

Kết quả phải đúng máy chủ Azure, database `MemoriaLab_Dev` và tài khoản ứng dụng. Thành viên có thể làm việc qua backend mà không cần mở SSMS.

### 5. Bảng dữ liệu và bàn giao

Tài khoản ứng dụng được dùng đọc/ghi dữ liệu trong phạm vi đã cấp, không dùng để tự đổi cấu trúc database. Chủ module nộp SQL và dữ liệu thử tại `backend/database/migrations/`, kèm phụ thuộc, cách chạy và cách kiểm tra trong PR. Huy kiểm tra quan hệ/thứ tự, áp dụng vào Azure và công bố bảng, migration, dữ liệu thử đã sẵn sàng. Merge GitHub không tự chạy SQL. Không tự xóa bảng, chạy lại seed hoặc ghi đè dữ liệu nhóm đang sử dụng.

Yến nhận bằng chứng kết nối của Huy để bổ sung mục báo cáo 3.3.4; Huy tiếp tục nội dung migration 3.3.6. Hướng dẫn kỹ thuật ở GitHub không thay nội dung báo cáo tại Google Docs.
