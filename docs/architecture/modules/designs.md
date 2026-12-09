# designs — Tìm đúng file để làm và sửa lỗi

**Trạng thái:** `implemented_refactored` là mã bản nền đã được tách; `adapter` là điểm nối; `not_implemented` là phần phải lập trình theo phân công, chưa phải chức năng hoàn thành. Các adapter frontend chưa gắn vào HTML cũng chưa hoạt động.

**Báo cáo liên quan:** 3.7.2; 4.3.4. Mã/tệp là phần GitHub; phần giải thích và bằng chứng viết đúng người trong [bảng báo cáo](../../bao-cao/phan-cong-muc-luc.csv). Người làm màn hình con có thể chỉ cung cấp đầu vào cho người viết chính.

**Đầu vào cần phối hợp:** products, uploads, assets. Đây là phụ thuộc nghiệp vụ cần bàn giao theo mốc, không phải xác nhận các module đã gọi nhau hoàn chỉnh.

**Bổ sung persistence:** POST/GET/PUT đã có validation, truy vấn SQL parameterized, transaction phiên bản và kiểm tra ownership theo `req.user.id`. SQL Server/Product integration chưa chạy vì chưa có schema Products được bàn giao. Asset local được bảo vệ qua endpoint xác thực; Vercel cần storage bền vững của Yến trước khi lưu file khách.

| Tệp | Người phụ trách | Trách nhiệm | Trạng thái |
| --- | --- | --- | --- |
| [backend/src/services/designs/persistence.service.js](../../../backend/src/services/designs/persistence.service.js) | Vanh | lưu/mở dữ liệu chỉnh sửa và quyền sở hữu | `implemented_unverified_sql` |
| [backend/src/controllers/designs/persistence.controller.js](../../../backend/src/controllers/designs/persistence.controller.js) | Vanh | HTTP cho lưu/mở dữ liệu chỉnh sửa và quyền sở hữu | `implemented_unverified_sql` |
| [backend/src/validators/designs/persistence.validator.js](../../../backend/src/validators/designs/persistence.validator.js) | Vanh | Đầu vào cho lưu/mở dữ liệu chỉnh sửa và quyền sở hữu | `implemented_unit_tested` |
| [backend/src/services/designs/versions.service.js](../../../backend/src/services/designs/versions.service.js) | Vanh | phiên bản thiết kế và bản sửa | `not_implemented` |
| [backend/src/controllers/designs/versions.controller.js](../../../backend/src/controllers/designs/versions.controller.js) | Vanh | HTTP cho phiên bản thiết kế và bản sửa | `not_implemented` |
| [backend/src/validators/designs/versions.validator.js](../../../backend/src/validators/designs/versions.validator.js) | Vanh | Đầu vào cho phiên bản thiết kế và bản sửa | `not_implemented` |
| [backend/src/services/designs/export.service.js](../../../backend/src/services/designs/export.service.js) | Vanh | xuất PNG đúng phiên bản được duyệt | `not_implemented` |
| [backend/src/controllers/designs/export.controller.js](../../../backend/src/controllers/designs/export.controller.js) | Vanh | HTTP cho xuất PNG đúng phiên bản được duyệt | `not_implemented` |
| [backend/src/validators/designs/export.validator.js](../../../backend/src/validators/designs/export.validator.js) | Vanh | Đầu vào cho xuất PNG đúng phiên bản được duyệt | `not_implemented` |
| [backend/src/services/designs/preview.service.js](../../../backend/src/services/designs/preview.service.js) | Vanh | tạo ảnh xem trước riêng với file in | `not_implemented` |
| [backend/src/controllers/designs/preview.controller.js](../../../backend/src/controllers/designs/preview.controller.js) | Vanh | HTTP cho tạo ảnh xem trước riêng với file in | `not_implemented` |
| [backend/src/validators/designs/preview.validator.js](../../../backend/src/validators/designs/preview.validator.js) | Vanh | Đầu vào cho tạo ảnh xem trước riêng với file in | `not_implemented` |
| [backend/src/controllers/designs.controller.js](../../../backend/src/controllers/designs.controller.js) | Vanh | Điểm nối các phần controllers | `adapter` |
| [backend/src/services/designs.service.js](../../../backend/src/services/designs.service.js) | Vanh | Điểm nối các phần services | `adapter` |
| [backend/src/validators/designs.validator.js](../../../backend/src/validators/designs.validator.js) | Vanh | Điểm nối các phần validators | `adapter` |
| [backend/src/models/designs/design.model.js](../../../backend/src/models/designs/design.model.js) | Vanh | Truy vấn design | `implemented_unverified_sql` |
| [backend/src/models/designs/version.model.js](../../../backend/src/models/designs/version.model.js) | Vanh | Truy vấn version | `implemented_unverified_sql` |
| [backend/src/models/designs/print-file.model.js](../../../backend/src/models/designs/print-file.model.js) | Vanh | Truy vấn print-file | `not_implemented` |
| [backend/src/models/designs.model.js](../../../backend/src/models/designs.model.js) | Vanh | Điểm nối truy vấn | `adapter` |
| [backend/src/services/designs/assets-storage.service.js](../../../backend/src/services/designs/assets-storage.service.js) | Vanh | storage local riêng tư; adapter bền vững Vercel chờ Yến | `local_only` |
| [backend/src/routes/designs.routes.js](../../../backend/src/routes/designs.routes.js) | Vanh | Định tuyến theo thao tác và chốt quyền | `implemented_unverified_sql` |

## Cách làm đúng phạm vi

1. Nhận đặc tả/dữ liệu từ giai đoạn trước; mở đúng tệp tại bảng trên.
2. Chỉ đặt xử lý thuộc trách nhiệm tệp; điểm nối chỉ import/export, không dồn nghiệp vụ trở lại.
3. Nếu đổi đầu vào/đầu ra, cập nhật người gọi, đặc tả và test cùng PR.
4. Ghi lỗi theo đường dẫn, hàm, dữ liệu và bước tái hiện; khi sửa kiểm tra phần này và điểm nối liên quan.
5. Đối chiếu báo cáo: nêu file/lớp, luồng dữ liệu, xử lý và kết quả thật; không chỉ chèn link repository.
