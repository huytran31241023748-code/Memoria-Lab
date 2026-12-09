# designs — Tìm đúng file để làm và sửa lỗi

**Trạng thái:** `implemented_refactored` là mã bản nền đã được tách; `adapter` là điểm nối; `not_implemented` là phần phải lập trình theo phân công, chưa phải chức năng hoàn thành. Các adapter frontend chưa gắn vào HTML cũng chưa hoạt động.

**Báo cáo liên quan:** 3.7.2; 4.3.4. Mã/tệp là phần GitHub; phần giải thích và bằng chứng viết đúng người trong [bảng báo cáo](../../bao-cao/phan-cong-muc-luc.csv). Người làm màn hình con có thể chỉ cung cấp đầu vào cho người viết chính.

**Đầu vào cần phối hợp:** products, uploads, assets. Đây là phụ thuộc nghiệp vụ cần bàn giao theo mốc, không phải xác nhận các module đã gọi nhau hoàn chỉnh.

**Bổ sung persistence:** POST/GET/PUT đã có validation, truy vấn SQL parameterized, transaction phiên bản và kiểm tra ownership theo `req.user.id`. Baseline SQL đã có Products, Templates và Files; lượt này chưa chạy migration trên SQL Server. Studio chỉ lưu file ID đã sẵn sàng và xác minh owner/purpose qua Files; upload/truy xuất file thuộc module Uploads của Yến. Không còn local asset storage riêng trong module Studio.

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
| [backend/src/routes/designs.routes.js](../../../backend/src/routes/designs.routes.js) | Vanh | Định tuyến lưu, mở và liệt kê thiết kế; mọi route cần xác thực | `implemented_unit_tested_sql_unverified` |

## Studio frontend

| Tệp | Trách nhiệm | Trạng thái |
| --- | --- | --- |
| [studio.html](../../../studio.html), [css/studio.css](../../../css/studio.css) | Màn hình Studio đơn với mẫu Photostrip 1×3; giữ header/footer chung | `implemented_local_tests_only` |
| [js/studio/page.js](../../../js/studio/page.js) | Dựng mẫu trước khi gọi API; thao tác Studio, trạng thái, ảnh cục bộ và điều phối API | `implemented_api_integration_pending_environment` |
| [js/studio/canvas.js](../../../js/studio/canvas.js) | Konva Stage/Layer/Transformer, ảnh, chữ, biểu tượng, nền, lớp và cấu hình JSON | `implemented_unit_tested` |
| [js/studio/images.js](../../../js/studio/images.js) | Upload ảnh nguồn theo `POST /api/uploads`, PUT presigned URL, complete | `implemented_contract_tested` |
| [js/studio/persistence.js](../../../js/studio/persistence.js) | Mở/lưu phiên bản qua GET/POST/PUT `/api/designs` | `implemented_contract_tested` |
| [js/studio/sticker-catalog.js](../../../js/studio/sticker-catalog.js) | 24 SVG sticker nội bộ và marker lưu/mở lại | `implemented_unit_tested` |
| [js/studio/export.js](../../../js/studio/export.js) | PNG cục bộ, kiểm tra kích thước, 300 ppi và giới hạn 20 MiB | `implemented_unit_tested` |
| [js/vendor/konva.min.js](../../../js/vendor/konva.min.js), [js/vendor/KONVA-LICENSE.txt](../../../js/vendor/KONVA-LICENSE.txt) | Runtime Konva và giấy phép MIT cho trang/build tĩnh | `vendored_dependency` |

**Giới hạn tích hợp hiện tại:** Màn hình chỉ cung cấp mẫu SP1 Photostrip 1×3; không dựng lại bước chọn nhiều mẫu, Photobooth hoặc checkout. Khi chưa xác thực/server sẵn sàng, mẫu, nền, chữ, sticker và ảnh xem trước cục bộ vẫn thao tác được; ảnh cục bộ chưa upload không được gửi vào persistence để tránh mất ảnh khi mở lại. Danh sách thiết kế trả mọi thiết kế có phiên bản hợp lệ của tài khoản hiện tại. Vì `/api/assets` chưa cấp ID asset và `sticker_layers` yêu cầu `asset_id` thật, 24 SVG sticker được lưu bằng marker `[[sticker:<id>]]` trong `text_layers.content`, rồi dựng lại thành SVG khi mở; không tạo ID giả. API Uploads chỉ tiếp nhận `purpose=source`; PNG xuất được tải về thiết bị, không gán `preview_file_id`/`print_file_id` và chưa gửi sản phẩm vào giỏ/sản xuất. Không xác nhận kết nối SQL/R2 hoặc kiểm thử trình duyệt thực nếu chưa có môi trường tương ứng.

## Cách làm đúng phạm vi

1. Nhận đặc tả/dữ liệu từ giai đoạn trước; mở đúng tệp tại bảng trên.
2. Chỉ đặt xử lý thuộc trách nhiệm tệp; điểm nối chỉ import/export, không dồn nghiệp vụ trở lại.
3. Nếu đổi đầu vào/đầu ra, cập nhật người gọi, đặc tả và test cùng PR.
4. Ghi lỗi theo đường dẫn, hàm, dữ liệu và bước tái hiện; khi sửa kiểm tra phần này và điểm nối liên quan.
5. Đối chiếu báo cáo: nêu file/lớp, luồng dữ liệu, xử lý và kết quả thật; không chỉ chèn link repository.
