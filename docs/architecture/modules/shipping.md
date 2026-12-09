# shipping — Tìm đúng file để làm và sửa lỗi

**Trạng thái:** `implemented_refactored` là mã bản nền đã được tách; `adapter` là điểm nối; `not_implemented` là phần phải lập trình theo phân công, chưa phải chức năng hoàn thành. Các adapter frontend chưa gắn vào HTML cũng chưa hoạt động.

**Báo cáo liên quan:** 3.9.3; 4.3.8. Mã/tệp là phần GitHub; phần giải thích và bằng chứng viết đúng người trong [bảng báo cáo](../../bao-cao/phan-cong-muc-luc.csv). Người làm màn hình con có thể chỉ cung cấp đầu vào cho người viết chính.

| Tệp | Người phụ trách | Trách nhiệm | Trạng thái |
| --- | --- | --- | --- |
| [backend/src/services/shipping/quote.service.js](../../../backend/src/services/shipping/quote.service.js) | Vũ Huy | phí từ bảng đã được nhóm duyệt | `not_implemented` |
| [backend/src/controllers/shipping/quote.controller.js](../../../backend/src/controllers/shipping/quote.controller.js) | Vũ Huy | HTTP cho phí từ bảng đã được nhóm duyệt | `not_implemented` |
| [backend/src/validators/shipping/quote.validator.js](../../../backend/src/validators/shipping/quote.validator.js) | Vũ Huy | Đầu vào cho phí từ bảng đã được nhóm duyệt | `not_implemented` |
| [backend/src/services/shipping/tracking.service.js](../../../backend/src/services/shipping/tracking.service.js) | Vũ Huy | trạng thái giao hàng và ghi nhận giao thất bại | `not_implemented` |
| [backend/src/controllers/shipping/tracking.controller.js](../../../backend/src/controllers/shipping/tracking.controller.js) | Vũ Huy | HTTP cho trạng thái giao hàng và ghi nhận giao thất bại | `not_implemented` |
| [backend/src/validators/shipping/tracking.validator.js](../../../backend/src/validators/shipping/tracking.validator.js) | Vũ Huy | Đầu vào cho trạng thái giao hàng và ghi nhận giao thất bại | `not_implemented` |
| [backend/src/controllers/shipping.controller.js](../../../backend/src/controllers/shipping.controller.js) | Vũ Huy | Điểm nối các phần controllers | `adapter` |
| [backend/src/services/shipping.service.js](../../../backend/src/services/shipping.service.js) | Vũ Huy | Điểm nối các phần services | `adapter` |
| [backend/src/validators/shipping.validator.js](../../../backend/src/validators/shipping.validator.js) | Vũ Huy | Điểm nối các phần validators | `adapter` |
| [backend/src/models/shipping/rate.model.js](../../../backend/src/models/shipping/rate.model.js) | Vũ Huy | Truy vấn rate | `not_implemented` |
| [backend/src/models/shipping/shipment.model.js](../../../backend/src/models/shipping/shipment.model.js) | Vũ Huy | Truy vấn shipment | `not_implemented` |
| [backend/src/models/shipping.model.js](../../../backend/src/models/shipping.model.js) | Vũ Huy | Điểm nối truy vấn | `adapter` |
| [backend/src/routes/shipping.routes.js](../../../backend/src/routes/shipping.routes.js) | Vũ Huy | Định tuyến theo thao tác và chốt quyền | `adapter` |

## Cách làm đúng phạm vi

1. Nhận đặc tả/dữ liệu từ giai đoạn trước; mở đúng tệp tại bảng trên.
2. Chỉ đặt xử lý thuộc trách nhiệm tệp; điểm nối chỉ import/export, không dồn nghiệp vụ trở lại.
3. Nếu đổi đầu vào/đầu ra, cập nhật người gọi, đặc tả và test cùng PR.
4. Ghi lỗi theo đường dẫn, hàm, dữ liệu và bước tái hiện; khi sửa kiểm tra phần này và điểm nối liên quan.
5. Đối chiếu báo cáo: nêu file/lớp, luồng dữ liệu, xử lý và kết quả thật; không chỉ chèn link repository.

## Tiến độ GĐ2 (08/12, nhánh `feature/payment-shipping`)

Báo phí (`quoteShipping`, `quoteShippingForOrder`) và dữ liệu vận chuyển (`createShipment`, `getShipment`, `updateShipment`) đã có mã, chạy test đơn vị bằng model giả lập: `backend/tests/shipping-quote.test.js`, `backend/tests/shipping-tracking.test.js`. Chưa đổi nhãn trạng thái vì **chưa** chạy trên SQL Server và chưa kiểm thử tích hợp. Model dùng chung [db-session.model.js](../../../backend/src/models/payments/db-session.model.js) và [order-payment.model.js](../../../backend/src/models/payments/order-payment.model.js) của module payments. Hợp đồng và lỗi: [docs/api/README.md](../../api/README.md#thanh-toán-cod-và-vận-chuyển-vũ-huy).
