# auth — Tìm đúng file để làm và sửa lỗi

**Trạng thái:** `implemented_refactored` là mã bản nền đã được tách; `adapter` là điểm nối; `not_implemented` là phần phải lập trình theo phân công, chưa phải chức năng hoàn thành. Các adapter frontend chưa gắn vào HTML cũng chưa hoạt động.

**Bản làm việc backend GĐ2:** `implemented_local` là tiện ích/validator đã qua test local; `implemented_unverified_sql` là đã viết, thử qua storage giả lập nhưng chưa chạy Azure SQL; `partially_implemented` là tệp còn thao tác chưa làm. Đã có đăng ký/login/logout, đọc danh tính và phiên; chưa nghiệm thu trên SQL thật hoặc giao diện.

**Báo cáo liên quan:** 3.6; 4.1.1–4.1.2; 4.3.3. Mã/tệp là phần GitHub; phần giải thích và bằng chứng viết đúng người trong [bảng báo cáo](../../bao-cao/phan-cong-muc-luc.csv). Người làm màn hình con có thể chỉ cung cấp đầu vào cho người viết chính.

| Tệp | Người phụ trách | Trách nhiệm | Trạng thái |
| --- | --- | --- | --- |
| [backend/src/services/auth/registration.service.js](../../../backend/src/services/auth/registration.service.js) | Quang | đăng ký và xử lý email trùng | `implemented_unverified_sql` |
| [backend/src/controllers/auth/registration.controller.js](../../../backend/src/controllers/auth/registration.controller.js) | Quang | HTTP cho đăng ký và xử lý email trùng | `implemented_unverified_sql` |
| [backend/src/validators/auth/registration.validator.js](../../../backend/src/validators/auth/registration.validator.js) | Quang | Đầu vào cho đăng ký và xử lý email trùng | `implemented_local` |
| [backend/src/services/auth/session.service.js](../../../backend/src/services/auth/session.service.js) | Quang | login có đếm thử sai SQL và logout | `implemented_unverified_sql` |
| [backend/src/controllers/auth/session.controller.js](../../../backend/src/controllers/auth/session.controller.js) | Quang | HTTP login đặt cookie và logout xóa cookie | `implemented_unverified_sql` |
| [backend/src/validators/auth/session.validator.js](../../../backend/src/validators/auth/session.validator.js) | Quang | Đầu vào cho đăng nhập/đăng xuất và danh tính đã xác thực | `implemented_local` |
| [backend/src/services/auth/password-reset.service.js](../../../backend/src/services/auth/password-reset.service.js) | Quang | yêu cầu/hoàn tất khôi phục bằng token | `implemented_unverified_sql_email` |
| [backend/src/controllers/auth/password-reset.controller.js](../../../backend/src/controllers/auth/password-reset.controller.js) | Quang | HTTP cho yêu cầu/hoàn tất khôi phục bằng token | `implemented_unverified_sql_email` |
| [backend/src/validators/auth/password-reset.validator.js](../../../backend/src/validators/auth/password-reset.validator.js) | Quang | Đầu vào cho yêu cầu/hoàn tất khôi phục bằng token | `implemented_local` |
| [backend/src/services/auth/profile.service.js](../../../backend/src/services/auth/profile.service.js) | Quang | đọc danh tính từ phiên; sửa hồ sơ còn chưa triển khai | `partially_implemented` |
| [backend/src/controllers/auth/profile.controller.js](../../../backend/src/controllers/auth/profile.controller.js) | Quang | HTTP danh tính hiện tại; sửa hồ sơ còn chưa triển khai | `partially_implemented` |
| [backend/src/validators/auth/profile.validator.js](../../../backend/src/validators/auth/profile.validator.js) | Quang | Đầu vào cho hồ sơ tài khoản hiện tại | `not_implemented` |
| [backend/src/services/auth/addresses.service.js](../../../backend/src/services/auth/addresses.service.js) | Quang | địa chỉ thuộc tài khoản hiện tại | `not_implemented` |
| [backend/src/controllers/auth/addresses.controller.js](../../../backend/src/controllers/auth/addresses.controller.js) | Quang | HTTP cho địa chỉ thuộc tài khoản hiện tại | `not_implemented` |
| [backend/src/validators/auth/addresses.validator.js](../../../backend/src/validators/auth/addresses.validator.js) | Quang | Đầu vào cho địa chỉ thuộc tài khoản hiện tại | `not_implemented` |
| [backend/src/services/auth/users-management.service.js](../../../backend/src/services/auth/users-management.service.js) | Quang | quản lý người dùng cho Admin | `not_implemented` |
| [backend/src/controllers/auth/users-management.controller.js](../../../backend/src/controllers/auth/users-management.controller.js) | Quang | HTTP cho quản lý người dùng cho Admin | `not_implemented` |
| [backend/src/validators/auth/users-management.validator.js](../../../backend/src/validators/auth/users-management.validator.js) | Quang | Đầu vào cho quản lý người dùng cho Admin | `not_implemented` |
| [backend/src/controllers/auth.controller.js](../../../backend/src/controllers/auth.controller.js) | Quang | Điểm nối các phần controllers | `adapter` |
| [backend/src/services/auth.service.js](../../../backend/src/services/auth.service.js) | Quang | Điểm nối các phần services | `adapter` |
| [backend/src/validators/auth.validator.js](../../../backend/src/validators/auth.validator.js) | Quang | Điểm nối các phần validators | `adapter` |
| [backend/src/models/auth/account.model.js](../../../backend/src/models/auth/account.model.js) | Quang | Truy vấn account | `implemented_unverified_sql` |
| [backend/src/models/auth/address.model.js](../../../backend/src/models/auth/address.model.js) | Quang | Truy vấn address | `not_implemented` |
| [backend/src/models/auth/reset-token.model.js](../../../backend/src/models/auth/reset-token.model.js) | Quang | Truy vấn reset-token | `implemented_unverified_sql_email` |
| [backend/src/models/auth.model.js](../../../backend/src/models/auth.model.js) | Quang | Điểm nối truy vấn | `adapter` |
| [backend/src/routes/auth.routes.js](../../../backend/src/routes/auth.routes.js) | Quang | Định tuyến theo thao tác và chốt quyền | `adapter` |
| [backend/src/models/auth/session.model.js](../../../backend/src/models/auth/session.model.js) | Quang | truy vấn tham số hóa, cấp/gia hạn/thu hồi phiên SQL | `implemented_unverified_sql` |
| [backend/src/services/auth/session-manager.js](../../../backend/src/services/auth/session-manager.js) | Quang | mã phiên, vòng đời và danh tính server | `implemented_unverified_sql` |
| [backend/src/utils/auth/password.js](../../../backend/src/utils/auth/password.js) | Quang | scrypt có salt và so khớp an toàn | `implemented_local` |
| [backend/src/utils/auth/session-token.js](../../../backend/src/utils/auth/session-token.js) | Quang | sinh mã ngẫu nhiên và băm mã phiên | `implemented_local` |
| [backend/src/utils/auth/session-cookie.js](../../../backend/src/utils/auth/session-cookie.js) | Quang | kiểm tra cấu hình và đặt/đọc/xóa cookie | `implemented_local` |
| [backend/src/middlewares/auth-origin.middleware.js](../../../backend/src/middlewares/auth-origin.middleware.js) | Quang | kiểm tra nguồn request đăng ký/login/logout | `implemented_local` |
| [backend/src/models/auth/login-attempt.model.js](../../../backend/src/models/auth/login-attempt.model.js) | Quang | đếm thử sai dùng chung và transaction theo định danh | `implemented_unverified_sql` |
| [backend/src/models/auth/query.js](../../../backend/src/models/auth/query.js) | Quang | request SQL tham số hóa, transaction và lỗi an toàn | `implemented_unverified_sql` |
| [backend/src/utils/auth/login-key.js](../../../backend/src/utils/auth/login-key.js) | Quang | HMAC khóa đếm thử sai | `implemented_local` |
| [backend/src/validators/auth/input-rules.js](../../../backend/src/validators/auth/input-rules.js) | Quang | email, mật khẩu 8–16 đủ nhóm, tên và điện thoại | `implemented_local` |

Hướng dẫn chạy, điều kiện SQL và giới hạn tại [backend README](../../../backend/README.md#nền-phiên-xác-thực-gđ2). [Script phiên bản thảo](../../../backend/database/migrations/auth-sessions.draft.sql) cần được Huy kiểm tra/đánh số trước áp dụng. Các test tại [auth-crypto](../../../backend/tests/auth-crypto.test.js) và [auth-session](../../../backend/tests/auth-session.test.js) dùng dữ liệu giả, không chứng minh Azure đã có bảng hoặc đăng nhập thật đã hoạt động.

## Cách làm đúng phạm vi

1. Nhận đặc tả/dữ liệu từ giai đoạn trước; mở đúng tệp tại bảng trên.
2. Chỉ đặt xử lý thuộc trách nhiệm tệp; điểm nối chỉ import/export, không dồn nghiệp vụ trở lại.
3. Nếu đổi đầu vào/đầu ra, cập nhật người gọi, đặc tả và test cùng PR.
4. Ghi lỗi theo đường dẫn, hàm, dữ liệu và bước tái hiện; khi sửa kiểm tra phần này và điểm nối liên quan.
5. Đối chiếu báo cáo: nêu file/lớp, luồng dữ liệu, xử lý và kết quả thật; không chỉ chèn link repository.

## Chuẩn bị triển khai GĐ2

**Phạm vi:** tài liệu triển khai GĐ2 từ đầu vào GĐ1 và QUY ƯỚC CHUNG. Bản làm việc đã viết đăng ký/login/logout, phiên và đọc danh tính; test dùng storage giả lập. SQL thật, số migration và giao diện vẫn cần bàn giao/kiểm tra riêng. Chính sách auth đã được chủ module xác nhận trong nhiệm vụ; các phần chưa triển khai hoặc cần bên nhận đối chiếu ghi riêng bên dưới.

### Thiết kế triển khai và điểm cần phối hợp

**Loại: GitHub. Ngày cập nhật: 08/12. Trạng thái: đã viết auth cơ bản và test local, chưa xác minh Azure SQL.**

| Phần | Trạng thái và trách nhiệm |
| --- | --- |
| Băm mật khẩu, sinh/kiểm tra phiên, thuộc tính bảo vệ cookie | Đặc tả kỹ thuật module auth tại 3 và bảng cookie 4; chủ module thực hiện và kiểm thử. Hiệu năng còn phải đo khi triển khai. |
| Chính sách email, trường đăng ký, ngưỡng thử sai và chuyển tiếp đăng ký | Chủ module đã xác nhận; mật khẩu sửa thành 8–16 ký tự gồm hoa/thường/số/ký tự đặc biệt. Chuyển/xóa địa chỉ mặc định và thao tác tài khoản mở rộng vẫn cần phối hợp ở lượt sau. |
| Kiểu/khóa SQL, biến môi trường, header CSRF và hợp đồng API dùng chung | Cần Huy/bên nhận đối chiếu trước tích hợp; không tự công bố đã áp dụng lên DB hoặc các module khác. |

Phạm vi là FR-AUTH-01/03/04, NFR-SEC-01/02. Giữ HTML/CSS/JavaScript, Express, `mssql`, SQL Server, vai trò `customer`/`admin`, trạng thái `active`/`locked`, phiên 30 phút không hoạt động/24 giờ tuyệt đối và reset 30 phút dùng một lần. Không nâng FR-AUTH-04 từ Should thành Must. Các ngưỡng auth bên dưới là lựa chọn chủ module đã xác nhận, không phải con số bắt buộc do OWASP quy định.

### 1. Đầu vào, email và dữ liệu trả về

| Trường | Quy tắc auth đã xác nhận | Dữ liệu SQL dự kiến để duyệt |
| --- | --- | --- |
| `email` | Bắt buộc; trim hai đầu, giới hạn 254 ký tự ASCII, local-part tối đa 64; kiểm tra định dạng hộp thư thông dụng, không khoảng trắng bên trong/ký tự điều khiển. Email quốc tế cần phương án riêng trước khi mở hỗ trợ. | `VARCHAR(254) NOT NULL`, duy nhất theo quy tắc bên dưới |
| `password` | Bắt buộc; **8–16 Unicode code point**, có ít nhất một chữ hoa (`Lu`), một chữ thường (`Ll`), một số ASCII `0–9` và một ký tự dấu câu/ký hiệu (`P`/`S`). Khoảng trắng không thay nhóm đặc biệt; từ chối ký tự điều khiển hoặc Unicode lỗi. Không trim, đổi chữ hoặc cắt ngắn mật khẩu. Theo cập nhật ngày 09/12, đăng nhập cũng từ chối sai định dạng trước khi so khớp bản băm. | Chỉ lưu `password_hash VARCHAR(255) NOT NULL` |
| `confirm_password` | Form đăng ký bắt buộc nhập và phải trùng mật khẩu; nếu gửi qua API thì backend cũng đối chiếu. | Không có cột SQL |
| `display_name` | Bắt buộc khi đăng ký; trim, 1–100 code point, từ chối ký tự điều khiển. Hiển thị dưới dạng văn bản, không diễn giải HTML. | `NVARCHAR(200) NOT NULL` để chứa tối đa 100 code point kể cả ký tự cần hai đơn vị UTF-16 |
| `phone` | Không bắt buộc khi đăng ký; thiếu hoặc chuỗi rỗng thành `NULL`. Khi có phải đúng 10 chữ số ASCII bắt đầu bằng `0`. | `VARCHAR(10) NULL` |
| `role`, `status`, ID và thời điểm | Server gán `customer`, `active`, ID và UTC khi tạo. Từ chối trường do client tự khai ngoài danh sách cho phép; không âm thầm nhận role/status. | Giữ tên/miền giá trị của bảng chung |

Email bản đầu nhận local-part dạng dot-atom ASCII: chữ/số và ký tự đặc biệt hợp lệ của dot-atom, dấu chấm không ở đầu/cuối hoặc liền nhau; domain gồm ít nhất hai nhãn, mỗi nhãn 1–63 chữ/số/dấu gạch ngang và không có gạch ngang ở đầu/cuối. Không nhận tên hiển thị kèm địa chỉ, local-part có dấu nháy kép hoặc domain literal trong bản đầu; cần kiểm tra parser bằng ca hợp lệ/không hợp lệ trước khi tích hợp, không coi kiểm tra định dạng là xác minh quyền sở hữu hộp thư.

**Chính sách so sánh email đã xác nhận trong module:** coi email đăng nhập là định danh không phân biệt hoa/thường cho cả địa chỉ; lưu giá trị ASCII đã trim và chuyển chữ thường vào cột `users.email` hiện có. Ví dụ ` Khach.A@Example.TEST ` và `khach.a@example.test` là cùng định danh. Giữ dấu chấm và phần `+tag`: `khach.a+in@example.test` là định danh khác `khach.a@example.test`. Dùng cùng một hàm chuẩn hóa cho đăng ký, đăng nhập và reset. Ràng buộc UNIQUE ở SQL phải đồng nhất với phép so sánh này; kiểm tra trùng trong code không thay được UNIQUE khi hai request đồng thời.

OWASP lưu ý local-part có thể phân biệt hoa/thường theo SMTP; việc gộp hoa/thường ở đây là **lựa chọn của ứng dụng do chủ module xác nhận**, có thể gộp hai hộp thư trên nhà cung cấp phân biệt local-part. Phương án này dùng một cột theo schema chung và không giữ bản gốc để hiển thị. Nếu nhóm cần hỗ trợ nhà cung cấp đó hoặc giữ email gốc, phải xác nhận chính sách/cột so sánh riêng trước khi nhập dữ liệu; không tự gộp tài khoản cũ. [Nguồn về email](https://cheatsheetseries.owasp.org/cheatsheets/Email_Validation_and_Verification_Cheat_Sheet.html).

`GET /api/auth/me` chỉ trả `{id,email,role,display_name,phone}` cho chủ phiên. `PATCH /api/auth/me` chỉ nhận `display_name`, `phone`; đổi email không nằm trong cập nhật hồ sơ thông thường. API địa chỉ trả trường địa chỉ và `id` của địa chỉ thuộc chủ phiên; không trả dữ liệu của tài khoản khác. Hash mật khẩu, hash/token phiên, thông tin reset và khóa giới hạn đăng nhập không được đưa vào response hoặc log công khai.

**Địa chỉ đề xuất để đối chiếu checkout:** khi tạo, bắt buộc `recipient_name` 1–100 code point, `phone` theo quy tắc 10 số đã có, `province_code` thuộc danh mục nhóm duyệt, `ward` 1–100 và `detail` 1–255 code point sau trim. `district` tùy chọn, tối đa 100, thiếu thành `NULL`; `is_default` là boolean, thiếu thành `false`. SQL dự kiến dùng `NVARCHAR(200)` cho tên/ward/district và `NVARCHAR(510)` cho detail; kiểu/độ dài mã tỉnh theo danh mục chung, không tự đặt mã. Mỗi tài khoản có thể chưa có địa chỉ mặc định nhưng không có hai mặc định. Đề xuất đổi mặc định bằng transaction bỏ cờ cũ rồi đặt cờ mới; xóa địa chỉ mặc định để tài khoản không có mặc định, không tự chọn địa chỉ khác. Duyệt quy trình này cùng bên checkout trước khi viết SQL/API; snapshot đơn cũ không thay đổi.

### 2. Giới hạn đăng nhập sai

Quy tắc đã xác nhận: **5 lần sai trong cửa sổ 15 phút, tạm chặn 15 phút kể từ lần sai thứ 5**. Đây là cấu hình bản đầu của module, chưa phải ngưỡng đã được đo trên môi trường triển khai. OWASP yêu cầu cân nhắc số lần, cửa sổ và thời gian chặn, đồng thời lưu ý nguy cơ kẻ xấu cố tình làm người khác bị chặn. [Nguồn về login throttling](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html#login-throttling).

| Tình huống | Xử lý đã triển khai |
| --- | --- |
| Khóa đếm | HMAC-SHA-256 của namespace `memoria:login-attempt:v1` và email chuẩn hóa, xuất hex 64 ký tự, lưu `attempt_key CHAR(64)` PK. Code dùng biến có sẵn `SESSION_SECRET` (ít nhất 32 byte ngẫu nhiên, giống nhau giữa các instance). Không đưa email rõ vào khóa/log; biến đề xuất cũ `AUTH_ATTEMPT_KEY_SECRET` không được dùng. |
| Sai mật khẩu/email không tồn tại | Đếm cùng quy tắc; lần đầu bắt đầu cửa sổ, tăng bộ đếm trong SQL bằng thao tác nguyên tử/transaction. Không chỉ đếm trong RAM của một instance. Trả cùng lỗi `401 INVALID_CREDENTIALS`, thông báo chung; dùng phép so sánh hash giả phù hợp để hạn chế lệch thời gian khi email không tồn tại. |
| Chạm ngưỡng | Ghi `blocked_until=now+15 phút`; lần thứ 5 và yêu cầu trong thời gian chặn trả `429 LOGIN_THROTTLED`, `Retry-After` theo thời gian còn lại. Không kéo dài chặn chỉ vì tiếp tục có request. |
| Hết cửa sổ/hết chặn | Nếu chưa bị chặn và `now >= window_started_at+15 phút`, lượt sai mới mở cửa sổ với bộ đếm 1. Khi `now >= blocked_until`, xóa trạng thái chặn/bộ đếm cũ trước khi xử lý lượt mới. Thời gian lấy từ server theo UTC. |
| Đăng nhập thành công | Chỉ cho phép khi không đang bị chặn và `users.status=active`; xóa bộ đếm của định danh đó, cấp mã phiên mới. |
| Admin khóa tài khoản | `users.status=locked` là khóa quản trị, khác thời gian chặn thử sai. Hết 15 phút không tự mở khóa quản trị; kiểm tra trạng thái ở mọi request cần xác thực. |

Huy duyệt kiểu/ràng buộc và thứ tự SQL; chủ auth viết truy vấn và thử request đồng thời. Cơ chế theo định danh vẫn có rủi ro cố tình chặn người khác và tạo nhiều khóa cho email giả; cần phối hợp giới hạn lưu lượng tại môi trường triển khai và dọn bản ghi hết hạn. Ngưỡng lưu lượng/thời hạn dọn chưa được chốt, không coi bảng này là toàn bộ biện pháp chống lạm dụng.

### 3. Băm mật khẩu và phiên

Sử dụng `node:crypto.scrypt` bất đồng bộ: `N=131072`, `r=8`, `p=1`, salt ngẫu nhiên 16 byte, kết quả 64 byte; lưu dạng `scrypt$v1$131072$8$1$<salt_base64>$<hash_base64>` trong `password_hash`. Parser chỉ nhận định dạng/tham số được hỗ trợ, không chạy tham số tùy ý từ dữ liệu sai. So khớp hai buffer cùng độ dài bằng `timingSafeEqual`. Đặt `maxmem=256 MiB` cho mỗi phép băm; mặc định Node.js 32 MiB không đủ cho cấu hình này. Phải đo thời gian/bộ nhớ và số phép băm đồng thời trên môi trường Vercel trước khi nghiệm thu triển khai, không tự hạ tham số để qua kiểm thử.

OWASP ưu tiên Argon2id, có scrypt làm phương án thay thế. Module auth chọn scrypt vì Node.js của repo đã cung cấp API ổn định, không cần thêm package; đây chưa phải kết quả so sánh hiệu năng. [OWASP Password Storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html), [Node.js crypto.scrypt](https://nodejs.org/docs/latest-v24.x/api/crypto.html#cryptoscryptpassword-salt-keylen-options-callback).

Mã phiên sinh bằng 32 byte ngẫu nhiên, truyền qua cookie; SQL chỉ giữ SHA-256 theo schema đã có. SHA-256 của mã phiên ngẫu nhiên không được dùng thay hàm băm mật khẩu. Điều kiện hiệu lực là `now < expires_at` **và** `now < absolute_expires_at` và chưa thu hồi, tài khoản còn active. Sau hoạt động hợp lệ, cập nhật `expires_at=min(now+30 phút, absolute_expires_at)`; không cập nhật lại hạn tuyệt đối. Request đồng thời không được làm sống lại phiên đã thu hồi.

### 4. Cookie, nguồn request và CSRF

**Runtime hiện tại:** đăng ký/login luôn yêu cầu Origin hoặc Referer có origin đúng `APP_BASE_URL`; logout có cookie cũng kiểm tra nguồn trước tra/gia hạn phiên. Chưa bắt buộc header `X-Memoria-Request`; phương án header cho toàn bộ API bên dưới vẫn để đối chiếu với các chủ module, không mặc định đã áp dụng.

Thiết kế cookie dưới đây áp dụng với frontend và API phục vụ **cùng origin** như `backend/src/app.js` hiện tại; các trang gọi `/api/...`. URL triển khai cụ thể do Huy bàn giao. Không mở CORS có credentials cho mọi domain hoặc tự coi mọi tên miền Preview là tin cậy.

| Môi trường | Đặc tả cookie phiên |
| --- | --- |
| Preview/Production HTTPS | `__Host-memoria_session`; `HttpOnly; Secure; SameSite=Lax; Path=/`; không có `Domain`; `Max-Age` tối đa số giây còn lại đến hạn tuyệt đối 24 giờ |
| Máy phát triển HTTP | `memoria_session_dev`; `HttpOnly; SameSite=Lax; Path=/`, không `Secure`; chỉ dùng localhost trong môi trường development. Không áp dụng ngoại lệ này cho URL công khai. |
| Đăng xuất/hết phiên | Thu hồi trong SQL trước khi xác nhận logout; xóa cookie cùng tên/Path/Domain như khi cấp với `Max-Age=0`. Phiên cũ phải bị từ chối dù trình duyệt vẫn giữ bản sao cookie. |

Sử dụng Lax để hỗ trợ điều hướng GET về website từ VNPay/link ngoài; callback thanh toán vẫn kiểm chữ ký/số tiền ở backend và không phụ thuộc cookie để xác nhận giao dịch. Cookie không chứa ID/role/mật khẩu. [OWASP Session Management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html), [MDN Set-Cookie](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie).

**Phương án CSRF dùng chung chưa áp dụng:** mọi POST/PATCH/PUT/DELETE từ trình duyệt, gồm đăng ký/đăng nhập/logout/reset, phải gửi header `X-Memoria-Request: 1`. Backend bắt buộc header này và kiểm tra `Origin` trùng chính xác origin cấu hình tin cậy (`APP_ORIGIN`, gồm scheme/host/port); nếu thiếu Origin thì đối chiếu origin của Referer, thiếu cả hai hoặc `Origin: null` thì từ chối. JSON endpoint chỉ nhận `application/json`; logout gửi `{}`. Upload multipart vẫn phải gửi header/kiểm tra nguồn, không ép multipart thành JSON. Lỗi CSRF trả `403 CSRF_REJECTED` trước thay đổi dữ liệu, không trả thông tin nguồn/secret nội bộ.

Đây là phương án custom header kết hợp kiểm tra nguồn, không dùng header làm danh tính hoặc token bí mật. SameSite chỉ bổ trợ. CORS không được cho origin không tin cậy gửi header kèm credentials. GET/HEAD/OPTIONS không thực hiện thao tác nghiệp vụ thay đổi dữ liệu. Chỉ loại trừ chính xác endpoint VNPay do nhà cung cấp gọi; endpoint đó phải có kiểm tra chữ ký riêng, không miễn toàn bộ `/api/payments`. Nếu chuyển sang form HTML gửi trực tiếp hoặc khác origin, phải rà lại và duyệt cơ chế token CSRF trước khi tích hợp. [OWASP CSRF Prevention — custom headers và kiểm tra Origin](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html).

### 5. Luồng tài khoản và hợp đồng để backend dùng chung

Bốn route đăng ký/login/logout/đọc danh tính đã có code và test local theo hợp đồng dưới đây, dùng envelope chung tại [danh mục API](../../api/README.md). Các route sửa hồ sơ/địa chỉ còn là thiết kế cho lượt sau; reset đã có code nhưng SQL/email thật chưa được xác minh; toàn bộ SQL thật vẫn chưa được xác minh.

| Route hiện có | Đầu vào được phép | Thành công theo đặc tả | Lỗi dự kiến |
| --- | --- | --- | --- |
| `POST /api/auth/register` | `email`, `password`, `display_name`, tùy chọn `phone`, `confirm_password` theo mục 1 | `201`, `data.user={id,email,role,display_name,phone}`; tạo Customer active, chưa cấp phiên; giao diện chuyển đăng nhập và giữ đích đang chờ | `400 VALIDATION_ERROR`, `409 EMAIL_IN_USE`; không trả lỗi/constraint SQL thô |
| `POST /api/auth/login` | `email`, `password` | `200`, `data.user` cùng tập trường trên; cookie mới, không tái sử dụng mã phiên Guest; thu hồi phiên hiện tại nếu đổi tài khoản | `400 VALIDATION_ERROR`, `401 INVALID_CREDENTIALS` cho sai thông tin/tài khoản locked, `429 LOGIN_THROTTLED` |
| `POST /api/auth/logout` | `{}` và cookie | `200`, `data=null`; thu hồi phiên hiện tại, xóa cookie; không tự đăng xuất mọi thiết bị | `401 AUTH_REQUIRED` nếu phiên không hợp lệ; trình duyệt vẫn xóa trạng thái hiển thị và cookie được server xóa |
| `GET /api/auth/me` | Cookie; không nhận ID người dùng để chọn hồ sơ | `200`, `data={id,email,role,display_name,phone}` của chủ phiên | `401 AUTH_REQUIRED` nếu không hợp lệ/hết hạn/locked |
| `PATCH /api/auth/me` | Cookie, `display_name` và/hoặc `phone` | `200`, dữ liệu hồ sơ vừa lưu; trường hệ thống không thay đổi | `400 VALIDATION_ERROR` cho trường cấm, đầu vào sai hoặc body không có trường được sửa |
| `GET /api/auth/addresses` | Cookie; không nhận user_id để chọn chủ sở hữu | `200`, `data` là mảng địa chỉ của chủ phiên, mỗi phần tử `{id,recipient_name,phone,province_code,ward,detail,district,is_default}`; có thể rỗng | `401 AUTH_REQUIRED` nếu phiên không hợp lệ |
| `POST /api/auth/addresses` | Cookie và trường địa chỉ mục 1; không nhận `id`/`user_id` | `201`, `data` là địa chỉ vừa tạo theo cùng tập trường; server gắn chủ phiên, đặt mặc định trong transaction nếu có yêu cầu | `400 VALIDATION_ERROR`; `401 AUTH_REQUIRED` |
| `POST /api/auth/password-reset` | `email` đã chuẩn hóa | `202`, `data.requested=true` chung cho mọi email đúng định dạng; không trả token hoặc số dòng | `400 VALIDATION_ERROR`, `403 CSRF_REJECTED`, `503` cấu hình/storage |
| `POST /api/auth/password-reset/complete` | `token`, `password`, `confirm_password` | `200`, `data.passwordChanged=true`, `notification=accepted/pending`; thu hồi toàn bộ phiên và xóa cookie | `400 RESET_LINK_INVALID/VALIDATION_ERROR`, `503` lỗi SQL |

Mọi route còn chịu kiểm tra CSRF thích hợp và lỗi SQL tạm thời trả `503` theo quy ước chung. Việc đăng ký báo email trùng có nguy cơ dò email; đây là lựa chọn UX đã xác nhận. Đăng nhập vẫn báo chung; yêu cầu reset dùng phản hồi chung theo QUY ƯỚC CHUNG và xác nhận mới nhất ngày 09/12. Bản đầu chưa có yêu cầu bắt buộc xác minh email lúc đăng ký: bản GĐ2 hiện chưa thêm luồng đó; phải ghi giới hạn email chưa được chứng minh thuộc người đăng ký, không dùng đăng ký làm bằng chứng sở hữu email. Đổi email/xác minh email cần quyết định riêng trước khi triển khai.

Khôi phục khi được triển khai: email chứa link token một lần 30 phút; trang mở link chưa tiêu thụ token, chỉ thao tác xác nhận đặt mật khẩu mới mới tiêu thụ. Ghi mật khẩu mới, đánh dấu token đã dùng và thu hồi toàn bộ phiên trong transaction; hai yêu cầu dùng cùng token chỉ một yêu cầu được thành công. Giao diện trở lại đăng nhập. Đổi mật khẩu yêu cầu phiên hợp lệ và mật khẩu hiện tại, sau thành công thu hồi các phiên và yêu cầu đăng nhập lại. Route xác nhận reset đã được bổ sung theo yêu cầu triển khai ngày 09/12; đổi mật khẩu qua hồ sơ và sửa/xóa địa chỉ vẫn thuộc lượt sau.

Thiết kế/giỏ giữa quá trình: sau đăng nhập chỉ giữ con trỏ đích nội bộ được cho phép; không nhận redirect URL ngoài. Backend xác thực lại chủ sở hữu và phiên bản thiết kế trước khi tạo giỏ; việc gửi lại request phải tránh tạo dòng trùng theo hợp đồng giỏ. Đổi tài khoản không tự gán nháp/giỏ của tài khoản cũ sang tài khoản mới. Thời hạn lưu nháp thực hiện theo Q07 đã được nhóm xác nhận.

### Biến thể kiểm thử kỹ thuật và chính sách auth

Các biến thể auth có test unit/HTTP với storage giả lập tại các file test và bảng kết quả GĐ2. Sau lượt 09/12, đăng ký/login/phiên/quyền/thử sai có thêm 15 ca HTTP/T-SQL thật trên DB local chuyên thử; Azure, địa chỉ và reset/email thật chưa được nghiệm thu. Quy tắc email/đăng ký/thử sai đã xác nhận; mật khẩu dùng 8–16 ký tự đủ bốn nhóm. Biến thể địa chỉ/reset và giao tiếp CSRF dùng chung còn thuộc các bước sau.

| Mã ca / biến thể | Dữ liệu và cách thử | Mong đợi theo đặc tả; phần chính sách còn mở áp dụng sau xác nhận |
| --- | --- | --- |
| QA-GD1-01 / email | Đăng ký `khach.a@example.test`, rồi ` Khach.A@Example.TEST `; thử `khach.a+in@example.test`; thử thiếu `@`, khoảng trắng bên trong, Unicode ngoài phạm vi ASCII đã xác nhận và quá 254 ký tự | Hai địa chỉ đầu trùng định danh; địa chỉ có `+in` không bị gộp; đầu vào sai bị từ chối; đăng nhập/reset dùng cùng chuẩn hóa |
| QA-GD1-01 / đăng ký đồng thời | Hai request cùng email mới chạy đồng thời | Đúng một tài khoản được tạo; request còn lại báo email trùng theo hợp đồng; không lộ lỗi UNIQUE/SQL |
| QA-GD1-01 / biên trường | Mật khẩu 7/8/16/17 code point, thiếu từng nhóm hoa/thường/số/đặc biệt, có khoảng trắng đầu/cuối và Unicode; tên rỗng/100/101 code point; điện thoại thiếu/đúng/sai; gửi role/status/ID tự khai | Biên được kiểm tra theo mục 1; mật khẩu không bị trim/cắt; từ chối trường hệ thống; tên hiển thị dưới dạng text |
| QA-GD1-01 / sau đăng ký | Đăng ký hợp lệ, rồi gọi API riêng tư trước đăng nhập | Tạo Customer active, trả 201; chưa có cookie phiên đăng nhập, API riêng tư trả 401; giao diện chuyển đăng nhập và giữ đích nội bộ hợp lệ |
| QA-GD1-02 / bộ đếm | Sai 4 lần rồi đúng; sai lần thứ 5 trong 15 phút; tiếp tục gọi trong thời gian chặn; thử tại đúng `blocked_until`; thử email không tồn tại | Thành công trước ngưỡng xóa đếm; chạm ngưỡng trả 429 và Retry-After, không gia hạn do request bị chặn; hết chặn được thử lại; email không tồn tại chịu cùng cơ chế |
| QA-GD1-02 / cửa sổ và đồng thời | Sai ít hơn 5 lần, chờ tới đúng hạn cửa sổ rồi sai tiếp; gửi nhiều lượt sai đồng thời qua hai instance | Mở cửa sổ mới với bộ đếm 1 khi đủ hạn; không mất lần tăng do race, dùng cùng SQL; khóa thử sai không thay `users.status` |
| QA-GD1-02 / hash mật khẩu | Tạo hai tài khoản với cùng mật khẩu thử cấp riêng; xem metadata định dạng hash bằng công cụ quản trị được phép; so khớp đúng/sai; đo tài nguyên runtime | Salt khiến hash khác nhau; tham số đúng đặc tả 3, không dùng SHA-256 thuần cho mật khẩu; không ghi hash/mật khẩu vào bằng chứng công khai; báo số đo thật trước nghiệm thu triển khai |
| QA-GD1-02 / ranh giới phiên | Dùng đồng hồ kiểm thử kiểm soát được: ngay trước/đúng hạn idle 30 phút và absolute 24 giờ; request gần hạn tuyệt đối; logout/khóa cùng lúc với request cập nhật phiên | Trước hạn còn hiệu lực; tại hạn bị từ chối; gia hạn idle không vượt absolute; request đang chạy không làm sống lại phiên đã thu hồi; trạng thái locked chặn cả phiên cũ |
| QA-GD1-02 / cookie và đổi tài khoản | Kiểm tra HTTPS và localhost HTTP riêng; đăng nhập lại/đổi tài khoản, logout rồi gửi cookie cũ | Đúng tên/thuộc tính mục 4; mã phiên thay mới, phiên hiện tại cũ bị thu hồi; logout xóa đúng cookie; token không xuất hiện trong JSON/localStorage/URL/log |
| QA-GD1-03 / trường cấm và địa chỉ | PATCH hồ sơ kèm email/role/status; đổi mặc định qua hai request đồng thời; xóa mặc định; gửi user_id của B vào địa chỉ của A | Từ chối trường cấm; chỉ sửa chính chủ, tối đa một mặc định; sau xóa mặc định có thể không có mặc định; không đổi địa chỉ snapshot của đơn |
| QA-GD1-05 / reset đồng thời | Mở link mà chưa submit; hai request xác nhận dùng chung token; thử tại đúng hạn 30 phút; dùng lại các phiên trước đổi/reset | Chỉ submit hợp lệ mới tiêu thụ token, đúng một lần thành công; tại hạn từ chối; sau đổi/reset các phiên cũ không còn quyền; token không xuất hiện trong bằng chứng |
| QA-GD1-06 / đích và đổi tài khoản | Giữ nháp khi đăng nhập; thử đích URL ngoài, đăng nhập B sau A, gửi lại request thêm giỏ | Không redirect ra ngoài; không tự chuyển tài nguyên A cho B; không tạo dòng trùng do gửi lại theo hợp đồng giỏ; không tự đặt thêm hạn nháp |
| QA-GD1-12 / CSRF | Gửi POST đăng nhập/logout, PATCH hồ sơ và multipart upload từ origin đúng/sai, thiếu header `X-Memoria-Request`, `Origin: null`, thiếu cả Origin/Referer, JSON endpoint nhận form/text | Chỉ nguồn tin cậy kèm header/Content-Type hợp lệ qua lớp CSRF; yêu cầu còn lại bị chặn trước thay đổi dữ liệu; có cookie không đủ để qua kiểm tra; không miễn toàn bộ module thanh toán |

**Yêu cầu seed ban đầu giữ nguyên:** hai Customer A/B và một Admin, có tài nguyên tách chủ sở hữu, mật khẩu chỉ cấp riêng. Tài khoản locked, token/phiên ở ranh giới thời gian và khóa thử sai là dữ liệu dựng thêm trong môi trường thử sau; không cần nhét token đang hoạt động vào seed hoặc đưa mật khẩu/hash thật lên GitHub. Bằng chứng cookie/request phải che giá trị token, chỉ giữ tên thuộc tính/mã lỗi và số đo cần thiết. `npm run check`/`npm test` của bản nền không thay kết quả chạy các biến thể nghiệp vụ này.

### Cập nhật SQL, dữ liệu thử và email dùng chung — 09/12

Bộ bàn giao theo phần bổ sung GĐ2 nằm tại [auth-handoff.md](../../../backend/database/migrations/auth-handoff.md), kèm [nội dung PR](../../../backend/database/migrations/auth-pr-description.md). Bao gồm users/login_attempts, auth_sessions, password_reset_requests, addresses và email_outbox đúng tên/cột nhóm. Địa chỉ có FK users/provinces, kiểu mã tỉnh kế thừa catalog, unique có lọc cho một mặc định. Chủ module tự chạy script/seed và thử trên SQL Server riêng trước; phần xác thực cơ bản không chờ địa chỉ/email hoặc Huy tạo bảng Azure. Bản đã thử được bàn để Huy rà/áp dụng Azure theo đợt rồi chủ module tự kiểm thử tích hợp lại. Hai lượt ghi riêng môi trường, phiên bản/commit và kết quả; clone vẫn dùng DB chung nếu .env trỏ Azure.

Hai tệp dữ liệu [tài khoản](../../../backend/database/migrations/auth-seed-accounts.sql) và [địa chỉ](../../../backend/database/migrations/auth-seed-addresses.sql) nằm trong migrations. Wrapper Node nhận mật khẩu/mã tỉnh qua môi trường riêng, băm trước bind và trả ID SQL cấp; không lưu mật khẩu/hash thật vào repo, không ép ID minh họa. Seed một lần, trùng email/địa chỉ cũ thì rollback/dừng đối chiếu. Không seed token hoặc phiên đang hoạt động. ID ở local và Azure không mặc định giống nhau. Schema tài khoản/thử sai/phiên/token và seed tài khoản đã chạy SQL local; [bằng chứng](../../kiem-thu/bang-chung/auth-sql-local-2026-12-09.json) ghi riêng metadata và 15 ca API. Địa chỉ/outbox chưa áp dụng; không có kết quả Azure hoặc SMTP thật.

Theo xác nhận mới nhất, login báo riêng lỗi định dạng; email chưa đăng ký/mật khẩu không khớp SQL đều trả “Email hoặc mật khẩu không đúng.” Quên mật khẩu dùng phản hồi chung, thay yêu cầu 404 trước đó. Phù hợp hướng dẫn [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html); không coi email đúng định dạng hoặc có trong SQL là xác minh chủ hộp thư.

requestPasswordReset dùng một INSERT SELECT vào email_outbox cho tài khoản active rồi trả 202/requested=true không kèm số dòng, event_key hoặc token. Không tra email bằng endpoint công khai riêng hoặc đợi SMTP để phản hồi. Worker xử lý kind password_reset mới sinh token ngẫu nhiên 32 byte và lưu hash vào password_reset_requests, hạn 30 phút. SMTP lỗi giữ công việc failed với cùng event_key để gửi lại; không trả công khai lỗi khác nhau theo email tồn tại. Chưa đo khác biệt thời gian trên SQL thật, không cam kết chống mọi kênh dò tài khoản từ test giả lập.

consumeResetToken kiểm tra lại thời hạn/used_at và user active trong transaction, cập nhật hash mật khẩu/thời gian, thu hồi phiên và mọi token cũ, ghi email password_changed vào email_outbox cùng transaction. event_key thông báo được dẫn xuất ổn định từ hash yêu cầu reset; gửi lại dùng cùng key. UI chỉ coi mật khẩu đổi khi API xác nhận; email chưa được nhận gửi thì hiện pending, không rollback mật khẩu đã commit.

Model [email-notification.model.js](../../../backend/src/models/auth/email-notification.model.js) chỉ claim event_key auth:* với kind password_reset/password_changed và order_id NULL; không đọc/sửa email đơn hàng. Trạng thái pending/failed → sending → sent, attempts tăng, last_error chỉ lưu mã lỗi an toàn. Claim bằng UPDATE nguyên tử, không thêm bảng/cột lease riêng. Worker bị ngắt khi sending cần bên vận hành đối chiếu trước khi cho retry; không tự reset công việc có thể đang gửi. SMTP có thể đã nhận thư trước khi sent được lưu, nên chỉ hỗ trợ gửi lại theo kiểu ít nhất một lần.

Yến cung cấp Nodemailer + Gmail SMTP + App Password và hợp đồng sendEmail({to,subject,text}); Huy cấu hình riêng. Auth kiểm tra accepted từ dịch vụ chung, chưa thay file email.service.js của Yến hoặc tự thêm thư viện. [Công cụ xử lý email auth](../../../backend/scripts/retry-auth-notifications.js) chỉ chạy trên DB phát triển đã được phép và xác nhận, tối đa 20 việc/lượt; chưa có scheduler Vercel hoặc giới hạn lưu lượng gửi được nghiệm thu. Dịch vụ/worker/schema phải sẵn sàng trước khi thử gửi thật. SQL đã kết nối không chứng minh email hoạt động.
