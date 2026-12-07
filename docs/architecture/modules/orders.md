# orders — Tìm đúng file để làm và sửa lỗi

**Trạng thái:** `implemented_refactored` là mã bản nền đã được tách; `adapter` là điểm nối; `not_implemented` là phần phải lập trình theo phân công, chưa phải chức năng hoàn thành. Các adapter frontend chưa gắn vào HTML cũng chưa hoạt động.

**Báo cáo liên quan:** 3.8; 3.9.5; 4.3.6. Mã/tệp là phần GitHub; phần giải thích và bằng chứng viết đúng người trong [bảng báo cáo](../../bao-cao/phan-cong-muc-luc.csv). Người làm màn hình con có thể chỉ cung cấp đầu vào cho người viết chính.

**Đầu vào cần phối hợp:** products, designs, cart, vouchers, shipping, payments. Đây là phụ thuộc nghiệp vụ cần bàn giao theo mốc, không phải xác nhận các module đã gọi nhau hoàn chỉnh.

| Tệp | Người phụ trách | Trách nhiệm | Trạng thái |
| --- | --- | --- | --- |
| [backend/src/services/orders/query.service.js](../../../backend/src/services/orders/query.service.js) | Quyên | đọc đơn và lịch sử theo quyền | `not_implemented` |
| [backend/src/controllers/orders/query.controller.js](../../../backend/src/controllers/orders/query.controller.js) | Quyên | HTTP cho đọc đơn và lịch sử theo quyền | `not_implemented` |
| [backend/src/validators/orders/query.validator.js](../../../backend/src/validators/orders/query.validator.js) | Quyên | Đầu vào cho đọc đơn và lịch sử theo quyền | `not_implemented` |
| [backend/src/services/orders/checkout.service.js](../../../backend/src/services/orders/checkout.service.js) | Quyên | điều phối tạo đơn bằng transaction | `not_implemented` |
| [backend/src/controllers/orders/checkout.controller.js](../../../backend/src/controllers/orders/checkout.controller.js) | Quyên | HTTP cho điều phối tạo đơn bằng transaction | `not_implemented` |
| [backend/src/validators/orders/checkout.validator.js](../../../backend/src/validators/orders/checkout.validator.js) | Quyên | Đầu vào cho điều phối tạo đơn bằng transaction | `not_implemented` |
| [backend/src/services/orders/cancellation.service.js](../../../backend/src/services/orders/cancellation.service.js) | Quyên | điều kiện hủy và ảnh hưởng các phần liên quan | `not_implemented` |
| [backend/src/controllers/orders/cancellation.controller.js](../../../backend/src/controllers/orders/cancellation.controller.js) | Quyên | HTTP cho điều kiện hủy và ảnh hưởng các phần liên quan | `not_implemented` |
| [backend/src/validators/orders/cancellation.validator.js](../../../backend/src/validators/orders/cancellation.validator.js) | Quyên | Đầu vào cho điều kiện hủy và ảnh hưởng các phần liên quan | `not_implemented` |
| [backend/src/services/orders/revisions.service.js](../../../backend/src/services/orders/revisions.service.js) | Quyên | gửi bản sửa và yêu cầu duyệt lại | `not_implemented` |
| [backend/src/controllers/orders/revisions.controller.js](../../../backend/src/controllers/orders/revisions.controller.js) | Quyên | HTTP cho gửi bản sửa và yêu cầu duyệt lại | `not_implemented` |
| [backend/src/validators/orders/revisions.validator.js](../../../backend/src/validators/orders/revisions.validator.js) | Quyên | Đầu vào cho gửi bản sửa và yêu cầu duyệt lại | `not_implemented` |
| [backend/src/services/orders/pricing.service.js](../../../backend/src/services/orders/pricing.service.js) | Quyên | công thức tiền duy nhất tại server | `not_implemented` |
| [backend/src/controllers/orders/pricing.controller.js](../../../backend/src/controllers/orders/pricing.controller.js) | Quyên | HTTP cho công thức tiền duy nhất tại server | `not_implemented` |
| [backend/src/validators/orders/pricing.validator.js](../../../backend/src/validators/orders/pricing.validator.js) | Quyên | Đầu vào cho công thức tiền duy nhất tại server | `not_implemented` |
| [backend/src/services/orders/state.service.js](../../../backend/src/services/orders/state.service.js) | Quyên | kiểm tra quyền/điều kiện chuyển trạng thái đơn | `not_implemented` |
| [backend/src/controllers/orders/state.controller.js](../../../backend/src/controllers/orders/state.controller.js) | Quyên | HTTP cho kiểm tra quyền/điều kiện chuyển trạng thái đơn | `not_implemented` |
| [backend/src/validators/orders/state.validator.js](../../../backend/src/validators/orders/state.validator.js) | Quyên | Đầu vào cho kiểm tra quyền/điều kiện chuyển trạng thái đơn | `not_implemented` |
| [backend/src/services/orders/snapshot.service.js](../../../backend/src/services/orders/snapshot.service.js) | Quyên | bản lưu giá, địa chỉ, lựa chọn và thiết kế lúc đặt | `not_implemented` |
| [backend/src/controllers/orders/snapshot.controller.js](../../../backend/src/controllers/orders/snapshot.controller.js) | Quyên | HTTP cho bản lưu giá, địa chỉ, lựa chọn và thiết kế lúc đặt | `not_implemented` |
| [backend/src/validators/orders/snapshot.validator.js](../../../backend/src/validators/orders/snapshot.validator.js) | Quyên | Đầu vào cho bản lưu giá, địa chỉ, lựa chọn và thiết kế lúc đặt | `not_implemented` |
| [backend/src/services/orders/confirmation-email.service.js](../../../backend/src/services/orders/confirmation-email.service.js) | Quyên | nội dung xác nhận đơn, dùng tiện ích gửi email chung | `not_implemented` |
| [backend/src/controllers/orders/confirmation-email.controller.js](../../../backend/src/controllers/orders/confirmation-email.controller.js) | Quyên | HTTP cho nội dung xác nhận đơn, dùng tiện ích gửi email chung | `not_implemented` |
| [backend/src/validators/orders/confirmation-email.validator.js](../../../backend/src/validators/orders/confirmation-email.validator.js) | Quyên | Đầu vào cho nội dung xác nhận đơn, dùng tiện ích gửi email chung | `not_implemented` |
| [backend/src/controllers/orders.controller.js](../../../backend/src/controllers/orders.controller.js) | Quyên | Điểm nối các phần controllers | `adapter` |
| [backend/src/services/orders.service.js](../../../backend/src/services/orders.service.js) | Quyên | Điểm nối các phần services | `adapter` |
| [backend/src/validators/orders.validator.js](../../../backend/src/validators/orders.validator.js) | Quyên | Điểm nối các phần validators | `adapter` |
| [backend/src/models/orders/order.model.js](../../../backend/src/models/orders/order.model.js) | Quyên | Truy vấn order | `not_implemented` |
| [backend/src/models/orders/order-item.model.js](../../../backend/src/models/orders/order-item.model.js) | Quyên | Truy vấn order-item | `not_implemented` |
| [backend/src/models/orders/snapshot.model.js](../../../backend/src/models/orders/snapshot.model.js) | Quyên | Truy vấn snapshot | `not_implemented` |
| [backend/src/models/orders/state-history.model.js](../../../backend/src/models/orders/state-history.model.js) | Quyên | Truy vấn state-history | `not_implemented` |
| [backend/src/models/orders.model.js](../../../backend/src/models/orders.model.js) | Quyên | Điểm nối truy vấn | `adapter` |
| [backend/src/routes/orders.routes.js](../../../backend/src/routes/orders.routes.js) | Quyên | Định tuyến theo thao tác và chốt quyền | `adapter` |

## Cách làm đúng phạm vi

1. Nhận đặc tả/dữ liệu từ giai đoạn trước; mở đúng tệp tại bảng trên.
2. Chỉ đặt xử lý thuộc trách nhiệm tệp; điểm nối chỉ import/export, không dồn nghiệp vụ trở lại.
3. Nếu đổi đầu vào/đầu ra, cập nhật người gọi, đặc tả và test cùng PR.
4. Ghi lỗi theo đường dẫn, hàm, dữ liệu và bước tái hiện; khi sửa kiểm tra phần này và điểm nối liên quan.
5. Đối chiếu báo cáo: nêu file/lớp, luồng dữ liệu, xử lý và kết quả thật; không chỉ chèn link repository.
