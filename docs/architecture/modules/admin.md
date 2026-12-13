# admin — Tìm đúng file để làm và sửa lỗi

**Trạng thái:** `implemented_refactored` là mã bản nền đã được tách; `adapter` là điểm nối; `not_implemented` là phần phải lập trình theo phân công, chưa phải chức năng hoàn thành. Các adapter frontend chưa gắn vào HTML cũng chưa hoạt động.

**Báo cáo liên quan:** 3.10; 4.3.9. Mã/tệp là phần GitHub; phần giải thích và bằng chứng viết đúng người trong [bảng báo cáo](../../bao-cao/phan-cong-muc-luc.csv). Người làm màn hình con có thể chỉ cung cấp đầu vào cho người viết chính.

**Đầu vào cần phối hợp:** orders, designs, products, auth, payments, shipping, vouchers. Đây là phụ thuộc nghiệp vụ cần bàn giao theo mốc, không phải xác nhận các module đã gọi nhau hoàn chỉnh.

| Tệp | Người phụ trách | Trách nhiệm | Trạng thái |
| --- | --- | --- | --- |
| [backend/src/services/admin/dashboard.service.js](../../../backend/src/services/admin/dashboard.service.js) | Cường | 8 KPI, trạng thái đơn, action hiện tại, tách Sandbox và tiền thu | `implemented_local_sql_verified_unit_tested` |
| [backend/src/controllers/admin/dashboard.controller.js](../../../backend/src/controllers/admin/dashboard.controller.js) | Cường | HTTP cho chỉ số theo trạng thái/thời gian, tách Sandbox và tiền thu | Đã kiểm tra trên Cốc Cốc với SQL local: Customer 403, Admin 200 |
| [backend/src/validators/admin/dashboard.validator.js](../../../backend/src/validators/admin/dashboard.validator.js) | Cường | Đầu vào cho chỉ số theo trạng thái/thời gian, tách Sandbox và tiền thu | `implemented` |
| [backend/src/services/admin/order-list.service.js](../../../backend/src/services/admin/order-list.service.js) | Cường | danh sách đơn quản trị | `not_implemented` |
| [backend/src/controllers/admin/order-list.controller.js](../../../backend/src/controllers/admin/order-list.controller.js) | Cường | HTTP cho danh sách đơn quản trị | `not_implemented` |
| [backend/src/validators/admin/order-list.validator.js](../../../backend/src/validators/admin/order-list.validator.js) | Cường | Đầu vào cho danh sách đơn quản trị | `not_implemented` |
| [backend/src/services/admin/design-approval.service.js](../../../backend/src/services/admin/design-approval.service.js) | Cường | duyệt hoặc yêu cầu sửa đúng phiên bản; phối hợp service đơn | `not_implemented` |
| [backend/src/controllers/admin/design-approval.controller.js](../../../backend/src/controllers/admin/design-approval.controller.js) | Cường | HTTP cho duyệt hoặc yêu cầu sửa đúng phiên bản; phối hợp service đơn | `not_implemented` |
| [backend/src/validators/admin/design-approval.validator.js](../../../backend/src/validators/admin/design-approval.validator.js) | Cường | Đầu vào cho duyệt hoặc yêu cầu sửa đúng phiên bản; phối hợp service đơn | `not_implemented` |
| [backend/src/services/admin/print-access.service.js](../../../backend/src/services/admin/print-access.service.js) | Cường | chỉ cho tải file đúng bản duyệt | `not_implemented` |
| [backend/src/controllers/admin/print-access.controller.js](../../../backend/src/controllers/admin/print-access.controller.js) | Cường | HTTP cho chỉ cho tải file đúng bản duyệt | `not_implemented` |
| [backend/src/validators/admin/print-access.validator.js](../../../backend/src/validators/admin/print-access.validator.js) | Cường | Đầu vào cho chỉ cho tải file đúng bản duyệt | `not_implemented` |
| [backend/src/controllers/admin.controller.js](../../../backend/src/controllers/admin.controller.js) | Cường | Điểm nối các phần controllers | `adapter` |
| [backend/src/services/admin.service.js](../../../backend/src/services/admin.service.js) | Cường | Điểm nối các phần services | `adapter` |
| [backend/src/validators/admin.validator.js](../../../backend/src/validators/admin.validator.js) | Cường | Điểm nối các phần validators | `adapter` |
| [backend/src/models/admin/metrics.model.js](../../../backend/src/models/admin/metrics.model.js) | Cường | 7 resultsets dashboard từ SQL đã có | Đã đối chiếu truy vấn fixture qua sqlcmd và Node mssql trên SQL local |
| [backend/src/models/admin.model.js](../../../backend/src/models/admin.model.js) | Cường | Điểm nối truy vấn | `adapter` |
| [backend/src/routes/admin.routes.js](../../../backend/src/routes/admin.routes.js) | Cường | Định tuyến theo thao tác và chốt quyền | `adapter` |
| [js/admin/shell.js](../../../js/admin/shell.js) | Cường | khung điều hướng và vị trí các màn hình | `not_implemented` |
| [js/admin/dashboard.js](../../../js/admin/dashboard.js) | Cường | Dashboard 8 KPI, biểu đồ chọn chuỗi, trạng thái đơn, top seller và action queue | Đã có test giao diện; xem kết quả trình duyệt tại [bàn giao Dashboard](../../ban-giao/gd3-admin-dashboard.md) |
| [js/admin/products.js](../../../js/admin/products.js) | Kim Anh | Kim Anh cung cấp màn hình quản lý sản phẩm | `not_implemented` |
| [js/admin/users.js](../../../js/admin/users.js) | Quang | Quang cung cấp màn hình quản lý người dùng | `not_implemented` |
| [js/admin/assets.js](../../../js/admin/assets.js) | Cường | mẫu, sticker, nền, font và nguồn tài nguyên | `not_implemented` |
| [js/admin/orders.js](../../../js/admin/orders.js) | Quyên | danh sách/chi tiết đơn dùng service đơn chung | `not_implemented` |
| [js/admin/approval.js](../../../js/admin/approval.js) | Cường | duyệt hoặc yêu cầu sửa có lý do, đúng phiên bản | `not_implemented` |
| [js/admin/print.js](../../../js/admin/print.js) | Cường | file in đúng bản được duyệt | `not_implemented` |
| [js/admin/vouchers.js](../../../js/admin/vouchers.js) | Cường | điều kiện và lượt dùng voucher | `not_implemented` |
| [js/admin/reviews.js](../../../js/admin/reviews.js) | Kim Anh | quản lý đánh giá theo quy tắc | `not_implemented` |
| [js/admin/payments.js](../../../js/admin/payments.js) | Vũ Huy | màn Admin Thanh toán chỉ đọc (danh sách, lọc, chi tiết, lịch sử lần thử); Cường gắn vào khung | `implemented_frontend_unverified_sql` |
| [js/admin/shipping.js](../../../js/admin/shipping.js) | Vũ Huy | màn Admin Vận chuyển (lọc, cập nhật trạng thái, mã vận đơn); Cường gắn vào khung | `implemented_frontend_unverified_sql` |
| [js/admin/index.js](../../../js/admin/index.js) | Cường | Điểm nối các phần admin | `adapter_not_mounted` |
| [js/pages/admin.js](../../../js/pages/admin.js) | Cường | Điểm vào trang admin | `adapter_not_mounted` |

## Cách làm đúng phạm vi

1. Nhận đặc tả/dữ liệu từ giai đoạn trước; mở đúng tệp tại bảng trên.
2. Chỉ đặt xử lý thuộc trách nhiệm tệp; điểm nối chỉ import/export, không dồn nghiệp vụ trở lại.
3. Nếu đổi đầu vào/đầu ra, cập nhật người gọi, đặc tả và test cùng PR.
4. Ghi lỗi theo đường dẫn, hàm, dữ liệu và bước tái hiện; khi sửa kiểm tra phần này và điểm nối liên quan.
5. Đối chiếu báo cáo: nêu file/lớp, luồng dữ liệu, xử lý và kết quả thật; không chỉ chèn link repository.

Quyên code màn hình đơn, Kim Anh code màn hình đánh giá; Cường tích hợp vào shell và giữ duyệt/file in. Backend Admin order-list và các adapter quản trị vẫn do Cường cung cấp, gọi nghiệp vụ đơn của Quyên; không chuyển trách nhiệm toàn bộ backend chỉ vì đổi người làm giao diện. HTML/CSS chung dự kiến admin.html/css/admin.css do Cường sửa chính, các chủ màn hình không ghi đè cùng file.
