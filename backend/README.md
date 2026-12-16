# Nền tảng backend Memoria Lab

> Backend hiện triển khai trên Render. Frontend Vercel chuyển tiếp API theo [hướng dẫn triển khai hiện hành](../docs/trien-khai/vercel.md). Các ghi chú kiểm thử và cấu hình thử theo giai đoạn được giữ bên dưới để đối chiếu.

## Cài và chạy

1. Cài Node.js 24 trở lên. Từ thư mục gốc repository chạy `npm ci`.
2. Sao chép `backend/.env.example` thành `backend/.env`; khi tự phát triển/kiểm thử, điền cấu hình SQL Server riêng. Kết nối Azure chung chỉ dùng cho lượt tích hợp đã sẵn sàng.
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

Theo thẻ QUAN TRỌNG GĐ2, chủ module tự chạy SQL/seed và kiểm thử trên SQL Server riêng trước, bàn bản đã thử để Huy rà/áp dụng Azure theo đợt, rồi tự thử tích hợp lại. Hướng dẫn Azure dưới đây dành cho môi trường chung, không thay bước tự chuẩn bị DB riêng. Xem [cách tự thử auth](database/migrations/auth-handoff.md#0-hai-môi-trường-và-cách-tự-thử): SSMS chọn đúng DB cục bộ, backend/.env dùng tài khoản/cổng local thực tế. Chỉ cài SSMS hoặc chỉ chạy code trong clone chưa tạo môi trường SQL riêng; .env trỏ Azure vẫn đang dùng dữ liệu chung.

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

Tài khoản ứng dụng Azure được dùng đọc/ghi dữ liệu trong phạm vi đã cấp, không dùng để tự đổi cấu trúc database. Chủ module tự chạy SQL và dữ liệu thử trên DB riêng trước, nộp bản đã thử tại `backend/database/migrations/`, kèm phụ thuộc, cách chạy và kết quả thực tế trong PR. Huy kiểm tra quan hệ/thứ tự, áp dụng vào Azure và công bố bảng, migration, dữ liệu thử đã sẵn sàng; chủ module tự kiểm thử tích hợp lại. Hai lượt phải ghi riêng môi trường, phiên bản/commit và kết quả tại `docs/kiem-thu/ket-qua.csv`. Merge GitHub không tự chạy SQL. Không tự xóa bảng, chạy lại seed hoặc ghi đè dữ liệu nhóm đang sử dụng. ID dữ liệu ở DB riêng không mặc định giống Azure.

Yến nhận bằng chứng kết nối của Huy để bổ sung mục báo cáo 3.3.4; Huy tiếp tục nội dung migration 3.3.6. Hướng dẫn kỹ thuật ở GitHub không thay nội dung báo cáo tại Google Docs.

## Nền phiên xác thực GĐ2

**Phạm vi mốc 18:00:** đăng ký/login/logout, băm mật khẩu, phiên và quyền Customer/Admin; GET /me đọc danh tính cho header. Đã có kết quả SQL riêng, chưa nghiệm thu Azure/Render/Vercel. Hồ sơ/địa chỉ/đổi hoặc khôi phục mật khẩu và email thuộc mốc sau.

### Chính sách auth đã xác nhận

- Email ASCII được trim và chuyển chữ thường; giữ dấu chấm và phần +tag. Đăng ký, login và khóa đếm dùng cùng hàm chuẩn hóa. SQL có UNIQUE tương ứng để chống đăng ký trùng đồng thời.
- Đăng ký cần tên hiển thị 1–100 code point, điện thoại tùy chọn; nếu có điện thoại thì đúng 10 số bắt đầu bằng 0. Role/status/ID không nhận từ client; server tạo Customer active. Đăng ký thành công 201 chưa cấp phiên, giao diện chuyển đăng nhập.
- **Mật khẩu 8–16 code point**, tối thiểu một chữ hoa, một chữ thường, một số ASCII và một dấu câu/ký hiệu. Không trim/cắt; khoảng trắng không tính là ký tự đặc biệt. Backend từ chối Unicode lỗi/ký tự điều khiển. Theo cập nhật ngày 09/12, login cũng kiểm tra định dạng trước so khớp mật khẩu gốc; tài khoản cũ ngoài quy tắc này cần khôi phục để đổi mật khẩu.
- Mật khẩu sai trả 401 và có thể nhập lại ngay. Luồng hiện tại bỏ qua bộ đếm khóa 15 phút theo email. Tài khoản bị Admin khóa vẫn bị từ chối.
- scrypt N=131072/r=8/p=1, salt ngẫu nhiên riêng, kết quả 64 byte; mỗi process giới hạn hai KDF đồng thời để bảo vệ bộ nhớ. Đây không thay bộ đếm thử sai trong SQL. Email không tồn tại/hash lỗi vẫn qua phép băm giả cùng chi phí trước phản hồi chung.

### Cấu hình và cách gọi

`APP_BASE_URL` là origin thực tế của ứng dụng; development dùng localhost HTTP, URL công khai dùng HTTPS. Cookie phiên là mã ngẫu nhiên được tra bằng hash, không chứa ID/role. `SESSION_SECRET` được giữ trong cấu hình thử để đối chiếu HMAC của bộ đếm lịch sử.

POST đăng ký/login yêu cầu Origin đúng APP_BASE_URL, hoặc Referer có cùng origin nếu thiếu Origin; thiếu cả hai/Origin null/nguồn khác bị chặn trước SQL. Logout có cookie áp dụng cùng kiểm tra trước tra/gia hạn/thu hồi phiên; không cookie trả 401. JSON gửi với Content-Type application/json. Không tự bật header CSRF mới hoặc CORS có credentials trên toàn bộ module khác.

HTTPS dùng cookie `__Host-memoria_session`, localhost development/test dùng `memoria_session_dev`; HttpOnly, SameSite=Lax, Path=/, không Domain. SQL chỉ giữ SHA-256 mã phiên. Idle 30 phút, tối đa 24 giờ; gia hạn không vượt hạn tuyệt đối hoặc làm sống lại phiên đã thu hồi. Login lại thay mã và thu hồi cookie hiện tại; logout thu hồi phiên rồi xóa cookie.

`requireAuth` chỉ tra SQL tại route cần xác thực và có cookie, gắn `req.user={id,role}` cùng `req.auth` nội bộ từ dữ liệu server. Mọi request dùng phiên kiểm tra lại role/status hiện tại. Các module không lấy ID/role do body/query/header/localStorage tự khai. `GET /api/auth/me` chỉ trả ID/email/role/tên/điện thoại của chủ phiên với Cache-Control no-store.

### SQL và seed bàn người quản lý cấu trúc

1. [Schema tài khoản và thử sai bản thảo](database/migrations/auth-accounts-and-attempts.draft.sql).
2. [Schema phiên bản thảo](database/migrations/auth-sessions.draft.sql), chạy sau users.
3. [Xác minh auth](database/migrations/auth-verify.sql) chỉ đọc 19 cột và metadata ba bảng của mốc 18h. Cách chạy/phụ thuộc và xử lý lỗi tại [phiếu bàn giao](database/migrations/auth-handoff.md).
4. [Script seed auth](scripts/seed-auth.js) chuẩn bị hai Customer và một Admin giả; chủ module tự chạy trên database riêng đã có schema, việc nạp Azure chỉ do Huy/người được giao quyền thực hiện. Nhập riêng `AUTH_SEED_DATABASE_CONFIRM` đúng tên DB và ba biến mật khẩu riêng `AUTH_SEED_CUSTOMER_A_PASSWORD`, `AUTH_SEED_CUSTOMER_B_PASSWORD`, `AUTH_SEED_ADMIN_PASSWORD`. Mật khẩu phải đúng quy tắc 8–16, khác nhau; script dừng/rollback nếu email đã có, không ghi đè tài khoản. Không đưa các giá trị này lên GitHub hoặc log.
5. Sau khi được phép và cấu hình riêng, chạy từ gốc `node --env-file=backend/.env backend/scripts/seed-auth.js` nếu .env trỏ DB thử. Trên máy hiện tại dùng `node --env-file=backend/.env.auth-local backend/scripts/seed-auth.js`; đã chạy thành công một lần, không chạy lại để ghi đè ba fixture.

### Kiểm thử

Từ gốc chạy `npm.cmd run check` và `npm.cmd test`. Test auth ở `backend/tests/auth-*.test.js` bao phủ validation, crypto, phiên và luồng HTTP với adapter giả. SQL isolation/khóa/index/thời gian và quyền database vẫn phải kiểm thử thật sau khi kết nối được môi trường được duyệt. Tạo hai khách và Admin trên DB thử, kiểm tra email trùng/race, 5 lượt sai/race, hết chặn, idle/absolute, locked, đổi cookie và logout. Không dùng kết quả local để ghi đã nghiệm thu Azure/Vercel; chưa đo tải scrypt trên Vercel.

Test runner chạy lần lượt các file để tránh nhiều process đồng thời cấp phát scrypt trên máy phát triển; các ca Promise.all thử race vẫn chạy trong file. Không hạ tham số hash hoặc bỏ test để vượt lỗi tài nguyên. Test seed dùng pool giả lập, không nạp dữ liệu thật khi chạy npm test.

### Chạy auth với SQL Server riêng trên máy

Giữ backend/.env Azure; cấu hình thử riêng ở backend/.env.auth-local bị Git bỏ qua. Máy hiện dùng 127.0.0.1:14333, instance SQLEXPRESS02, DB MemoriaLab_AuthTest. Tài khoản app local chỉ đọc/ghi, không đổi cấu trúc. Không đưa file này hoặc mật khẩu lên repository. Xem [điều kiện tạo/cấu hình DB thử](database/migrations/auth-handoff.md#cấu-hình-thử-riêng-hiện-có-trên-máy).

~~~powershell
npm.cmd run db:check:auth-local
npm.cmd run test:auth-sql
npm.cmd run start:auth-local
~~~

Lệnh start mở website tại http://localhost:3000, trang /login.html; dừng server cũ cùng cổng nếu còn chạy. Lệnh test SQL tách khỏi npm test, yêu cầu schema và ba fixture đã có, AUTH_SQL_TEST_DATABASE_CONFIRM=MemoriaLab_AuthTest; chỉ chấp nhận DB local 127.0.0.1 chuyên thử, không gửi email. 15/15 ca đã đạt, gồm race đăng ký và sáu lần sai đồng thời; xem [bằng chứng](../docs/kiem-thu/bang-chung/auth-sql-local-2026-12-09.json). Bộ kiểm tra dọn tài khoản đăng ký trong từng lượt và thu hồi phiên thử, giữ ba fixture ban đầu. Tài khoản Admin qua middleware tới dashboard 501 chỉ chứng minh quyền, không xác nhận dashboard hoạt động. npm.cmd start thường vẫn đọc backend/.env và có thể trỏ Azure.

Header kiểm tra phiên server trên mọi trang: khách thấy Đăng nhập/Đăng ký trước tìm kiếm/giỏ hàng, có phiên thay hai chữ bằng icon người dẫn trực tiếp account.html. Không có menu xổ xuống. account.html có hồ sơ, sổ địa chỉ và đổi mật khẩu chính chủ; khách phải đăng nhập, có phiên có thể đăng xuất. Mở login khi đã đăng nhập hiện trạng thái tương ứng. Xem [hướng dẫn SSMS, dữ liệu đăng ký và Admin thử](database/migrations/auth-handoff.md#6-xem-tài-khoản-và-dùng-admin-trên-db-thử). Vai trò Admin của website không thay quyền truy cập SQL Server.

### Ảnh đại diện và R2 — task quản lý tài khoản

Avatar dùng bucket R2 riêng tư của nhóm. Trên máy thử, `backend/.env.auth-local` phải có bốn biến `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` thuộc cùng tài khoản/token; khóa thật không để trong `.env.example`. Đã xác minh một ảnh mẫu tải/đọc/xóa được trên R2 bằng cặp khóa trong Doc nhóm. Trình duyệt vẫn bị CORS 403: người quản trị bucket cần thêm policy qua R2 → bucket → Settings → CORS Policy cho đúng các origin sử dụng. Cấu hình tối thiểu dự kiến (đối chiếu URL triển khai thực tế trước khi áp dụng):

```json
[
  {
    "AllowedOrigins": ["http://localhost:3000", "http://localhost:3001", "https://memorialab.vercel.app"],
    "AllowedMethods": ["PUT", "GET"],
    "AllowedHeaders": ["Content-Type"],
    "MaxAgeSeconds": 3600
  }
]
```

Bucket vẫn riêng tư; CORS chỉ cho trình duyệt dùng URL ký hợp lệ. Sau khi lưu policy, thử lại OPTIONS/PUT trên trình duyệt và lưu kết quả vào sổ kiểm thử. Tài khoản R2 ứng dụng hiện không có quyền đọc/chỉnh policy, nên chủ bucket thực hiện bước này.

### Khôi phục mật khẩu và Brevo — task quản lý tài khoản

Dùng dịch vụ `sendEmail({to,subject,text})` của Yến qua Brevo HTTPS, không dùng Gmail SMTP/Nodemailer. Điền riêng `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, `BREVO_SENDER_NAME` theo mục kết nối email trong Doc nhóm; không chép khóa vào Git. Cấu hình local dùng `backend/.env.auth-local` được Git bỏ qua; môi trường triển khai do Huy cấu hình. `APP_BASE_URL` phải là origin website để tạo link đúng môi trường. Xác nhận đúng SQL riêng trước khi thử gửi.

`password-reset.html` gửi yêu cầu và tiếp nhận link email. API trả chung dù email chưa tồn tại, xếp thư vào SQL và xử lý nền. Backend chạy bằng `src/server.js` khởi động worker; khi có cấu hình Brevo sẽ kiểm tra hàng đợi auth mỗi 30 giây và sau request. Chạy app qua adapter không khởi động server này cần một tiến trình worker riêng trước khi coi email đã hoạt động. Không tạo bảng từ startup/request. Lỗi gửi giữ công việc, mật khẩu đã đổi không bị rollback; xác nhận provider nhận thư không bảo đảm thư vào inbox. Kiểm tra hộp thư và spam trong lượt thử thật.

Bộ kiểm thử dưới đây chỉ chạy trên SQL riêng có baseline đầy đủ, kế thừa bảng reset/outbox và FK thật. Không gửi email ra ngoài: HTTP Brevo được giả lập, tài khoản thử tự tạo và dọn.

```powershell
$env:SQL_DATABASE='MemoriaLab_AddressTest'
$env:APP_BASE_URL='http://localhost:3001'
$env:AUTH_NOTIFICATION_DATABASE_CONFIRM='MemoriaLab_AddressTest'
node --env-file=backend/.env.auth-local --test backend/tests/auth-reset-sql.integration.js
```

Sau đó chạy `npm.cmd run check`, `npm.cmd test`, `npm.cmd run build`. Kết quả SQL riêng và provider giả lập ghi tại [sổ kiểm thử](../docs/kiem-thu/ket-qua.csv); không thay xác nhận Azure/Render hoặc email thật. Công cụ gửi lại thủ công `scripts/retry-auth-notifications.js` chỉ nhận `NODE_ENV=development` và xác nhận đúng tên DB; lệnh này gửi thư thật nếu có cấu hình, không dùng làm test giả lập.
