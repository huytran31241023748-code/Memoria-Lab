# Bàn giao SQL và dữ liệu thử tài khoản GĐ2

**Nơi nộp:** backend/database/migrations/, trên nhánh feature/auth-session, cùng PR của module auth. Theo thẻ QUAN TRỌNG GĐ2, chủ module tự chạy và sửa script trên SQL Server riêng, bàn bản đã thử để Huy rà/áp dụng Azure theo đợt rồi tự kiểm thử tích hợp lại. Phần tài khoản/phiên/thử sai đã chạy DDL/seed và 15 ca API với SQL riêng; script token đã tạo/đối chiếu metadata. Địa chỉ/email và tích hợp Azure chưa kiểm thử. Huy thống nhất số migration và thứ tự toàn nhóm trước khi gộp; không tự đặt số 001 trùng module khác.

## 0. Hai môi trường và cách tự thử

1. Dùng SQL Server cục bộ của mình, tài khoản có quyền tạo database/bảng; SSMS chỉ là công cụ kết nối. Có thể tạo database thử MemoriaLab_Local. Tài khoản này khác tài khoản ứng dụng Azure do Huy cấp.
2. Đọc các phụ thuộc ở mục 1. Trong SSMS, xác nhận máy chủ cục bộ và DB thử bằng SELECT @@SERVERNAME, DB_NAME(), CURRENT_USER trước khi Execute từng script cấu trúc theo thứ tự. Không tự bỏ khóa ngoại hoặc dựng bảng phụ thuộc giả để báo nghiệm thu thật.
3. Trong backend/.env, chỉ thay các biến SQL bằng server/cổng TCP thực tế, DB và tài khoản cục bộ; giữ APP_BASE_URL, SESSION_SECRET và cấu hình dịch vụ đang dùng. Không mặc định mọi instance SQL Express chạy cổng 1433. Cấu hình chứng chỉ cục bộ không thay cấu hình Azure encrypt=true/trustServerCertificate=false.
4. Từ gốc dự án chạy npm.cmd run db:check; thành công chỉ xác nhận kết nối. Chạy schema rồi seed theo mục 1–2; auth-verify.sql đối chiếu metadata trước khi chạy backend để thử chức năng. Hai seed nhận tham số/hash từ wrapper Node, không F5 trực tiếp khi chưa bind. Không chép mật khẩu vào SQL để tiện Execute.
5. Chạy npm.cmd start, thử đọc/ghi, dữ liệu sai, quyền và trạng thái tài khoản. Sửa .env thì dừng backend bằng Ctrl+C và khởi động lại. npm.cmd ci chỉ cần khi mới lấy dự án hoặc dependency thay đổi. Lưu môi trường, phiên bản/commit và bằng chứng thật trong docs/kiem-thu/ket-qua.csv; lỗi tại docs/kiem-thu/loi-va-kiem-tra-lai.csv. Working tree chưa commit phải ghi đúng như vậy.
6. Bản script/code/dữ liệu đã thử ổn định mới được bàn giao để Huy rà/áp dụng lên Azure. Khi Huy công bố phần sẵn sàng, đổi riêng biến SQL sang Azure, khởi động lại, kiểm tra kết nối rồi thử tích hợp lại; ghi thành lượt khác. ID trên DB riêng và Azure có thể khác nhau.

Chạy backend trong clone nhưng backend/.env còn trỏ memorialab-dev-huy-jp.database.windows.net/MemoriaLab_Dev vẫn đang đọc/ghi DB chung. Không dùng quyền app Azure để thử DDL hoặc tạo lại dữ liệu. Không cần chờ bảng trên Azure để tự thử phần auth đã đủ phụ thuộc ở DB riêng.

### Cấu hình thử riêng hiện có trên máy

Instance ADMIN\\SQLEXPRESS02 dùng TCP chỉ tại 127.0.0.1:14333, database MemoriaLab_AuthTest. Đã cấu hình TCP/SQL Authentication và khởi động lại riêng instance theo phép của người dùng. Tài khoản app local chỉ đọc/ghi/xem metadata; không có CREATE TABLE/ALTER dbo. Không mở firewall hoặc đổi instance khác/Azure.

backend/.env Azure được giữ nguyên; backend/.env.auth-local chứa cấu hình và mật khẩu thử riêng, bị Git bỏ qua. File này dựa trên .env.example; không có khóa SMTP. Người khác tự tạo cấu hình cục bộ của mình, không chép mật khẩu/ID từ máy này. Muốn dùng bộ integration riêng cần SQL_SERVER=127.0.0.1, SQL_DATABASE=MemoriaLab_AuthTest, AUTH_SQL_TEST_DATABASE_CONFIRM=MemoriaLab_AuthTest, APP_BASE_URL=http://localhost:3000 và đủ biến seed đã nêu ở mục 2. Cổng/tài khoản SQL theo máy thực tế.

Từ gốc dự án:

~~~powershell
npm.cmd run db:check:auth-local
npm.cmd run test:auth-sql
npm.cmd run start:auth-local
~~~

Lệnh test mở server tạm, dùng SQL thật không mock, thử với ba fixture đã seed và email giả theo từng lượt; dọn riêng tài khoản vừa đăng ký/khóa đếm, thu hồi phiên thử sau chạy. Lệnh không nạp lại seed, tạo bảng hoặc gửi email. Bộ test chỉ cho DB local chuyên thử nêu trên, không dùng để thử Azure. Lệnh start dùng cổng PORT (mặc định 3000), mở /login.html; dừng server cũ trên cổng này trước khi chạy. npm.cmd start thông thường vẫn dùng backend/.env hiện tại.

## 1. Tệp và thứ tự phụ thuộc

| Phạm vi | Tệp | Phải có trước | Kết quả |
| --- | --- | --- | --- |
| Xác thực 18:00 — bước 1 | [auth-accounts-and-attempts.draft.sql](auth-accounts-and-attempts.draft.sql) | Database phát triển đã được phép | users và login_attempts |
| Xác thực 18:00 — bước 2 | [auth-sessions.draft.sql](auth-sessions.draft.sql) | users.user_id INT PK | auth_sessions, FK users |
| Dữ liệu xác thực | [auth-seed-accounts.sql](auth-seed-accounts.sql) | users; chạy qua wrapper seed-auth.js | Hai Customer và một Admin với ID SQL cấp |
| Token khôi phục | [auth-password-reset.draft.sql](auth-password-reset.draft.sql) | users, auth_sessions | password_reset_requests; chỉ lưu hash token |
| Địa chỉ | [auth-addresses.draft.sql](auth-addresses.draft.sql) | users và provinces(province_code) do phần vận chuyển bàn | addresses, FK users/provinces, unique có lọc is_default |
| Dữ liệu địa chỉ | [auth-seed-addresses.sql](auth-seed-addresses.sql) | Bộ tài khoản trên, addresses, mã tỉnh có trong provinces | Hai địa chỉ giả tách chủ sở hữu A/B; mỗi người có một mặc định |
| Email dùng chung | [auth-email-outbox.draft.sql](auth-email-outbox.draft.sql) | users và orders của phần đơn hàng | email_outbox đúng tên/cột QUY ƯỚC CHUNG; Huy/Yến đối chiếu với script email đã có để chọn một nguồn |
| Xác minh sau từng lượt | [auth-verify.sql](auth-verify.sql) | Phần schema tương ứng đã áp dụng | Chỉ đọc metadata; core_only=1 kiểm tra 19 cột xác thực, =0 kiểm tra 43 cột cả sáu bảng |

Có thể áp dụng/xác nhận phần xác thực và seed tài khoản trước; không chờ địa chỉ, orders hoặc email. Seed địa chỉ thực hiện lượt sau, không chạy lại seed tài khoản. Không yêu cầu có phiên/token đang hoạt động trong seed: đăng nhập và yêu cầu khôi phục sẽ tự tạo dữ liệu qua backend.

## 2. Dữ liệu và công cụ nạp

SQL chứa dữ liệu giả nằm trong hai tệp seed ở trên. Wrapper Node trong cùng PR nạp SQL và bind tham số; không F5 trực tiếp tệp seed khi chưa bind, không chép mật khẩu/hash thật vào SQL.

Phụ thuộc chạy seed tài khoản: backend/scripts/seed-auth.js, backend/scripts/auth-seed-support.js, tiện ích auth/password.js, validator auth/input-rules.js, cấu hình database/env và mssql của dự án. Phải bàn code cùng PR, không chỉ chọn riêng SQL rồi thiếu tiện ích băm.

Chủ module cấu hình riêng NODE_ENV=development, các biến kết nối tới SQL Server riêng và AUTH_SEED_DATABASE_CONFIRM đúng tên database thực tế. Trên Azure, việc nạp dữ liệu chung do Huy/người được giao quyền thực hiện. Ba biến AUTH_SEED_CUSTOMER_A_PASSWORD, AUTH_SEED_CUSTOMER_B_PASSWORD, AUTH_SEED_ADMIN_PASSWORD nhận mật khẩu thử riêng, khác nhau, đủ 8–16 ký tự với hoa/thường/số/ký tự đặc biệt. Script băm bằng scrypt trước bind; không in mật khẩu/hash.

Sau khi schema và quyền đã sẵn sàng, người được phép chạy từ gốc dự án:

~~~powershell
node --env-file=backend/.env backend/scripts/seed-auth.js
~~~

| Fixture | Email giả | Vai trò | Mã công bố sau chạy |
| --- | --- | --- | --- |
| Customer A | khach.a@example.test | customer/active | user_id trong JSON trả về; chưa seed nên chưa có ID thật |
| Customer B | khach.b@example.test | customer/active | user_id khác A trong JSON trả về |
| Admin | admin.qa@example.test | admin/active | user_id của dòng admin trong JSON trả về |

Không ép ID về ví dụ 25/26/27. Chủ module ghi ID thực tế trên DB riêng vào kết quả local; Huy ghi ID trên Azure vào bản công bố sẵn sàng cho các chủ module. Không mặc định hai môi trường cấp cùng ID. Các email example.test không phải hộp thư gửi/nhận thật; kiểm thử SMTP dùng hộp thư được phép riêng, không đưa dữ liệu cá nhân vào bộ seed công khai.

Đợt địa chỉ dùng wrapper backend/scripts/seed-auth-addresses.js và cùng auth-seed-support.js. Cần thêm AUTH_SEED_PROVINCE_CODE là mã nhóm công bố, đã có trong provinces; wrapper không tự đặt mã hoặc tạo tỉnh. Sau khi được phép:

~~~powershell
node --env-file=backend/.env backend/scripts/seed-auth-addresses.js
~~~

Mỗi Customer có một địa chỉ giả với ward/detail ghi rõ kiểm thử, district NULL, is_default=true; phone 0900000000 là dữ liệu minh họa, không dùng giao hàng. Mã tỉnh được lấy từ danh mục đã có. JSON chỉ trả address_id/user_id/province_code/is_default để thử quyền A/B.

## 3. Chạy lại, lỗi và dữ liệu cũ

- Script cấu trúc chỉ tạo bảng chưa có, đối chiếu bảng đã có; không ALTER/DROP bảng hoặc xóa dữ liệu nhóm. Địa chỉ kế thừa kiểu/độ dài/collation province_code từ provinces, không tạo một kiểu mã riêng. Cần kiểm tra đầy đủ constraint/default/index sau chạy.
- Hai seed là thao tác một lần: trùng bất kỳ email thử hoặc Customer đã có địa chỉ thì dừng/rollback, không đổi mật khẩu, role hoặc địa chỉ mặc định cũ. Khi thông báo không xác nhận đủ dữ liệu, đọc/đối chiếu trước, không chạy lặp để thử vận may.
- Lỗi trong transaction rollback phần đang chạy. Sau commit giữ bảng/dữ liệu, rollback code nếu cần rồi bàn script sửa được duyệt; không DROP bảng để cập nhật.
- Sau đồng bộ main, create-tables.sql/seed.sql là baseline chung đã triển khai, không còn mẫu THROW giữ chỗ. Đọc trạng thái chung trong migrations/README.md; không chạy lại bộ tạo bảng hoặc seed chung lên Azure. Các file auth .draft giữ làm script phát triển riêng/đối chiếu; thay đổi cấu trúc đang dùng cần migration riêng được Huy rà. Không tạo cấu trúc từ build/start/request.

## 4. Email và giao tiếp dùng chung

Đã bỏ bảng auth_email_notifications riêng: code và script dùng email_outbox với email_id, user_id, order_id, event_key, kind, status, attempts, last_error, created_at, sent_at. email_id/user_id/order_id là INT; order_id NULL cho email tài khoản. Gửi lại giữ nguyên event_key, không tạo event mới. Huy/Yến rà độ dài/ràng buộc và tránh hai script tạo trùng bảng dùng chung.

Auth chỉ xử lý event_key bắt đầu auth: và kind password_reset/password_changed, order_id NULL. Trạng thái dùng pending/failed → sending → sent; không sửa email đơn hàng. Claim bằng UPDATE nguyên tử trước gọi SMTP; không giữ transaction SQL trong lúc gửi. Không thêm cột lease riêng. Worker bị ngắt khi sending cần bên vận hành đối chiếu rồi quyết định gửi lại, không tự reset mọi công việc đang gửi. SMTP có thể nhận thư trước khi kết quả sent được lưu, nên không cam kết đúng một lần gửi ở mức mạng.

Quên mật khẩu trả cùng HTTP 202/data.requested=true cho email chưa đăng ký, active hoặc locked. Một câu INSERT SELECT xếp việc cho tài khoản phù hợp; không trả số dòng hoặc đợi SMTP. Public message có điều kiện, không khẳng định email tồn tại hoặc thư đã gửi. Worker nhận công việc mới sinh token 32 byte, lưu hash, hạn 30 phút tính từ lúc sinh; không lưu token rõ trong outbox. Reset thành công đổi mật khẩu/thu hồi phiên/ghi email thông báo cùng transaction; notification accepted/pending chỉ là trạng thái gửi thông báo, không đảo kết quả đổi mật khẩu.

Yến cung cấp email chung bằng Nodemailer + Gmail SMTP + App Password; Huy cấu hình riêng; auth gọi sendEmail({to,subject,text}) và kiểm tra accepted. Phụ thuộc này hiện chưa bàn giao code/cấu hình chạy thật. Công cụ backend/scripts/retry-auth-notifications.js xử lý tối đa 20 email auth/lượt trên DB phát triển được phép, có AUTH_NOTIFICATION_DATABASE_CONFIRM. Huy/Yến cần nối worker phù hợp môi trường triển khai và kiểm soát lưu lượng gửi trước khi thử email/công bố chức năng. Không tự chạy worker/seed hoặc gửi thư thật trong lượt chuẩn bị này.

## 5. Xác nhận hai lượt kiểm thử

Trước khi nộp bản SQL đã chốt, chủ auth tự tạo schema/seed và kiểm thử trên SQL Server riêng: đăng ký, email trùng sau chuẩn hóa, login, sai định dạng/thông tin, giới hạn thử sai, hai Customer/Admin, hết phiên và logout. Ghi các ca và phiên bản thực tế, không lấy test adapter giả lập làm kết quả SQL. Hồ sơ/địa chỉ/đổi mật khẩu phải có code triển khai và tự thử quyền A/B; email thử thật khi tiện ích được bàn giao. Thiếu script phụ thuộc thì ghi rõ phần bị chặn và chủ module cần cung cấp, vẫn tiếp tục phần xác thực đã độc lập.

Sau khi nhận bản đã thử, Huy rà/áp dụng Azure và ghi tệp/commit, bảng/ràng buộc, ID fixture, quyền đọc/ghi và phần còn thiếu vào migrations/README.md. Chủ module cập nhật ERD/từ điển phần thay đổi để Huy rà nhất quán. Khi môi trường chung sẵn sàng, chủ auth tự kiểm thử lại qua Azure/bản tích hợp; ghi riêng kết quả SQL Server local và Azure/Vercel tại docs/kiem-thu/ket-qua.csv.

Kết quả 09/12 trên SQL Server riêng: ba script tài khoản/thử sai, phiên, token chạy thành công và chạy lại không ghi đè; seed tài khoản thành công sau sửa lỗi collation 468. ID local A=1/B=2/Admin=3. auth-verify.sql đối chiếu 19 cột auth và 5 cột token khớp; CHECK/FK đang bật và trusted. 15/15 ca HTTP/T-SQL thật đạt, không bỏ qua; xem [bằng chứng](../../../docs/kiem-thu/bang-chung/auth-sql-local-2026-12-09.json). Metadata token không thay nghiệm thu luồng reset/email.

Giới hạn của bản auth b32b08e: chưa chạy addresses/seed địa chỉ/email_outbox vì ở lượt thử đó chưa có bộ phụ thuộc dùng được. Sau đồng bộ main 83de52b, baseline chung đã có users, orders, provinces, addresses và email_outbox; Huy công bố đã áp dụng bộ 46 bảng/dữ liệu nền lên Azure, chưa nạp tài khoản thử hoặc nghiệm thu auth. Không coi thông tin cũ là yêu cầu tạo lại bảng; đối chiếu cấu trúc thực tế và quyền trước khi nạp dữ liệu thử theo phân công, rồi kiểm thử Azure riêng. Lượt ghép code này không tự chạy DDL/seed hoặc gửi email trên DB chung. Hồ sơ/CRUD địa chỉ/đổi mật khẩu bằng phiên còn khung, SMTP và Azure/Vercel của auth chưa nghiệm thu; không ghi toàn bộ GĐ2 đã hoàn thành.

### Đối chiếu bản công bố SQL chung khi nhận bàn giao

Nguồn trạng thái Azure là mục database chung do Huy cập nhật trong [README migrations](README.md), không phải một bảng xác nhận riêng của auth. Bản công bố được đối chiếu khi ghép main 83de52b ghi baseline 46 bảng/dữ liệu nền đã có, chưa ghi SHA chính xác của SQL đã áp dụng, chưa seed tài khoản thử và chưa nghiệm thu auth. Các script auth .draft là bộ phát triển đã thử riêng, không xác nhận Huy đã chạy chính các tệp đó trên Azure.

Trước kiểm thử Azure, đối chiếu users/login_attempts/auth_sessions và quyền ứng dụng, nạp fixture theo phân công rồi công bố ID thực tế. Phần địa chỉ đối chiếu addresses/provinces và mã tỉnh đã có trước seed A/B; phần reset đối chiếu password_reset_requests/email_outbox và dịch vụ email/worker. Không chạy lại cấu trúc trên DB chung hoặc seed token đang hoạt động. Kết quả auth/địa chỉ/reset và phần còn thiếu ghi tại sổ kiểm thử theo từng môi trường; không dùng ghi chú này để tự xác nhận trạng thái triển khai chung.

## 6. Xem tài khoản và dùng Admin trên DB thử

Website auth-local lưu đăng ký vào MemoriaLab_AuthTest của ADMIN\\SQLEXPRESS02, không phải Azure MemoriaLab_Dev. Trong SSMS chọn server ADMIN\\SQLEXPRESS02, Windows Authentication, New Query trên database thử rồi chạy:

~~~sql
USE MemoriaLab_AuthTest;
SELECT user_id, email, display_name, phone, role, status, created_at, updated_at
FROM dbo.users
ORDER BY created_at DESC, user_id DESC;
~~~

Không SELECT * để chép hash mật khẩu vào ảnh/báo cáo. role=admin là vai trò ứng dụng, không cấp tài khoản đăng nhập hay quyền quản trị SQL Server. Quyền xem dữ liệu SSMS do tài khoản SQL/Windows đang kết nối quyết định.

Bộ seed local đã có admin.qa@example.test; mật khẩu xem riêng biến AUTH_SEED_ADMIN_PASSWORD trong backend/.env.auth-local, không đưa vào tài liệu. Muốn có Admin mới trên DB thử: đăng ký tài khoản qua website để backend chuẩn hóa email và băm mật khẩu, rồi người quản trị DB local cấp vai trò bằng email chính xác:

~~~sql
USE MemoriaLab_AuthTest;
DECLARE @email VARCHAR(254) = 'email_da_dang_ky@example.com';
UPDATE dbo.users
SET role = 'admin', updated_at = SYSUTCDATETIME()
WHERE email = LOWER(LTRIM(RTRIM(@email)));
IF @@ROWCOUNT <> 1
    THROW 51120, N'Không tìm thấy đúng một tài khoản đã đăng ký. Chưa cấp Admin.', 1;
SELECT user_id, email, role, status FROM dbo.users
WHERE email = LOWER(LTRIM(RTRIM(@email)));
~~~

Sau đó đăng nhập bằng tài khoản vừa được cấp quyền. Không nhận role=admin từ biểu mẫu đăng ký; backend luôn tạo Customer. Không chèn mật khẩu rõ vào password_hash. Trên Azure chung, người quản trị được giao quyền thực hiện cấp vai trò; không tự sửa quyền tài khoản nhóm. Dashboard và quản lý người dùng trên website vẫn còn khung, có Admin không đồng nghĩa những trang đó đã triển khai.
