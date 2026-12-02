# uploads — Tìm đúng file để làm và sửa lỗi

**Trạng thái:** `implemented_refactored` là mã bản nền đã được tách; `adapter` là điểm nối; `not_implemented` là phần phải lập trình theo phân công, chưa phải chức năng hoàn thành. Các adapter frontend chưa gắn vào HTML cũng chưa hoạt động.

**Báo cáo liên quan:** 3.2–3.3; 4.1.4. Mã/tệp là phần GitHub; phần giải thích và bằng chứng viết đúng người trong [bảng báo cáo](../../bao-cao/phan-cong-muc-luc.csv). Người làm màn hình con có thể chỉ cung cấp đầu vào cho người viết chính.

| Tệp | Người phụ trách | Trách nhiệm | Trạng thái |
| --- | --- | --- | --- |
| [backend/src/services/uploads/receive.service.js](../../../backend/src/services/uploads/receive.service.js) | Yến | tiếp nhận và ghi thông tin file | `not_implemented` |
| [backend/src/controllers/uploads/receive.controller.js](../../../backend/src/controllers/uploads/receive.controller.js) | Yến | HTTP cho tiếp nhận và ghi thông tin file | `not_implemented` |
| [backend/src/validators/uploads/receive.validator.js](../../../backend/src/validators/uploads/receive.validator.js) | Yến | Đầu vào cho tiếp nhận và ghi thông tin file | `not_implemented` |
| [backend/src/services/uploads/access.service.js](../../../backend/src/services/uploads/access.service.js) | Yến | đọc file riêng tư đúng quyền | `not_implemented` |
| [backend/src/controllers/uploads/access.controller.js](../../../backend/src/controllers/uploads/access.controller.js) | Yến | HTTP cho đọc file riêng tư đúng quyền | `not_implemented` |
| [backend/src/validators/uploads/access.validator.js](../../../backend/src/validators/uploads/access.validator.js) | Yến | Đầu vào cho đọc file riêng tư đúng quyền | `not_implemented` |
| [backend/src/services/uploads/validation.service.js](../../../backend/src/services/uploads/validation.service.js) | Yến | kiểm tra định dạng thực và giới hạn đã chốt | `not_implemented` |
| [backend/src/controllers/uploads/validation.controller.js](../../../backend/src/controllers/uploads/validation.controller.js) | Yến | HTTP cho kiểm tra định dạng thực và giới hạn đã chốt | `not_implemented` |
| [backend/src/validators/uploads/validation.validator.js](../../../backend/src/validators/uploads/validation.validator.js) | Yến | Đầu vào cho kiểm tra định dạng thực và giới hạn đã chốt | `not_implemented` |
| [backend/src/controllers/uploads.controller.js](../../../backend/src/controllers/uploads.controller.js) | Yến | Điểm nối các phần controllers | `adapter` |
| [backend/src/services/uploads.service.js](../../../backend/src/services/uploads.service.js) | Yến | Điểm nối các phần services | `adapter` |
| [backend/src/validators/uploads.validator.js](../../../backend/src/validators/uploads.validator.js) | Yến | Điểm nối các phần validators | `adapter` |
| [backend/src/models/uploads/file.model.js](../../../backend/src/models/uploads/file.model.js) | Yến | Truy vấn file | `not_implemented` |
| [backend/src/models/uploads.model.js](../../../backend/src/models/uploads.model.js) | Yến | Điểm nối truy vấn | `adapter` |
| [backend/src/routes/uploads.routes.js](../../../backend/src/routes/uploads.routes.js) | Yến | Định tuyến theo thao tác và chốt quyền | `adapter` |

## Cách làm đúng phạm vi

1. Nhận đặc tả/dữ liệu từ giai đoạn trước; mở đúng tệp tại bảng trên.
2. Chỉ đặt xử lý thuộc trách nhiệm tệp; điểm nối chỉ import/export, không dồn nghiệp vụ trở lại.
3. Nếu đổi đầu vào/đầu ra, cập nhật người gọi, đặc tả và test cùng PR.
4. Ghi lỗi theo đường dẫn, hàm, dữ liệu và bước tái hiện; khi sửa kiểm tra phần này và điểm nối liên quan.
5. Đối chiếu báo cáo: nêu file/lớp, luồng dữ liệu, xử lý và kết quả thật; không chỉ chèn link repository.
