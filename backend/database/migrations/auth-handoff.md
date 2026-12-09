# Bàn giao xác thực GĐ2 — mốc 18:00 ngày 08/12

## Phạm vi

FR-AUTH-01 và NFR-SEC-01/02: đăng ký, đăng nhập, đăng xuất, băm mật khẩu, phiên máy chủ, danh tính dùng chung và quyền Customer/Admin. Dùng hai Customer và một Admin để thử email trùng, sai đăng nhập, hết phiên và sai quyền. Nội dung hồ sơ, địa chỉ, đổi/khôi phục mật khẩu và email thuộc mốc 08:30 ngày 09/12, được tách khỏi bộ nộp này.

GET /api/auth/me là thao tác đọc danh tính từ phiên phục vụ header và các module; không triển khai sửa hồ sơ. account.html chỉ giữ khung, kiểm tra phiên và đăng xuất theo flow đã xác nhận. Khung route/service task sau đã có trên main được giữ nguyên trạng thái chưa triển khai; không công bố là chức năng của mốc 18h.

## 0. Hai môi trường và cách tự thử

Chủ module tự chạy SQL và seed trên SQL Server riêng, cấu hình backend kết nối đúng DB đó rồi thử auth. SSMS là công cụ quản trị. Kiểm tra server/database/tài khoản thực tế; chạy clone nhưng trỏ Azure vẫn đọc/ghi DB chung. Không bỏ FK hoặc tạo bảng cha giả để báo đạt. Sau khi Huy áp dụng/công bố Azure sẵn sàng, chủ module kiểm thử tích hợp và ghi thành lượt riêng.

### Cấu hình thử riêng hiện có trên máy

SQL Server local: 127.0.0.1:14333, instance SQLEXPRESS02, DB MemoriaLab_AuthTest. backend/.env.auth-local được Git bỏ qua; backend/.env Azure giữ nguyên. Tài khoản app local chỉ đọc/ghi/xem metadata, không CREATE TABLE/ALTER dbo. Người khác dùng server/cổng/tài khoản thực tế của máy mình, không sao chép secret hoặc ID local làm ID Azure.

Chạy từ gốc dự án:

~~~powershell
npm.cmd run db:check:auth-local
npm.cmd run test:auth-sql
npm.cmd run start:auth-local
~~~

Lệnh test chỉ nhận DB local chuyên thử, dùng schema và ba fixture đã có; không tạo bảng, nạp lại seed hoặc gửi email. Nó dọn riêng tài khoản phát sinh trong từng lượt và thu hồi phiên thử, giữ ba fixture gốc. start:auth-local mở /login.html ở cổng PORT (mặc định 3000); npm.cmd start thông thường vẫn đọc backend/.env.

## 1. Tệp và thứ tự phụ thuộc

| Bước | Tệp | Phụ thuộc và kết quả |
| --- | --- | --- |
| 1 | [auth-accounts-and-attempts.draft.sql](auth-accounts-and-attempts.draft.sql) | DB thử đã được phép; users và login_attempts |
| 2 | [auth-sessions.draft.sql](auth-sessions.draft.sql) | users.user_id INT; tạo auth_sessions và FK |
| 3 | [auth-seed-accounts.sql](auth-seed-accounts.sql) qua [seed-auth.js](../../scripts/seed-auth.js) | users; hai Customer/một Admin với ID SQL cấp và mật khẩu nhận riêng |
| 4 | [auth-verify.sql](auth-verify.sql) | Chỉ đọc: đối chiếu 19 cột của ba bảng, cùng metadata PK/FK/UNIQUE/CHECK/default/collation/IDENTITY |

Nếu dùng baseline chung đã tạo bảng, đối chiếu cấu trúc/quyền trước, không tạo lại hoặc ghi đè. Script phát triển .draft không xác nhận Huy đã chạy chính tệp đó trên Azure; Huy quản lý số/thứ tự migration và công bố bản đã áp dụng tại [README migrations](README.md). Không chạy DDL từ build/start/request hoặc dùng tài khoản app Azure tự sửa cấu trúc.

## 2. Dữ liệu và công cụ nạp

Wrapper cần auth-seed-support.js, tiện ích băm/validator/config và mssql trong cùng PR. SQL seed nhận tham số qua wrapper, không F5 trực tiếp khi chưa bind; không chép mật khẩu/hash vào SQL.

Cấu hình NODE_ENV=development, kết nối DB thử, AUTH_SEED_DATABASE_CONFIRM đúng tên DB thực tế; nhập riêng AUTH_SEED_CUSTOMER_A_PASSWORD, AUTH_SEED_CUSTOMER_B_PASSWORD, AUTH_SEED_ADMIN_PASSWORD. Ba mật khẩu khác nhau, đúng 8–16 ký tự đủ hoa/thường/số/ký tự đặc biệt. Wrapper băm bằng scrypt trước bind, không in mật khẩu/hash. Trên máy đã có fixture, không chạy lại seed để đổi mật khẩu.

~~~powershell
node --env-file=backend/.env.auth-local backend/scripts/seed-auth.js
~~~

| Fixture giả | Vai trò/trạng thái | ID local đã có |
| --- | --- | --- |
| khach.a@example.test | customer/active | 1 |
| khach.b@example.test | customer/active | 2 |
| admin.qa@example.test | admin/active | 3 |

ID trên là kết quả DB riêng, không ép ID trên máy khác/Azure. Huy/người được giao quyền nạp dữ liệu Azure và công bố ID thực tế cho các module.

## 3. Chạy lại và xử lý lỗi

- Hai script cấu trúc tạo khi thiếu/đối chiếu bảng đã có, không ALTER/DROP hoặc xóa dữ liệu. Lỗi trong transaction thì rollback, dừng và sửa script trước khi chạy lại.
- Seed một lần: trùng bất kỳ email fixture thì dừng/rollback, không ghi đè mật khẩu/role/status cũ. Lỗi collation 468 của bảng tạm đã được sửa theo collation users.email; thử seed lặp xác nhận dừng an toàn.
- Xác minh metadata không thay kiểm thử nghiệp vụ. Không dùng kết nối thành công để xác nhận đã có schema/tài khoản/phiên hoặc website hoạt động.

## 4. Hợp đồng xác thực cho chủ module

Đăng ký chuẩn hóa email ASCII trim/chữ thường, tên bắt buộc, phone tùy chọn; backend gán customer/active và không tạo phiên. Mật khẩu 8–16 Unicode code point đủ hoa/thường/số ASCII/dấu câu hoặc ký hiệu; không trim/cắt. Login kiểm tra cùng định dạng; email chưa đăng ký, sai mật khẩu hoặc locked cùng trả 401 INVALID_CREDENTIALS. Sai 5 lần/15 phút chặn 15 phút, không gia hạn chặn chỉ vì tiếp tục gọi.

Cookie HTTPS __Host-memoria_session; localhost development/test dùng memoria_session_dev; HttpOnly, SameSite=Lax, Path=/, không Domain. Idle 30 phút, tối đa 24 giờ. SQL chỉ giữ hash token. Đặt APP_BASE_URL đúng origin frontend đang dùng, SESSION_SECRET riêng tối thiểu 32 byte ngẫu nhiên; các instance dùng cùng secret. POST đăng ký/login/logout kiểm tra Origin hoặc Referer tin cậy; không tự mở CORS credentials.

requireAuth tra phiên/role/status từ SQL, gắn req.user={id,role}, không nhận danh tính client tự khai. Module gọi requireRole sau requireAuth và vẫn kiểm tra sở hữu/trạng thái tài nguyên. Chưa có phiên/hết phiên: 401; Customer vào Admin: 403; Admin tới handler chưa triển khai: 501, chỉ xác nhận vượt middleware. Cách gọi và ví dụ tại [hợp đồng API](../../../docs/api/README.md#các-module-dùng-chung-xác-thực-mốc-1800).

## 5. Kiểm thử và giới hạn

Chạy npm.cmd run check và npm.cmd test. Lượt SQL riêng trước đây có 15/15 ca HTTP/T-SQL đạt, xem [bằng chứng SQL local](../../../docs/kiem-thu/bang-chung/auth-sql-local-2026-12-09.json). Các kết quả trước khi tách phạm vi giữ nguyên phiên bản/môi trường; kết quả bản 18h sau tách ghi riêng tại [sổ kết quả](../../../docs/kiem-thu/ket-qua.csv) và [kế hoạch kiểm thử](../../../docs/kiem-thu/ke-hoach-va-mau-kiem-thu.md).

Chưa nghiệm thu xác thực trên Azure/Render/Vercel. Main mới chuyển /api qua Render; khi tích hợp phải kiểm tra origin công khai, cookie và các biến môi trường thực tế. Mail/Brevo, hồ sơ/địa chỉ/reset là task sau, không phải điều kiện nhận auth 18h. Không áp dụng DDL/seed hoặc gửi email trên DB chung trong lượt tách này.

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
