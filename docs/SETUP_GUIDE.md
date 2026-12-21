# Setup Guide — Cài đặt và chạy Memoria Lab

Hướng dẫn cho người mới dùng Windows và PowerShell. Kết quả mục tiêu là chạy website bằng Node.js, đọc dữ liệu từ SQL Server cục bộ và đăng nhập bằng tài khoản thử. Có thể mở [bản website triển khai](https://memorialab.vercel.app/) để xem hệ thống trước khi cài. Các luồng có dùng dịch vụ ngoài được cấu hình ở bước 8.

## 1. Cài công cụ

| Công cụ | Cách chuẩn bị |
| --- | --- |
| Git | Cài [Git for Windows](https://git-scm.com/download/win). Dùng PowerShell mở sau khi cài. |
| Node.js và npm | Cài [Node.js 24.x](https://nodejs.org/en/download) bằng bộ cài dành cho Windows. Bộ cài cung cấp npm. Repo khai báo `engines.node = 24.x`. |
| SQL Server | Cài Database Engine bản Express hoặc Developer phục vụ môi trường thử. Giữ tên instance mà bộ cài hiển thị để kết nối ở bước 3. [Hướng dẫn Microsoft](https://learn.microsoft.com/en-us/sql/database-engine/install-windows/install-sql-server). |
| SSMS | Cài riêng [SQL Server Management Studio](https://learn.microsoft.com/en-us/ssms/install/install). SSMS là công cụ kết nối và chạy truy vấn. |
| Trình soạn thảo | Dùng Visual Studio Code hoặc một trình soạn thảo văn bản để sửa `backend/.env`. |

Mở PowerShell mới và kiểm tra:

```powershell
git --version
node --version
npm.cmd --version
```

`node --version` cần bắt đầu bằng `v24.`. Có thể dùng `npm` trong Command Prompt. Các ví dụ dùng `npm.cmd` để chạy ổn định cả khi PowerShell chặn `npm.ps1`.

## 2. Tải mã nguồn và cài thư viện

Mở PowerShell ở thư mục muốn lưu dự án:

```powershell
git clone https://github.com/huytran31241023748-code/Memoria-Lab.git
Set-Location Memoria-Lab
npm.cmd ci
```

Đây là thư mục gốc, có `package.json`, `package-lock.json` và thư mục `backend`. Các lệnh npm bên dưới chạy tại đây. Nếu lệnh cài thư viện thất bại, kiểm tra phiên bản Node, kết nối mạng và vị trí PowerShell trước khi thử lại.

## 3. Chuẩn bị SQL Server riêng

1. Mở SSMS, chọn **Database Engine**, kết nối bằng **Windows Authentication** với instance vừa cài. Thử `localhost` cho instance mặc định hoặc `localhost\SQLEXPRESS` nếu đó là tên do bộ cài hiển thị. Dùng tài khoản quản trị local khi tạo database và chạy các tệp cấu trúc. [Cách kết nối trong SSMS](https://learn.microsoft.com/en-us/sql/sql-server/connect-to-database-engine).
2. Trong **Object Explorer → Databases → New Database**, tạo database tên `MemoriaLab_Local`. Trong cửa sổ truy vấn, chọn database này ở ô cạnh nút **Execute**. Chạy `SELECT DB_NAME() AS database_name;` và xác nhận kết quả là `MemoriaLab_Local` trước khi chạy tệp SQL.
3. Ứng dụng kết nối SQL qua TCP và dùng SQL Login riêng. Nếu TCP/IP đang tắt, vào **SQL Server Configuration Manager → SQL Server Network Configuration → Protocols for [tên instance] → TCP/IP**, bật TCP/IP, kiểm tra cổng trong **IP Addresses**, rồi khởi động lại đúng dịch vụ SQL Server. Nếu dùng cổng động, tra cổng thực tế hoặc dùng cổng cố định còn trống. Kết nối thử bằng **Server name** dạng `tcp:127.0.0.1,1433`, thay 1433 bằng cổng thực. [Cấu hình TCP/IP](https://learn.microsoft.com/en-us/sql/relational-databases/sql-server-configuration-manager).
4. Nếu cần bật SQL Authentication, mở **Server Properties → Security → SQL Server and Windows Authentication mode** trên instance local của bạn, rồi khởi động lại dịch vụ khi thay đổi. Tại **Security → Logins → New Login**, tạo một SQL Login riêng, ví dụ `memorialab_local_app`, và tự đặt mật khẩu mạnh. Trong **User Mapping**, chọn riêng `MemoriaLab_Local`, cấp `db_datareader` và `db_datawriter`. Thử kết nối lại qua TCP bằng tài khoản này. [Chế độ xác thực SQL Server](https://learn.microsoft.com/en-us/sql/database-engine/configure-windows/change-server-authentication-mode).

Các bước trên dành cho SQL Server trên máy bạn. Dùng tài khoản quản trị local để chạy cấu trúc ở bước 4 và dùng tài khoản ứng dụng trong `.env`. Với Azure dùng chung, tra [sổ migration và môi trường áp dụng](../backend/database/migrations/README.md).

## 4. Tạo bảng, nạp dữ liệu và cập nhật database

Dùng database local vừa tạo và còn trống. Trong SSMS, mở từng tệp qua **File → Open → File**, chọn lại `MemoriaLab_Local` ở tab vừa mở và chạy **Execute** hoặc **F5**. Chạy lần lượt từ trái sang phải trong mỗi dòng. Gặp lỗi thì dừng ở tệp đó và đọc **Messages** trước khi chạy tiếp.

| Nhóm | Thứ tự chạy trong database mới |
| --- | --- |
| 1. Baseline và dữ liệu mẫu | [create-tables.sql](../backend/database/create-tables.sql) → [verify-schema.sql](../backend/database/verify-schema.sql) → [seed.sql](../backend/database/seed.sql) |
| 2. Tài khoản, địa chỉ và tệp | [auth-profile-fields.draft.sql](../backend/database/migrations/auth-profile-fields.draft.sql) → [auth-address-street.draft.sql](../backend/database/migrations/auth-address-street.draft.sql) → [006-uploads-files-schema.sql](../backend/database/migrations/006-uploads-files-schema.sql) → [auth-avatar.draft.sql](../backend/database/migrations/auth-avatar.draft.sql) |
| 3. Studio, giỏ hàng, QR, Liên hệ và sản phẩm | [007-studio-template-seed.sql](../backend/database/migrations/007-studio-template-seed.sql) → [008-studio-template-background-value.sql](../backend/database/migrations/008-studio-template-background-value.sql) → [009-cart-lines-without-design.sql](../backend/database/migrations/009-cart-lines-without-design.sql) → [010-memories-title.sql](../backend/database/migrations/010-memories-title.sql) → [011-payment-shipping-admin.sql](../backend/database/migrations/011-payment-shipping-admin.sql) → [012-product-photo-scope.sql](../backend/database/migrations/012-product-photo-scope.sql) → [013-contact-messages.sql](../backend/database/migrations/013-contact-messages.sql) → [014-admin-product-catalog.sql](../backend/database/migrations/014-admin-product-catalog.sql) |
| 4. File nguồn, thành phẩm và email | [021-design-version-source-files.sql](../backend/database/migrations/021-design-version-source-files.sql) → [022-file-processing-statuses.sql](../backend/database/migrations/022-file-processing-statuses.sql) → [015-order-print-files.sql](../backend/database/migrations/015-order-print-files.sql) → [016-email-outbox-retry-lease.sql](../backend/database/migrations/016-email-outbox-retry-lease.sql) → [017-design-version-file-ownership.sql](../backend/database/migrations/017-design-version-file-ownership.sql) → [018-email-idempotency-window.sql](../backend/database/migrations/018-email-idempotency-window.sql) → [019-order-print-file-lease.sql](../backend/database/migrations/019-order-print-file-lease.sql) → [020-file-verification-lease.sql](../backend/database/migrations/020-file-verification-lease.sql) |
| 5. Danh mục, đánh giá, địa giới, tài nguyên và giá bản in | [wishlist-items.sql](../backend/database/migrations/wishlist-items.sql) → [review-images.sql](../backend/database/migrations/review-images.sql) → [review-admin-reply.sql](../backend/database/migrations/review-admin-reply.sql) → [023-product-categories.sql](../backend/database/migrations/023-product-categories.sql) → [024-product-promotions.sql](../backend/database/migrations/024-product-promotions.sql) → [025-administrative-wards.sql](../backend/database/migrations/025-administrative-wards.sql) → [025-administrative-wards-seed.sql](../backend/database/migrations/025-administrative-wards-seed.sql) → [026-admin-studio-assets.sql](../backend/database/migrations/026-admin-studio-assets.sql) → [027-admin-studio-asset-media.sql](../backend/database/migrations/027-admin-studio-asset-media.sql) → [028-studio-approved-template-versions.sql](../backend/database/migrations/028-studio-approved-template-versions.sql) → [029-order-print-copy-pricing.sql](../backend/database/migrations/029-order-print-copy-pricing.sql) |
| 6. Địa chỉ, gợi ý và xác thực | [030-address-wards.sql](../backend/database/migrations/030-address-wards.sql) → [031-recommendation-events.sql](../backend/database/migrations/031-recommendation-events.sql) → [031-recommendation-events-verify.sql](../backend/database/migrations/031-recommendation-events-verify.sql) → [auth-otp-social.sql](../backend/database/migrations/auth-otp-social.sql) → [auth-account-removal.sql](../backend/database/migrations/auth-account-removal.sql) |
| 7. Dữ liệu Studio và xác minh cuối | [seed-studio-catalog-assets.sql](../backend/database/seed-studio-catalog-assets.sql) → [verify-product-discovery.sql](../backend/database/verify-product-discovery.sql) → [verify-studio-templates-assets.sql](../backend/database/verify-studio-templates-assets.sql) → [029-order-print-copy-pricing-verify.sql](../backend/database/migrations/029-order-print-copy-pricing-verify.sql) |

- `verify-schema.sql` kiểm tra 46 bảng của baseline ngay sau khi tạo. Đến cuối quy trình, dùng các tệp verify của tính năng tương ứng vì migration thay đổi cấu trúc baseline.
- Hai tệp Auth có hậu tố `.draft.sql` cho hồ sơ và địa chỉ, cùng tệp avatar trong bảng, là các bước được chỉ định của quy trình local này. Chỉ chạy đúng các tệp trong bảng. `create-tables.sql` và `seed.sql` đã bao gồm phần cần thiết của nhóm 001–004. Các fixture riêng, script COD 005 và các wrapper local theo tên máy không thuộc quy trình này.
- Nếu dùng `sqlcmd`, chỉ rõ server và database. Dùng `-b` để trả lỗi cho PowerShell, `-I` để bật `QUOTED_IDENTIFIER` cho chỉ mục có bộ lọc, và `-f 65001` để đọc tệp UTF-8. Ví dụ kiểm tra cấu trúc ngay sau baseline:

```powershell
sqlcmd -S "localhost" -E -C -b -I -f 65001 -d MemoriaLab_Local -i backend/database/verify-schema.sql
```

Dùng tên instance vừa cài thay cho `localhost` nếu khác. Ví dụ trên dùng Windows Authentication trên máy local. Kỳ vọng sau nạp đủ dữ liệu là danh mục có 8 sản phẩm, dữ liệu địa giới đã nạp và bộ mẫu Studio có thể được đọc qua API. Tham khảo [sổ migration](../backend/database/migrations/README.md) khi cập nhật một database đã có dữ liệu.

Lượt kiểm tra quy trình sau PR #113 đã chạy đủ 43 script theo thứ tự trên một SQL Server local mới. Database thử có 59 bảng dbo, danh mục có 8 sản phẩm đang bán và các đối tượng mới cho địa chỉ, gợi ý và tài khoản đều tồn tại.

## 5. Tạo cấu hình ứng dụng

Từ thư mục gốc, tạo tệp `.env` nếu chưa có:

```powershell
if (-not (Test-Path backend/.env)) {
    Copy-Item backend/.env.example backend/.env
}
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Mở `backend/.env`. Sửa các dòng tương ứng trong [mẫu biến môi trường](../backend/.env.example), mỗi biến xuất hiện một lần:

```dotenv
NODE_ENV=development
PORT=3000
APP_BASE_URL=http://localhost:3000
SESSION_SECRET=THAY_BANG_CHUOI_NGAU_NHIEN_TU_LENH_TREN

SQL_SERVER=127.0.0.1
SQL_PORT=1433
SQL_DATABASE=MemoriaLab_Local
SQL_USER=memorialab_local_app
SQL_PASSWORD="THAY_BANG_MAT_KHAU_SQL_LOGIN_LOCAL"
SQL_ENCRYPT=true
SQL_TRUST_SERVER_CERTIFICATE=true
```

- `APP_BASE_URL` phải đúng địa chỉ bạn mở trong trình duyệt, gồm giao thức, hostname và cổng. Nếu đặt `localhost`, mở `localhost` cả khi đăng nhập.
- `SQL_PORT` là cổng thật ở bước 3. Dùng `SQL_TRUST_SERVER_CERTIFICATE=true` cho instance local có chứng chỉ tự ký. Môi trường triển khai dùng cấu hình TLS của dịch vụ.
- `SESSION_SECRET` lấy từ lệnh tạo chuỗi ngẫu nhiên ở trên. Giữ `.env` và thông tin đăng nhập thật trên máy. Tệp chia sẻ làm mẫu là `backend/.env.example`.

## 6. Chạy website và kiểm tra

Từ thư mục gốc:

```powershell
npm.cmd run db:check
npm.cmd start
```

Giữ cửa sổ PowerShell chạy server. Mở [trang chủ local](http://localhost:3000/) và [trang Sản phẩm](http://localhost:3000/products.html). Kiểm tra thêm bằng cách mở các địa chỉ sau:

| Địa chỉ | Dấu hiệu chạy đúng |
| --- | --- |
| [`/api/health`](http://localhost:3000/api/health) | API đáp ứng và báo server đang chạy. |
| [`/api/ready`](http://localhost:3000/api/ready) | API trả HTTP 200 sau khi truy vấn SQL thành công. |
| [`/api/products`](http://localhost:3000/api/products) | API trả dữ liệu danh mục sau khi đã chạy baseline, seed và migration liên quan. |
| [`/api/assets?type=template`](http://localhost:3000/api/assets?type=template) | API trả các mẫu Studio sau khi đã nạp và xác minh dữ liệu tài nguyên. |

Mở [`/api/recommendations`](http://localhost:3000/api/recommendations) để kiểm tra API gợi ý. Mở **Thông tin tài khoản** bằng phiên Customer để thấy thao tác xóa tài khoản. Dùng phiên Admin riêng để mở **Người dùng** và kiểm tra danh sách. Thử gửi OTP bằng địa chỉ email có hộp thư nhận được.

Nhấn **Ctrl+C** để dừng server. `npm.cmd run dev` dùng khi sửa mã. `npm.cmd run check` kiểm tra cấu trúc/cú pháp/liên kết, `npm.cmd test` chạy bộ test và `npm.cmd run build` tạo thư mục `public/` để đóng gói giao diện.

## 7. Tạo tài khoản thử và kiểm tra luồng cơ bản

Để tạo tài khoản demo trên database riêng, thêm hoặc điền các biến sau trong `backend/.env`:

```dotenv
AUTH_SEED_DATABASE_CONFIRM=MemoriaLab_Local
AUTH_SEED_CUSTOMER_A_PASSWORD=
AUTH_SEED_CUSTOMER_B_PASSWORD=
AUTH_SEED_ADMIN_PASSWORD=
```

Tự đặt ba mật khẩu **khác nhau**, mỗi mật khẩu **8–16 ký tự**, có chữ hoa, chữ thường, chữ số và ký tự đặc biệt. Dùng chức năng tạo tài khoản thử trên database đã nạp schema, chạy một lần từ gốc:

```powershell
node --env-file=backend/.env backend/scripts/seed-auth.js
```

Kết quả trả ba email thử và vai trò. Dùng mật khẩu bạn vừa tự đặt theo thứ tự:

| Email thử | Vai trò |
| --- | --- |
| `khach.a@example.test` | Khách hàng A |
| `khach.b@example.test` | Khách hàng B |
| `admin.qa@example.test` | Admin |

Mở website bằng phiên trình duyệt mới. Đăng nhập khách A, mở Sản phẩm, chọn một sản phẩm và thêm vào giỏ. Kiểm tra dòng vừa thêm và số lượng trên giỏ. Đăng xuất, đăng nhập Admin rồi mở [trang quản trị](http://localhost:3000/admin.html) để xem danh mục và tài nguyên. Mở lại server sau khi thay cấu hình môi trường. Khi kiểm tra thiết kế có tải ảnh, email hoặc thanh toán, làm tiếp bước 8.

## 8. Cấu hình các dịch vụ bổ sung

| Dịch vụ | Khi cần và cấu hình |
| --- | --- |
| Cloudflare R2 | Dùng khi tải ảnh, lưu tệp riêng tư và đọc hoặc tạo thành phẩm. Cần `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` của bucket thử. Thêm origin local đúng với APP_BASE_URL vào CORS của bucket. Cấu hình PUT và GET, cùng header Content-Type theo cách tải ảnh của ứng dụng. Kiểm tra tải lên và đọc đúng tệp bằng tài khoản được phép. [Chi tiết cấu hình R2](../backend/README.md). |
| Brevo | Dùng cho email xác nhận đơn, khôi phục mật khẩu và OTP. Cần `BREVO_API_KEY`, `BREVO_SENDER_EMAIL` đã xác minh và `SESSION_SECRET` ít nhất 32 ký tự cho OTP. Có thể đặt `BREVO_SENDER_NAME` để đổi tên người gửi. `REGISTRATION_OTP=true` bật OTP đăng ký. OTP xóa tài khoản áp dụng riêng. Dùng địa chỉ nhận thử và xác minh email đến thực tế. [Hướng dẫn backend](../backend/README.md). |
| Google OAuth | Khi thử đăng nhập và liên kết Google, đặt `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` và thêm URI chuyển hướng đúng `APP_BASE_URL` theo [hướng dẫn xác thực](api/account-otp-social.md). Địa chỉ `.test` trong bảng tài khoản mẫu dùng để thử đăng nhập bằng mật khẩu. Dùng email riêng có hộp thư để thử nhận OTP. |
| VNPay Sandbox | Dùng khi kiểm tra giao dịch thử. Cần `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET`, `VNPAY_PAYMENT_URL`, `VNPAY_RETURN_URL` và cấu hình IPN tương ứng với môi trường thử. Đặt Return URL về trang order-result.html của môi trường thử. Đăng ký URL HTTPS công khai dẫn tới /api/payments/vnpay/ipn trên cổng merchant Sandbox để VNPay gọi được IPN. [Hướng dẫn kiểm thử VNPay Sandbox](api/vnpay-sandbox-kiem-thu.md). |
| Biểu phí vận chuyển | Seed local tạo ba biểu phí `demo-v1` ở trạng thái draft. Đặt đơn cần biểu phí approved còn hiệu lực. Khi thử checkout, người phụ trách dữ liệu xác nhận biểu phí trên đúng môi trường thử hoặc cung cấp môi trường tích hợp đã có cấu hình. [Ghi nhận biểu phí trong sổ migration](../backend/database/migrations/README.md#trạng-thái-azure--xác-nhận-ngày-12122026-huy). |

### Chuẩn bị biểu phí để thử tạo đơn trên máy mới

Nếu muốn tự thử checkout với database vừa dựng theo hướng dẫn này, trong SSMS chọn `MemoriaLab_Local`, chạy đoạn sau bằng tài khoản quản trị local sau khi tạo tài khoản demo. Đoạn này dùng đúng ba dòng phí có sẵn trong seed và chỉ xử lý biểu phí của máy thử.

```sql
SET NOCOUNT ON;
SET XACT_ABORT ON;

IF DB_NAME() <> N'MemoriaLab_Local' OR
   CONVERT(int, SERVERPROPERTY('EngineEdition')) NOT IN (2, 3, 4)
    THROW 51000, N'Chỉ áp dụng trên MemoriaLab_Local mới dựng.', 1;

DECLARE @admin_id int = (
    SELECT user_id FROM dbo.users
    WHERE email = 'admin.qa@example.test' AND role = 'admin' AND status = 'active'
);
IF @admin_id IS NULL
    THROW 51001, N'Chạy bước tạo tài khoản thử trước.', 1;

BEGIN TRANSACTION;
IF (SELECT COUNT(*) FROM dbo.shipping_rates WITH (UPDLOCK, HOLDLOCK)
    WHERE rate_version = 'demo-v1' AND zone_code IN ('Z1', 'Z2', 'Z3')
      AND approval_status IN ('draft', 'approved')) <> 3
   OR EXISTS (SELECT 1 FROM dbo.shipping_rates
              WHERE approval_status = 'approved' AND rate_version <> 'demo-v1')
    THROW 51002, N'Biểu phí khác dữ liệu demo. Kiểm tra trước khi tiếp tục.', 1;

DECLARE @now datetime2(3) = SYSUTCDATETIME();
UPDATE dbo.shipping_rates
SET approval_status = 'approved', approved_by = @admin_id, approved_at = @now,
    effective_from = @now, updated_by = @admin_id
WHERE rate_version = 'demo-v1' AND zone_code IN ('Z1', 'Z2', 'Z3')
  AND approval_status = 'draft' AND effective_to IS NULL;
COMMIT;

SELECT zone_code, fee, free_threshold, approval_status
FROM dbo.shipping_rates
WHERE rate_version = 'demo-v1'
ORDER BY zone_code;
```

Kết quả mong đợi là Z1, Z2 và Z3 đều `approved`, tương ứng 20.000, 30.000 và 40.000 đồng, cùng ngưỡng miễn phí 300.000 đồng. Để kiểm tra thanh toán và IPN đầu-cuối vẫn cần cấu hình VNPay Sandbox như trên.

Hướng triển khai công khai tách frontend Vercel, API Render và dữ liệu Azure SQL. Xem [hướng dẫn triển khai](trien-khai/vercel.md) và [sao lưu, khôi phục](trien-khai/sao-luu-khoi-phuc.md).

## 9. Xử lý lỗi thường gặp

| Dấu hiệu | Cách xử lý |
| --- | --- |
| `node` hoặc `npm.cmd` chưa được nhận | Cài Node.js 24.x, mở lại PowerShell và kiểm tra `node --version`. |
| `EADDRINUSE` | Dừng server thử đang giữ cổng hoặc đổi cả `PORT` và `APP_BASE_URL`, rồi khởi động lại. |
| `db:check` lỗi kết nối hoặc đăng nhập | Kiểm tra dịch vụ SQL, TCP/IP, cổng, SQL Login, mật khẩu, database và quyền trong SSMS. |
| `/api/ready` đạt nhưng sản phẩm, giỏ hoặc Admin lỗi | Đối chiếu tên database và những migration của module đã chạy. Đọc lỗi SQL hoặc HTTP đầu tiên để xác định bước thiếu. |
| `AUTH_CONFIG_REQUIRED` hoặc đăng nhập báo sai origin | Kiểm tra `NODE_ENV`, `APP_BASE_URL`, `SESSION_SECRET` và địa chỉ thực tế đang mở trong trình duyệt. |
| Seed tài khoản lỗi | Kiểm tra tên DB xác nhận, ba mật khẩu khác nhau theo giới hạn 8–16 ký tự và xem ba email đã tồn tại hay chưa trước khi chạy lại. |
| Tải ảnh lỗi hoặc CORS 403 | Kiểm tra nhóm biến R2, quyền bucket, origin thực tế của trang và CORS. |
| `SHIPPING_RATE_NOT_APPROVED` | Kiểm tra ngày hiệu lực và trạng thái biểu phí ở database thử theo bước 8. |
