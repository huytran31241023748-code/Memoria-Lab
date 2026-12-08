# auth — Tìm đúng file để làm và sửa lỗi

**Trạng thái:** `implemented_refactored` là mã bản nền đã được tách; `adapter` là điểm nối; `not_implemented` là phần phải lập trình theo phân công, chưa phải chức năng hoàn thành. Các adapter frontend chưa gắn vào HTML cũng chưa hoạt động.

**Báo cáo liên quan:** 3.6; 4.1.1–4.1.2; 4.3.3. Mã/tệp là phần GitHub; phần giải thích và bằng chứng viết đúng người trong [bảng báo cáo](../../bao-cao/phan-cong-muc-luc.csv). Người làm màn hình con có thể chỉ cung cấp đầu vào cho người viết chính.

| Tệp | Người phụ trách | Trách nhiệm | Trạng thái |
| --- | --- | --- | --- |
| [backend/src/services/auth/registration.service.js](../../../backend/src/services/auth/registration.service.js) | Quang | đăng ký và xử lý email trùng | `not_implemented` |
| [backend/src/controllers/auth/registration.controller.js](../../../backend/src/controllers/auth/registration.controller.js) | Quang | HTTP cho đăng ký và xử lý email trùng | `not_implemented` |
| [backend/src/validators/auth/registration.validator.js](../../../backend/src/validators/auth/registration.validator.js) | Quang | Đầu vào cho đăng ký và xử lý email trùng | `not_implemented` |
| [backend/src/services/auth/session.service.js](../../../backend/src/services/auth/session.service.js) | Quang | đăng nhập/đăng xuất và danh tính đã xác thực | `not_implemented` |
| [backend/src/controllers/auth/session.controller.js](../../../backend/src/controllers/auth/session.controller.js) | Quang | HTTP cho đăng nhập/đăng xuất và danh tính đã xác thực | `not_implemented` |
| [backend/src/validators/auth/session.validator.js](../../../backend/src/validators/auth/session.validator.js) | Quang | Đầu vào cho đăng nhập/đăng xuất và danh tính đã xác thực | `not_implemented` |
| [backend/src/services/auth/password-reset.service.js](../../../backend/src/services/auth/password-reset.service.js) | Quang | yêu cầu/hoàn tất khôi phục bằng token | `not_implemented` |
| [backend/src/controllers/auth/password-reset.controller.js](../../../backend/src/controllers/auth/password-reset.controller.js) | Quang | HTTP cho yêu cầu/hoàn tất khôi phục bằng token | `not_implemented` |
| [backend/src/validators/auth/password-reset.validator.js](../../../backend/src/validators/auth/password-reset.validator.js) | Quang | Đầu vào cho yêu cầu/hoàn tất khôi phục bằng token | `not_implemented` |
| [backend/src/services/auth/profile.service.js](../../../backend/src/services/auth/profile.service.js) | Quang | hồ sơ tài khoản hiện tại | `not_implemented` |
| [backend/src/controllers/auth/profile.controller.js](../../../backend/src/controllers/auth/profile.controller.js) | Quang | HTTP cho hồ sơ tài khoản hiện tại | `not_implemented` |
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
| [backend/src/models/auth/account.model.js](../../../backend/src/models/auth/account.model.js) | Quang | Truy vấn account | `not_implemented` |
| [backend/src/models/auth/address.model.js](../../../backend/src/models/auth/address.model.js) | Quang | Truy vấn address | `not_implemented` |
| [backend/src/models/auth/reset-token.model.js](../../../backend/src/models/auth/reset-token.model.js) | Quang | Truy vấn reset-token | `not_implemented` |
| [backend/src/models/auth.model.js](../../../backend/src/models/auth.model.js) | Quang | Điểm nối truy vấn | `adapter` |
| [backend/src/routes/auth.routes.js](../../../backend/src/routes/auth.routes.js) | Quang | Định tuyến theo thao tác và chốt quyền | `adapter` |

## Cách làm đúng phạm vi

1. Nhận đặc tả/dữ liệu từ giai đoạn trước; mở đúng tệp tại bảng trên.
2. Chỉ đặt xử lý thuộc trách nhiệm tệp; điểm nối chỉ import/export, không dồn nghiệp vụ trở lại.
3. Nếu đổi đầu vào/đầu ra, cập nhật người gọi, đặc tả và test cùng PR.
4. Ghi lỗi theo đường dẫn, hàm, dữ liệu và bước tái hiện; khi sửa kiểm tra phần này và điểm nối liên quan.
5. Đối chiếu báo cáo: nêu file/lớp, luồng dữ liệu, xử lý và kết quả thật; không chỉ chèn link repository.

## Chuẩn bị triển khai GĐ2

**Phạm vi:** tài liệu làm việc cho GĐ2, chuyển từ phần nghiên cứu bổ sung ngày 08/12. Căn cứ đầu vào là [đặc tả GĐ1](../../giai-doan-1/quang-tai-khoan-phan-quyen.md) và QUY ƯỚC CHUNG. Tài liệu này không bổ sung điều kiện nghiệm thu GĐ1. Thiết kế nội bộ, chính sách còn mở và giao tiếp cần phối hợp có trạng thái riêng bên dưới; chưa có SQL/API auth được triển khai từ nội dung này.

### Thiết kế triển khai và điểm cần phối hợp

**Loại: GitHub. Ngày bổ sung: 08/12. Trạng thái: đã xác định thiết kế nội bộ; các điểm cần xác nhận ghi riêng; chưa triển khai.**

| Phần | Trạng thái và trách nhiệm |
| --- | --- |
| Băm mật khẩu, sinh/kiểm tra phiên, thuộc tính bảo vệ cookie | Đặc tả kỹ thuật module auth tại 3 và bảng cookie 4; chủ module thực hiện và kiểm thử. Hiệu năng còn phải đo khi triển khai. |
| Chính sách email, trường nhập, ngưỡng thử sai, đăng ký và địa chỉ mặc định | Phương án tại 1, 2, 5 còn cần xác nhận vì ảnh hưởng định danh, điều kiện sử dụng, biểu mẫu và checkout. |
| Kiểu/khóa SQL, biến môi trường, header CSRF và hợp đồng API dùng chung | Cần Huy/bên nhận đối chiếu trước tích hợp; không tự công bố đã áp dụng lên DB hoặc các module khác. |

Phạm vi là FR-AUTH-01/03/04, NFR-SEC-01/02. Giữ HTML/CSS/JavaScript, Express, `mssql`, SQL Server, vai trò `customer`/`admin`, trạng thái `active`/`locked`, phiên 30 phút không hoạt động/24 giờ tuyệt đối và reset 30 phút dùng một lần. Không nâng FR-AUTH-04 từ Should thành Must. Các ngưỡng mới dưới đây là lựa chọn đề xuất cho dự án, không phải con số bắt buộc do OWASP quy định.

### 1. Đầu vào, email và dữ liệu trả về

| Trường | Phương án đề xuất | Dữ liệu SQL dự kiến để duyệt |
| --- | --- | --- |
| `email` | Bắt buộc; trim hai đầu, giới hạn 254 ký tự ASCII, local-part tối đa 64; kiểm tra định dạng hộp thư thông dụng, không khoảng trắng bên trong/ký tự điều khiển. Email quốc tế cần phương án riêng trước khi mở hỗ trợ. | `VARCHAR(254) NOT NULL`, duy nhất theo quy tắc bên dưới |
| `password` | Bắt buộc; 15–128 Unicode code point vì bản đầu chưa có MFA; cho phép khoảng trắng, Unicode và paste, không ép tổ hợp hoa/thường/số/ký hiệu. Không trim, không đổi hoa/thường, không cắt ngắn; từ chối chuỗi vượt ngưỡng trước khi băm. Bổ sung kiểm tra mật khẩu phổ biến bằng danh sách cục bộ được rà nguồn khi triển khai. | Chỉ lưu `password_hash VARCHAR(255) NOT NULL`; không lưu trường mật khẩu rõ |
| `confirm_password` | Form đăng ký bắt buộc nhập và phải trùng mật khẩu; nếu gửi qua API thì backend cũng đối chiếu. | Không có cột SQL |
| `display_name` | Bắt buộc khi đăng ký; trim, 1–100 code point, từ chối ký tự điều khiển. Hiển thị dưới dạng văn bản, không diễn giải HTML. | `NVARCHAR(200) NOT NULL` để chứa tối đa 100 code point kể cả ký tự cần hai đơn vị UTF-16 |
| `phone` | Không bắt buộc khi đăng ký; thiếu hoặc chuỗi rỗng thành `NULL`. Khi có phải đúng 10 chữ số ASCII bắt đầu bằng `0`. | `VARCHAR(10) NULL` |
| `role`, `status`, ID và thời điểm | Server gán `customer`, `active`, ID và UTC khi tạo. Từ chối trường do client tự khai ngoài danh sách cho phép; không âm thầm nhận role/status. | Giữ tên/miền giá trị của bảng chung |

Độ dài và cách nhập mật khẩu tham khảo [OWASP Authentication — Password Strength Controls](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html#implement-proper-password-strength-controls); ngưỡng tối đa 128 là đề xuất riêng của dự án. Với email bản đầu, đề xuất nhận local-part dạng dot-atom ASCII: chữ/số và ký tự đặc biệt hợp lệ của dot-atom, dấu chấm không ở đầu/cuối hoặc liền nhau; domain gồm ít nhất hai nhãn, mỗi nhãn 1–63 chữ/số/dấu gạch ngang và không có gạch ngang ở đầu/cuối. Không nhận tên hiển thị kèm địa chỉ, local-part có dấu nháy kép hoặc domain literal trong bản đầu; cần kiểm tra parser bằng ca hợp lệ/không hợp lệ trước khi tích hợp, không coi kiểm tra định dạng là xác minh quyền sở hữu hộp thư.

**Chính sách so sánh email đề xuất:** coi email đăng nhập là định danh không phân biệt hoa/thường cho cả địa chỉ; lưu giá trị ASCII đã trim và chuyển chữ thường vào cột `users.email` hiện có. Ví dụ ` Khach.A@Example.TEST ` và `khach.a@example.test` là cùng định danh. Giữ dấu chấm và phần `+tag`: `khach.a+in@example.test` là định danh khác `khach.a@example.test`. Dùng cùng một hàm chuẩn hóa cho đăng ký, đăng nhập và reset. Ràng buộc UNIQUE ở SQL phải đồng nhất với phép so sánh này; kiểm tra trùng trong code không thay được UNIQUE khi hai request đồng thời.

OWASP lưu ý local-part có thể phân biệt hoa/thường theo SMTP; việc gộp hoa/thường ở đây là **lựa chọn của ứng dụng cần nhóm duyệt**, có thể gộp hai hộp thư trên nhà cung cấp phân biệt local-part. Phương án này dùng một cột theo schema chung và không giữ bản gốc để hiển thị. Nếu nhóm cần hỗ trợ nhà cung cấp đó hoặc giữ email gốc, phải duyệt chính sách/cột so sánh riêng trước khi nhập dữ liệu; không tự gộp tài khoản cũ. [Nguồn về email](https://cheatsheetseries.owasp.org/cheatsheets/Email_Validation_and_Verification_Cheat_Sheet.html).

`GET /api/auth/me` chỉ trả `{id,email,role,display_name,phone}` cho chủ phiên. `PATCH /api/auth/me` chỉ nhận `display_name`, `phone`; đổi email không nằm trong cập nhật hồ sơ thông thường. API địa chỉ trả trường địa chỉ và `id` của địa chỉ thuộc chủ phiên; không trả dữ liệu của tài khoản khác. Hash mật khẩu, hash/token phiên, thông tin reset và khóa giới hạn đăng nhập không được đưa vào response hoặc log công khai.

**Địa chỉ đề xuất để đối chiếu checkout:** khi tạo, bắt buộc `recipient_name` 1–100 code point, `phone` theo quy tắc 10 số đã có, `province_code` thuộc danh mục nhóm duyệt, `ward` 1–100 và `detail` 1–255 code point sau trim. `district` tùy chọn, tối đa 100, thiếu thành `NULL`; `is_default` là boolean, thiếu thành `false`. SQL dự kiến dùng `NVARCHAR(200)` cho tên/ward/district và `NVARCHAR(510)` cho detail; kiểu/độ dài mã tỉnh theo danh mục chung, không tự đặt mã. Mỗi tài khoản có thể chưa có địa chỉ mặc định nhưng không có hai mặc định. Đề xuất đổi mặc định bằng transaction bỏ cờ cũ rồi đặt cờ mới; xóa địa chỉ mặc định để tài khoản không có mặc định, không tự chọn địa chỉ khác. Duyệt quy trình này cùng bên checkout trước khi viết SQL/API; snapshot đơn cũ không thay đổi.

### 2. Giới hạn đăng nhập sai

Đề xuất ngưỡng khởi đầu **5 lần sai trong cửa sổ 15 phút, tạm chặn 15 phút kể từ lần sai thứ 5**. Đây là phương án cân bằng ban đầu để nhóm thử, không phải ngưỡng đã được đo trên môi trường triển khai. OWASP yêu cầu cân nhắc số lần, cửa sổ và thời gian chặn, đồng thời lưu ý nguy cơ kẻ xấu cố tình làm người khác bị chặn. [Nguồn về login throttling](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html#login-throttling).

| Tình huống | Xử lý đề xuất |
| --- | --- |
| Khóa đếm | `attempt_key` là HMAC-SHA-256 của email đã chuẩn hóa, xuất 64 ký tự hex; đề xuất `CHAR(64)` làm PK. Khóa bí mật `AUTH_ATTEMPT_KEY_SECRET` dùng chung giữa các instance, chỉ cấp qua môi trường; cần người quản lý triển khai tiếp nhận. Không đưa email rõ vào khóa/log. |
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

Thiết kế cookie dưới đây áp dụng với frontend và API phục vụ **cùng origin** như `backend/src/app.js` hiện tại; các trang gọi `/api/...`. URL triển khai cụ thể do Huy bàn giao. Không mở CORS có credentials cho mọi domain hoặc tự coi mọi tên miền Preview là tin cậy.

| Môi trường | Đặc tả cookie phiên |
| --- | --- |
| Preview/Production HTTPS | `__Host-memoria_session`; `HttpOnly; Secure; SameSite=Lax; Path=/`; không có `Domain`; `Max-Age` tối đa số giây còn lại đến hạn tuyệt đối 24 giờ |
| Máy phát triển HTTP | `memoria_session_dev`; `HttpOnly; SameSite=Lax; Path=/`, không `Secure`; chỉ dùng localhost trong môi trường development. Không áp dụng ngoại lệ này cho URL công khai. |
| Đăng xuất/hết phiên | Thu hồi trong SQL trước khi xác nhận logout; xóa cookie cùng tên/Path/Domain như khi cấp với `Max-Age=0`. Phiên cũ phải bị từ chối dù trình duyệt vẫn giữ bản sao cookie. |

Sử dụng Lax để hỗ trợ điều hướng GET về website từ VNPay/link ngoài; callback thanh toán vẫn kiểm chữ ký/số tiền ở backend và không phụ thuộc cookie để xác nhận giao dịch. Cookie không chứa ID/role/mật khẩu. [OWASP Session Management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html), [MDN Set-Cookie](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie).

**CSRF cho API JavaScript đề xuất:** mọi POST/PATCH/PUT/DELETE từ trình duyệt, gồm đăng ký/đăng nhập/logout/reset, phải gửi header `X-Memoria-Request: 1`. Backend bắt buộc header này và kiểm tra `Origin` trùng chính xác origin cấu hình tin cậy (`APP_ORIGIN`, gồm scheme/host/port); nếu thiếu Origin thì đối chiếu origin của Referer, thiếu cả hai hoặc `Origin: null` thì từ chối. JSON endpoint chỉ nhận `application/json`; logout gửi `{}`. Upload multipart vẫn phải gửi header/kiểm tra nguồn, không ép multipart thành JSON. Lỗi CSRF trả `403 CSRF_REJECTED` trước thay đổi dữ liệu, không trả thông tin nguồn/secret nội bộ.

Đây là phương án custom header kết hợp kiểm tra nguồn, không dùng header làm danh tính hoặc token bí mật. SameSite chỉ bổ trợ. CORS không được cho origin không tin cậy gửi header kèm credentials. GET/HEAD/OPTIONS không thực hiện thao tác nghiệp vụ thay đổi dữ liệu. Chỉ loại trừ chính xác endpoint VNPay do nhà cung cấp gọi; endpoint đó phải có kiểm tra chữ ký riêng, không miễn toàn bộ `/api/payments`. Nếu chuyển sang form HTML gửi trực tiếp hoặc khác origin, phải rà lại và duyệt cơ chế token CSRF trước khi tích hợp. [OWASP CSRF Prevention — custom headers và kiểm tra Origin](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html).

### 5. Luồng tài khoản và hợp đồng để backend dùng chung

Các phản hồi dưới đây là **hợp đồng đề xuất**, dùng envelope chung tại [danh mục API](../../api/README.md), chưa mô tả hành vi đang hoạt động.

| Route hiện có | Đầu vào được phép | Thành công đề xuất | Lỗi dự kiến |
| --- | --- | --- | --- |
| `POST /api/auth/register` | `email`, `password`, `display_name`, tùy chọn `phone`, `confirm_password` theo mục 1 | `201`, `data.user={id,email,role,display_name,phone}`; tạo Customer active, chưa cấp phiên; giao diện chuyển đăng nhập và giữ đích đang chờ | `400 VALIDATION_ERROR`, `409 EMAIL_IN_USE`; không trả lỗi/constraint SQL thô |
| `POST /api/auth/login` | `email`, `password` | `200`, `data.user` cùng tập trường trên; cookie mới, không tái sử dụng mã phiên Guest; thu hồi phiên hiện tại nếu đổi tài khoản | `400 VALIDATION_ERROR`, `401 INVALID_CREDENTIALS` cho sai thông tin/tài khoản locked, `429 LOGIN_THROTTLED` |
| `POST /api/auth/logout` | `{}` và cookie | `200`, `data=null`; thu hồi phiên hiện tại, xóa cookie; không tự đăng xuất mọi thiết bị | `401 AUTH_REQUIRED` nếu phiên không hợp lệ; trình duyệt vẫn xóa trạng thái hiển thị và cookie được server xóa |
| `GET /api/auth/me` | Cookie; không nhận ID người dùng để chọn hồ sơ | `200`, `data={id,email,role,display_name,phone}` của chủ phiên | `401 AUTH_REQUIRED` nếu không hợp lệ/hết hạn/locked |
| `PATCH /api/auth/me` | Cookie, `display_name` và/hoặc `phone` | `200`, dữ liệu hồ sơ vừa lưu; trường hệ thống không thay đổi | `400 VALIDATION_ERROR` cho trường cấm, đầu vào sai hoặc body không có trường được sửa |
| `GET /api/auth/addresses` | Cookie; không nhận user_id để chọn chủ sở hữu | `200`, `data` là mảng địa chỉ của chủ phiên, mỗi phần tử `{id,recipient_name,phone,province_code,ward,detail,district,is_default}`; có thể rỗng | `401 AUTH_REQUIRED` nếu phiên không hợp lệ |
| `POST /api/auth/addresses` | Cookie và trường địa chỉ mục 1; không nhận `id`/`user_id` | `201`, `data` là địa chỉ vừa tạo theo cùng tập trường; server gắn chủ phiên, đặt mặc định trong transaction nếu có yêu cầu | `400 VALIDATION_ERROR`; `401 AUTH_REQUIRED` |
| `POST /api/auth/password-reset` | `email` | Đề xuất `202`, thông báo chung cho email tồn tại/không tồn tại; không trả token qua JSON | `400 VALIDATION_ERROR` cho định dạng sai, lỗi dịch vụ xử lý theo hợp đồng email cần nhận |

Mọi route còn chịu kiểm tra CSRF thích hợp và lỗi SQL tạm thời trả `503` theo quy ước chung. Việc đăng ký báo email trùng có nguy cơ dò email; đây là lựa chọn UX đề xuất cần nhóm duyệt, không áp dụng thông báo này cho đăng nhập/reset. Bản đầu chưa có yêu cầu bắt buộc xác minh email lúc đăng ký: phương án GĐ2 chưa thêm luồng đó; phải ghi giới hạn email chưa được chứng minh thuộc người đăng ký, không dùng đăng ký làm bằng chứng sở hữu email. Đổi email/xác minh email cần quyết định riêng trước khi triển khai.

Khôi phục khi được triển khai: email chứa link token một lần 30 phút; trang mở link chưa tiêu thụ token, chỉ thao tác xác nhận đặt mật khẩu mới mới tiêu thụ. Ghi mật khẩu mới, đánh dấu token đã dùng và thu hồi toàn bộ phiên trong transaction; hai yêu cầu dùng cùng token chỉ một yêu cầu được thành công. Giao diện trở lại đăng nhập. Đổi mật khẩu yêu cầu phiên hợp lệ và mật khẩu hiện tại, sau thành công thu hồi các phiên và yêu cầu đăng nhập lại. Route xác nhận reset/đổi mật khẩu và sửa/xóa địa chỉ còn phải được duyệt, không tự thêm vào danh mục route đang hoạt động.

Thiết kế/giỏ giữa quá trình: sau đăng nhập chỉ giữ con trỏ đích nội bộ được cho phép; không nhận redirect URL ngoài. Backend xác thực lại chủ sở hữu và phiên bản thiết kế trước khi tạo giỏ; việc gửi lại request phải tránh tạo dòng trùng theo hợp đồng giỏ. Đổi tài khoản không tự gán nháp/giỏ của tài khoản cũ sang tài khoản mới. Thời hạn lưu nháp thực hiện theo Q07 đã được nhóm xác nhận.

### Biến thể kiểm thử kỹ thuật và chính sách auth

Mọi dòng dưới đây hiện **Chưa chạy — chưa có bản auth SQL**. Tên biến thể được ghi trong `du_lieu`/`cac_buoc`, không đổi mã ca. Tham số băm, quy tắc kiểm tra phiên và bảo vệ cookie theo đặc tả nội bộ 3–4. Các ngưỡng 5 lần/15 phút, 15–128 ký tự mật khẩu, giới hạn trường và giao tiếp dùng chung vẫn phụ thuộc xác nhận trong tài liệu này; không gộp trạng thái này thành yêu cầu duyệt lại toàn bộ kỹ thuật auth.

| Mã ca / biến thể | Dữ liệu và cách thử | Mong đợi theo đặc tả; phần chính sách còn mở áp dụng sau xác nhận |
| --- | --- | --- |
| QA-GD1-01 / email | Đăng ký `khach.a@example.test`, rồi ` Khach.A@Example.TEST `; thử `khach.a+in@example.test`; thử thiếu `@`, khoảng trắng bên trong, Unicode ngoài phạm vi đề xuất và quá 254 ký tự | Hai địa chỉ đầu trùng định danh; địa chỉ có `+in` không bị gộp; đầu vào sai bị từ chối; đăng nhập/reset dùng cùng chuẩn hóa |
| QA-GD1-01 / đăng ký đồng thời | Hai request cùng email mới chạy đồng thời | Đúng một tài khoản được tạo; request còn lại báo email trùng theo hợp đồng; không lộ lỗi UNIQUE/SQL |
| QA-GD1-01 / biên trường | Mật khẩu 14/15/128/129 code point, có khoảng trắng đầu/cuối và Unicode; tên rỗng/100/101 code point; điện thoại thiếu/đúng/sai; gửi role/status/ID tự khai | Biên được kiểm tra theo mục 1; mật khẩu không bị trim/cắt; từ chối trường hệ thống; tên hiển thị dưới dạng text |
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
