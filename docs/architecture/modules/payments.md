# payments — Tìm đúng file để làm và sửa lỗi

**Trạng thái:** `implemented_refactored` là mã bản nền đã được tách; `adapter` là điểm nối; `not_implemented` là phần phải lập trình theo phân công, chưa phải chức năng hoàn thành. Các adapter frontend chưa gắn vào HTML cũng chưa hoạt động.

**Báo cáo liên quan:** 3.9.1–3.9.2; 4.3.7. Mã/tệp là phần GitHub; phần giải thích và bằng chứng viết đúng người trong [bảng báo cáo](../../bao-cao/phan-cong-muc-luc.csv). Người làm màn hình con có thể chỉ cung cấp đầu vào cho người viết chính.

**Đầu vào cần phối hợp:** orders. Đây là phụ thuộc nghiệp vụ cần bàn giao theo mốc, không phải xác nhận các module đã gọi nhau hoàn chỉnh.

| Tệp | Người phụ trách | Trách nhiệm | Trạng thái |
| --- | --- | --- | --- |
| [backend/src/services/payments/vnpay-request.service.js](../../../backend/src/services/payments/vnpay-request.service.js) | Vũ Huy | tạo yêu cầu thanh toán từ số tiền đơn | `not_implemented` |
| [backend/src/controllers/payments/vnpay-request.controller.js](../../../backend/src/controllers/payments/vnpay-request.controller.js) | Vũ Huy | HTTP cho tạo yêu cầu thanh toán từ số tiền đơn | `not_implemented` |
| [backend/src/validators/payments/vnpay-request.validator.js](../../../backend/src/validators/payments/vnpay-request.validator.js) | Vũ Huy | Đầu vào cho tạo yêu cầu thanh toán từ số tiền đơn | `not_implemented` |
| [backend/src/services/payments/vnpay-return.service.js](../../../backend/src/services/payments/vnpay-return.service.js) | Vũ Huy | hiển thị kết quả trở về, không tự ghi đã thu | `not_implemented` |
| [backend/src/controllers/payments/vnpay-return.controller.js](../../../backend/src/controllers/payments/vnpay-return.controller.js) | Vũ Huy | HTTP cho hiển thị kết quả trở về, không tự ghi đã thu | `not_implemented` |
| [backend/src/validators/payments/vnpay-return.validator.js](../../../backend/src/validators/payments/vnpay-return.validator.js) | Vũ Huy | Đầu vào cho hiển thị kết quả trở về, không tự ghi đã thu | `not_implemented` |
| [backend/src/services/payments/vnpay-ipn.service.js](../../../backend/src/services/payments/vnpay-ipn.service.js) | Vũ Huy | xử lý thông báo xác minh phía server | `not_implemented` |
| [backend/src/controllers/payments/vnpay-ipn.controller.js](../../../backend/src/controllers/payments/vnpay-ipn.controller.js) | Vũ Huy | HTTP cho xử lý thông báo xác minh phía server | `not_implemented` |
| [backend/src/validators/payments/vnpay-ipn.validator.js](../../../backend/src/validators/payments/vnpay-ipn.validator.js) | Vũ Huy | Đầu vào cho xử lý thông báo xác minh phía server | `not_implemented` |
| [backend/src/services/payments/cod.service.js](../../../backend/src/services/payments/cod.service.js) | Vũ Huy | đăng ký COD và ghi nhận khoản thu theo quyền | `not_implemented` |
| [backend/src/controllers/payments/cod.controller.js](../../../backend/src/controllers/payments/cod.controller.js) | Vũ Huy | HTTP cho đăng ký COD và ghi nhận khoản thu theo quyền | `not_implemented` |
| [backend/src/validators/payments/cod.validator.js](../../../backend/src/validators/payments/cod.validator.js) | Vũ Huy | Đầu vào cho đăng ký COD và ghi nhận khoản thu theo quyền | `not_implemented` |
| [backend/src/services/payments/signature.service.js](../../../backend/src/services/payments/signature.service.js) | Vũ Huy | xác minh chữ ký theo cấu hình VNPay | `not_implemented` |
| [backend/src/controllers/payments/signature.controller.js](../../../backend/src/controllers/payments/signature.controller.js) | Vũ Huy | HTTP cho xác minh chữ ký theo cấu hình VNPay | `not_implemented` |
| [backend/src/validators/payments/signature.validator.js](../../../backend/src/validators/payments/signature.validator.js) | Vũ Huy | Đầu vào cho xác minh chữ ký theo cấu hình VNPay | `not_implemented` |
| [backend/src/services/payments/idempotency.service.js](../../../backend/src/services/payments/idempotency.service.js) | Vũ Huy | đối chiếu tiền/mã đơn và chống ghi nhận lặp | `not_implemented` |
| [backend/src/controllers/payments/idempotency.controller.js](../../../backend/src/controllers/payments/idempotency.controller.js) | Vũ Huy | HTTP cho đối chiếu tiền/mã đơn và chống ghi nhận lặp | `not_implemented` |
| [backend/src/validators/payments/idempotency.validator.js](../../../backend/src/validators/payments/idempotency.validator.js) | Vũ Huy | Đầu vào cho đối chiếu tiền/mã đơn và chống ghi nhận lặp | `not_implemented` |
| [backend/src/controllers/payments.controller.js](../../../backend/src/controllers/payments.controller.js) | Vũ Huy | Điểm nối các phần controllers | `adapter` |
| [backend/src/services/payments.service.js](../../../backend/src/services/payments.service.js) | Vũ Huy | Điểm nối các phần services | `adapter` |
| [backend/src/validators/payments.validator.js](../../../backend/src/validators/payments.validator.js) | Vũ Huy | Điểm nối các phần validators | `adapter` |
| [backend/src/models/payments/attempt.model.js](../../../backend/src/models/payments/attempt.model.js) | Vũ Huy | Truy vấn attempt | `not_implemented` |
| [backend/src/models/payments/event.model.js](../../../backend/src/models/payments/event.model.js) | Vũ Huy | Truy vấn event | `not_implemented` |
| [backend/src/models/payments/cod-collection.model.js](../../../backend/src/models/payments/cod-collection.model.js) | Vũ Huy | Truy vấn cod-collection | `not_implemented` |
| [backend/src/models/payments.model.js](../../../backend/src/models/payments.model.js) | Vũ Huy | Điểm nối truy vấn | `adapter` |
| [backend/src/routes/payments.routes.js](../../../backend/src/routes/payments.routes.js) | Vũ Huy | Định tuyến theo thao tác và chốt quyền | `adapter` |

## Cách làm đúng phạm vi

1. Nhận đặc tả/dữ liệu từ giai đoạn trước; mở đúng tệp tại bảng trên.
2. Chỉ đặt xử lý thuộc trách nhiệm tệp; điểm nối chỉ import/export, không dồn nghiệp vụ trở lại.
3. Nếu đổi đầu vào/đầu ra, cập nhật người gọi, đặc tả và test cùng PR.
4. Ghi lỗi theo đường dẫn, hàm, dữ liệu và bước tái hiện; khi sửa kiểm tra phần này và điểm nối liên quan.
5. Đối chiếu báo cáo: nêu file/lớp, luồng dữ liệu, xử lý và kết quả thật; không chỉ chèn link repository.

## Tiến độ GĐ2 (08/12, nhánh `feature/payment-shipping`)

Các tệp `not_implemented` ở bảng trên đã có mã cho VNPay (tạo yêu cầu, Return, IPN, chữ ký, chống lặp) và COD, chạy test đơn vị bằng model giả lập: `backend/tests/payments-vnpay.test.js` (P1–P10), `backend/tests/payments-cod.test.js`. Chưa đổi nhãn trạng thái vì **chưa** chạy trên SQL Server, **chưa** giao dịch VNPay Sandbox thật và chưa kiểm thử tích hợp. Hợp đồng và lỗi: [docs/api/README.md](../../api/README.md#thanh-toán-cod-và-vận-chuyển-vũ-huy).

Tệp mới trong phạm vi Vũ Huy:

| Tệp | Trách nhiệm |
| --- | --- |
| [backend/src/models/payments/db-session.model.js](../../../backend/src/models/payments/db-session.model.js) | Tạo request trên pool/transaction của lớp kết nối chung; chạy trong transaction được truyền vào hoặc tự mở |
| [backend/src/models/payments/order-payment.model.js](../../../backend/src/models/payments/order-payment.model.js) | Đọc đơn; chỉ cập nhật `payment_status`, `payment_status_updated_at` |
| [backend/src/services/payments/vnpay-config.service.js](../../../backend/src/services/payments/vnpay-config.service.js) | Đọc biến môi trường VNPay, chỉ chấp nhận đúng hai máy chủ Sandbox `sandbox.vnpayment.vn`, `sandbox.vnpaytest.vn` qua HTTPS (so khớp chính xác hostname), hằng 15 phút/24 giờ |
| [backend/src/services/payments/admin-payment.service.js](../../../backend/src/services/payments/admin-payment.service.js) | Màn Admin Thanh toán chỉ đọc: `GET /api/payments/admin`, `GET /api/payments/admin/:orderId`; không có thao tác đặt đã thanh toán |
| [backend/src/models/payments/admin-payment.model.js](../../../backend/src/models/payments/admin-payment.model.js) | Truy vấn chỉ đọc đơn VNPay, lần thử, nhật ký (không đọc `raw_params`) |
