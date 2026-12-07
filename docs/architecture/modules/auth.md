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
