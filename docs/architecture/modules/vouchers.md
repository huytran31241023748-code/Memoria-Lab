# vouchers — Tìm đúng file để làm và sửa lỗi

**Trạng thái:** `implemented_refactored` là mã bản nền đã được tách; `adapter` là điểm nối; `not_implemented` là phần phải lập trình theo phân công, chưa phải chức năng hoàn thành. Các adapter frontend chưa gắn vào HTML cũng chưa hoạt động.

**Báo cáo liên quan:** 3.9.4; 4.3.8. Mã/tệp là phần GitHub; phần giải thích và bằng chứng viết đúng người trong [bảng báo cáo](../../bao-cao/phan-cong-muc-luc.csv). Người làm màn hình con có thể chỉ cung cấp đầu vào cho người viết chính.

| Tệp | Người phụ trách | Trách nhiệm | Trạng thái |
| --- | --- | --- | --- |
| [backend/src/services/vouchers/eligibility.service.js](../../../backend/src/services/vouchers/eligibility.service.js) | Cường | điều kiện và số tiền được giảm | `not_implemented` |
| [backend/src/controllers/vouchers/eligibility.controller.js](../../../backend/src/controllers/vouchers/eligibility.controller.js) | Cường | HTTP cho điều kiện và số tiền được giảm | `not_implemented` |
| [backend/src/validators/vouchers/eligibility.validator.js](../../../backend/src/validators/vouchers/eligibility.validator.js) | Cường | Đầu vào cho điều kiện và số tiền được giảm | `not_implemented` |
| [backend/src/services/vouchers/management.service.js](../../../backend/src/services/vouchers/management.service.js) | Cường | quản lý voucher | `not_implemented` |
| [backend/src/controllers/vouchers/management.controller.js](../../../backend/src/controllers/vouchers/management.controller.js) | Cường | HTTP cho quản lý voucher | `not_implemented` |
| [backend/src/validators/vouchers/management.validator.js](../../../backend/src/validators/vouchers/management.validator.js) | Cường | Đầu vào cho quản lý voucher | `not_implemented` |
| [backend/src/services/vouchers/usage.service.js](../../../backend/src/services/vouchers/usage.service.js) | Cường | giữ/trừ/hoàn lượt an toàn theo chính sách | `not_implemented` |
| [backend/src/controllers/vouchers/usage.controller.js](../../../backend/src/controllers/vouchers/usage.controller.js) | Cường | HTTP cho giữ/trừ/hoàn lượt an toàn theo chính sách | `not_implemented` |
| [backend/src/validators/vouchers/usage.validator.js](../../../backend/src/validators/vouchers/usage.validator.js) | Cường | Đầu vào cho giữ/trừ/hoàn lượt an toàn theo chính sách | `not_implemented` |
| [backend/src/controllers/vouchers.controller.js](../../../backend/src/controllers/vouchers.controller.js) | Cường | Điểm nối các phần controllers | `adapter` |
| [backend/src/services/vouchers.service.js](../../../backend/src/services/vouchers.service.js) | Cường | Điểm nối các phần services | `adapter` |
| [backend/src/validators/vouchers.validator.js](../../../backend/src/validators/vouchers.validator.js) | Cường | Điểm nối các phần validators | `adapter` |
| [backend/src/models/vouchers/voucher.model.js](../../../backend/src/models/vouchers/voucher.model.js) | Cường | Truy vấn voucher | `not_implemented` |
| [backend/src/models/vouchers/usage.model.js](../../../backend/src/models/vouchers/usage.model.js) | Cường | Truy vấn usage | `not_implemented` |
| [backend/src/models/vouchers.model.js](../../../backend/src/models/vouchers.model.js) | Cường | Điểm nối truy vấn | `adapter` |
| [backend/src/routes/vouchers.routes.js](../../../backend/src/routes/vouchers.routes.js) | Cường | Định tuyến theo thao tác và chốt quyền | `adapter` |

## Cách làm đúng phạm vi

1. Nhận đặc tả/dữ liệu từ giai đoạn trước; mở đúng tệp tại bảng trên.
2. Chỉ đặt xử lý thuộc trách nhiệm tệp; điểm nối chỉ import/export, không dồn nghiệp vụ trở lại.
3. Nếu đổi đầu vào/đầu ra, cập nhật người gọi, đặc tả và test cùng PR.
4. Ghi lỗi theo đường dẫn, hàm, dữ liệu và bước tái hiện; khi sửa kiểm tra phần này và điểm nối liên quan.
5. Đối chiếu báo cáo: nêu file/lớp, luồng dữ liệu, xử lý và kết quả thật; không chỉ chèn link repository.
