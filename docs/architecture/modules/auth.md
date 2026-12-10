# auth — Tìm đúng file để làm và sửa lỗi

**Trạng thái:** `implemented_refactored` là mã bản nền đã được tách; `adapter` là điểm nối; `not_implemented` là phần phải lập trình theo phân công, chưa phải chức năng hoàn thành. Các adapter frontend chưa gắn vào HTML cũng chưa hoạt động.

**Bản làm việc mốc 18:00:** đăng ký/login/logout, danh tính và phiên đã thử SQL riêng. Các nhãn unverified_sql trong bảng nghĩa chưa nghiệm thu Azure/Render; các khung task sau giữ not_implemented.

**Báo cáo liên quan:** 3.6; 4.1.1–4.1.2; 4.3.3. Mã/tệp là phần GitHub; phần giải thích và bằng chứng viết đúng người trong [bảng báo cáo](../../bao-cao/phan-cong-muc-luc.csv). Người làm màn hình con có thể chỉ cung cấp đầu vào cho người viết chính.

| Tệp | Người phụ trách | Trách nhiệm | Trạng thái |
| --- | --- | --- | --- |
| [backend/src/services/auth/registration.service.js](../../../backend/src/services/auth/registration.service.js) | Quang | đăng ký và xử lý email trùng | `implemented_unverified_sql` |
| [backend/src/controllers/auth/registration.controller.js](../../../backend/src/controllers/auth/registration.controller.js) | Quang | HTTP cho đăng ký và xử lý email trùng | `implemented_unverified_sql` |
| [backend/src/validators/auth/registration.validator.js](../../../backend/src/validators/auth/registration.validator.js) | Quang | Đầu vào cho đăng ký và xử lý email trùng | `implemented_local` |
| [backend/src/services/auth/session.service.js](../../../backend/src/services/auth/session.service.js) | Quang | login có đếm thử sai SQL và logout | `implemented_unverified_sql` |
| [backend/src/controllers/auth/session.controller.js](../../../backend/src/controllers/auth/session.controller.js) | Quang | HTTP login đặt cookie và logout xóa cookie | `implemented_unverified_sql` |
| [backend/src/validators/auth/session.validator.js](../../../backend/src/validators/auth/session.validator.js) | Quang | Đầu vào cho đăng nhập/đăng xuất và danh tính đã xác thực | `implemented_local` |
| [backend/src/services/auth/password-reset.service.js](../../../backend/src/services/auth/password-reset.service.js) | Quang | yêu cầu/hoàn tất khôi phục bằng token | `not_implemented` |
| [backend/src/controllers/auth/password-reset.controller.js](../../../backend/src/controllers/auth/password-reset.controller.js) | Quang | HTTP cho yêu cầu/hoàn tất khôi phục bằng token | `not_implemented` |
| [backend/src/validators/auth/password-reset.validator.js](../../../backend/src/validators/auth/password-reset.validator.js) | Quang | Đầu vào cho yêu cầu/hoàn tất khôi phục bằng token | `not_implemented` |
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
| [backend/src/models/auth/reset-token.model.js](../../../backend/src/models/auth/reset-token.model.js) | Quang | Truy vấn reset-token | `not_implemented` |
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

**Phạm vi mốc 18:00:** đăng ký/login/logout, băm mật khẩu, phiên, đọc danh tính và quyền Customer/Admin. Đã có kết quả SQL riêng; số migration và Azure/Render vẫn cần bên triển khai rà/kiểm thử. Chính sách auth đã được xác nhận; hồ sơ/địa chỉ/reset/email thuộc mốc 08:30.

### Thiết kế triển khai và điểm cần phối hợp

**Loại: GitHub. Ngày cập nhật: 08/12. Trạng thái: đã viết auth cơ bản và test local, chưa xác minh Azure SQL.**

| Phần | Trạng thái và trách nhiệm |
| --- | --- |
| Băm mật khẩu, sinh/kiểm tra phiên, thuộc tính bảo vệ cookie | Đặc tả kỹ thuật module auth tại 3 và bảng cookie 4; chủ module thực hiện và kiểm thử. Hiệu năng còn phải đo khi triển khai. |
| Chính sách email, trường đăng ký, ngưỡng thử sai và chuyển tiếp đăng ký | Chủ module đã xác nhận; mật khẩu sửa thành 8–16 ký tự gồm hoa/thường/số/ký tự đặc biệt. Chuyển/xóa địa chỉ mặc định và thao tác tài khoản mở rộng vẫn cần phối hợp ở lượt sau. |
| Kiểu/khóa SQL, biến môi trường, header CSRF và hợp đồng API dùng chung | Cần Huy/bên nhận đối chiếu trước tích hợp; không tự công bố đã áp dụng lên DB hoặc các module khác. |

Phạm vi hiện tại là FR-AUTH-01, NFR-SEC-01/02. Giữ HTML/CSS/JavaScript, Express, `mssql`, SQL Server, vai trò `customer`/`admin`, trạng thái `active`/`locked`, phiên 30 phút không hoạt động/24 giờ tuyệt đối. FR-AUTH-03/04 thuộc task sau; đặc tả GĐ1 giữ làm đầu vào, không coi là chức năng đã triển khai. Các ngưỡng auth bên dưới là lựa chọn đã xác nhận, không phải con số bắt buộc do OWASP quy định.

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

`GET /api/auth/me` chỉ trả {id,email,role,display_name,phone} cho chủ phiên. Bản 18h không triển khai sửa hồ sơ hoặc địa chỉ. Hash mật khẩu, mã/hash phiên và khóa giới hạn đăng nhập không đưa vào response hoặc log công khai.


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

**CSRF đang áp dụng cho auth 18h:** POST đăng ký/login/logout so khớp chính xác Origin với APP_BASE_URL; thiếu Origin thì dùng origin của Referer. Thiếu cả hai, Origin null hoặc khác nguồn bị từ chối 403 trước khi gọi SQL. JSON gửi Content-Type application/json; logout gửi {} cùng cookie. Chưa áp dụng header X-Memoria-Request hoặc biến APP_ORIGIN; không yêu cầu các module khác đổi hợp đồng vì tài liệu này. SameSite chỉ là lớp bổ sung, cookie không thay kiểm tra nguồn.

### 5. Bàn giao đúng mốc 18:00

SQL task này chỉ gồm users/login_attempts/auth_sessions, seed hai Customer/một Admin và xác minh 19 cột. Tệp/phụ thuộc/cách chạy và khả năng chạy lại tại [phiếu bàn giao](../../../backend/database/migrations/auth-handoff.md). Không phụ thuộc provinces, orders, reset token hoặc email_outbox để bắt đầu nhận auth.

GET /api/auth/me chỉ đọc danh tính từ phiên cho header và module; không sửa hồ sơ. requireAuth gắn req.user={id,role} từ SQL; Customer/Admin không do client khai. API, cookie và ví dụ middleware tại [hướng dẫn dùng chung](../../api/README.md#các-module-dùng-chung-xác-thực-mốc-1800).

Ca nghiệm thu: đăng ký/email trùng sau chuẩn hóa và đồng thời; sai định dạng; sai đăng nhập/thử sai/khóa; hai Customer và Admin; 401 chưa login/hết phiên; 403 sai vai trò; cookie mới/gia hạn/logout; nhận lại phiên khi đổi trang; không lộ hash/token/danh tính khác. Xem [kế hoạch kiểm thử](../../kiem-thu/ke-hoach-va-mau-kiem-thu.md). Kết quả mock, SQL riêng và bản triển khai phải ghi riêng phiên bản/môi trường.

Nội dung khôi phục/email, CRUD địa chỉ và đổi mật khẩu tách sang task 08:30; không nộp hoặc ghi đạt trong task 18h. Các quyết định GĐ1 giữ nguyên tại [đặc tả tài khoản](../../giai-doan-1/quang-tai-khoan-phan-quyen.md).
