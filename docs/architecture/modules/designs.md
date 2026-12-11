# designs — Tìm đúng file để làm và sửa lỗi

**Trạng thái:** `implemented_refactored` là mã bản nền đã được tách; `adapter` là điểm nối; `not_implemented` là phần phải lập trình theo phân công, chưa phải chức năng hoàn thành. Các adapter frontend chưa gắn vào HTML cũng chưa hoạt động.

**Báo cáo liên quan:** 3.7.2; 4.3.4. Mã/tệp là phần GitHub; phần giải thích và bằng chứng viết đúng người trong [bảng báo cáo](../../bao-cao/phan-cong-muc-luc.csv). Người làm màn hình con có thể chỉ cung cấp đầu vào cho người viết chính.

**Đầu vào cần phối hợp:** products, uploads, assets. Đây là phụ thuộc nghiệp vụ cần bàn giao theo mốc, không phải xác nhận các module đã gọi nhau hoàn chỉnh.

**Bổ sung persistence/export:** POST/GET/PUT lưu draft bằng transaction và kiểm tra ownership theo `req.user.id`; preview/print chỉ được gắn qua POST export sau khi Files xác minh file `ready`, đúng owner/purpose và metadata. Export kiểm tra ảnh nguồn, khổ PNG in, tham chiếu đơn/version history; file được gắn bất biến. Asset route stream PNG riêng tư cho chủ thiết kế/version, không trả `storage_key`. Không chạy migration trên SQL Server, không xác minh R2 thật trong lượt này.

| Tệp | Người phụ trách | Trách nhiệm | Trạng thái |
| --- | --- | --- | --- |
| [backend/src/services/designs/persistence.service.js](../../../backend/src/services/designs/persistence.service.js) | Vanh | lưu/mở draft, kiểm tra quyền sở hữu và stream asset private | `implemented_unit_tested_sql_r2_unverified` |
| [backend/src/controllers/designs/persistence.controller.js](../../../backend/src/controllers/designs/persistence.controller.js) | Vanh | HTTP cho persistence và stream PNG không lộ storage key | `implemented_unit_tested_sql_r2_unverified` |
| [backend/src/validators/designs/persistence.validator.js](../../../backend/src/validators/designs/persistence.validator.js) | Vanh | Draft không nhận file output đã gắn | `implemented_unit_tested` |
| [backend/src/services/designs/versions.service.js](../../../backend/src/services/designs/versions.service.js) | Vanh | phiên bản thiết kế và bản sửa | `not_implemented` |
| [backend/src/controllers/designs/versions.controller.js](../../../backend/src/controllers/designs/versions.controller.js) | Vanh | HTTP cho phiên bản thiết kế và bản sửa | `not_implemented` |
| [backend/src/validators/designs/versions.validator.js](../../../backend/src/validators/designs/versions.validator.js) | Vanh | Đầu vào cho phiên bản thiết kế và bản sửa | `not_implemented` |
| [backend/src/services/designs/export.service.js](../../../backend/src/services/designs/export.service.js) | Vanh | xác minh file output rồi gắn bất biến vào version; không duyệt sản xuất | `implemented_unit_tested_sql_unverified` |
| [backend/src/controllers/designs/export.controller.js](../../../backend/src/controllers/designs/export.controller.js) | Vanh | HTTP cho hoàn tất Cart-ready | `implemented_unit_tested_sql_unverified` |
| [backend/src/validators/designs/export.validator.js](../../../backend/src/validators/designs/export.validator.js) | Vanh | kiểm tra version ID và cặp file ID | `implemented_unit_tested` |
| [backend/src/services/designs/preview.service.js](../../../backend/src/services/designs/preview.service.js) | Vanh | tạo ảnh xem trước riêng với file in | `not_implemented` |
| [backend/src/controllers/designs/preview.controller.js](../../../backend/src/controllers/designs/preview.controller.js) | Vanh | HTTP cho tạo ảnh xem trước riêng với file in | `not_implemented` |
| [backend/src/validators/designs/preview.validator.js](../../../backend/src/validators/designs/preview.validator.js) | Vanh | Đầu vào cho tạo ảnh xem trước riêng với file in | `not_implemented` |
| [backend/src/controllers/designs.controller.js](../../../backend/src/controllers/designs.controller.js) | Vanh | Điểm nối các phần controllers | `adapter` |
| [backend/src/services/designs.service.js](../../../backend/src/services/designs.service.js) | Vanh | Điểm nối các phần services | `adapter` |
| [backend/src/validators/designs.validator.js](../../../backend/src/validators/designs.validator.js) | Vanh | Điểm nối các phần validators | `adapter` |
| [backend/src/models/designs/design.model.js](../../../backend/src/models/designs/design.model.js) | Vanh | Truy vấn design/Cart-ready metadata | `implemented_unit_tested_sql_unverified` |
| [backend/src/models/designs/version.model.js](../../../backend/src/models/designs/version.model.js) | Vanh | version pair, tham chiếu order và gắn file đầu tiên | `implemented_unit_tested_sql_unverified` |
| [backend/src/models/designs/print-file.model.js](../../../backend/src/models/designs/print-file.model.js) | Vanh | Truy vấn print-file | `not_implemented` |
| [backend/src/models/designs.model.js](../../../backend/src/models/designs.model.js) | Vanh | Điểm nối truy vấn | `adapter` |
| [backend/src/routes/designs.routes.js](../../../backend/src/routes/designs.routes.js) | Vanh | Định tuyến lưu, mở, export và asset; mọi route cần xác thực | `implemented_unit_tested_sql_unverified` |

## Studio frontend

| Tệp | Trách nhiệm | Trạng thái |
| --- | --- | --- |
| [studio.html](../../../studio.html), [css/studio.css](../../../css/studio.css) | Màn hình Studio hỗ trợ SP1, SP2, SP3 và SP5; giữ header/footer chung | `implemented_local_tests_only` |
| [js/studio/page.js](../../../js/studio/page.js) | Chọn đúng sản phẩm, đổi sản phẩm/mở thiết kế có xác nhận khi chưa lưu; tách lưu draft/Cart-ready và khôi phục theo đúng canvas | `implemented_contract_tested_environment_pending` |
| [js/studio/canvas.js](../../../js/studio/canvas.js) | Konva Stage/Layer/Transformer, ảnh, chữ, biểu tượng, nền, lớp và cấu hình JSON | `implemented_unit_tested` |
| [js/studio/images.js](../../../js/studio/images.js) | Upload ảnh nguồn và PNG preview/print theo Files hai pha | `implemented_contract_tested_r2_pending` |
| [js/studio/persistence.js](../../../js/studio/persistence.js) | Mở/lưu draft, upload hai file và gắn vào version cụ thể | `implemented_contract_tested_environment_pending` |
| [js/studio/sticker-catalog.js](../../../js/studio/sticker-catalog.js) | 24 SVG sticker nội bộ và marker lưu/mở lại | `implemented_unit_tested` |
| [js/studio/export.js](../../../js/studio/export.js) | Chụp preview/print đồng bộ, PNG theo khổ sản phẩm, 300 ppi và giới hạn 20 MiB | `implemented_unit_tested` |
| [js/vendor/konva.min.js](../../../js/vendor/konva.min.js), [js/vendor/KONVA-LICENSE.txt](../../../js/vendor/KONVA-LICENSE.txt) | Runtime Konva và giấy phép MIT cho trang/build tĩnh | `vendored_dependency` |

**Giới hạn tích hợp hiện tại:** Frontend Studio chỉ hỗ trợ SP1 Photostrip 1×3 (`TPL-PS-01`, 5×15 cm, 3 khung), SP2 Photostrip 1×4 (`TPL-PS-02`, 5×15 cm, 4 khung), SP3 Postcard 2×2 (`TPL-PC-01`, 10×15 cm, 4 khung) và SP5 Thiệp kỷ niệm (`TPL-CD-01`, A5, 1 khung). `product_id` nhận từ `product_id`/`productId` query hoặc dữ liệu thiết kế đã lưu; sản phẩm ngoài danh sách bị chặn lưu/xuất. Khi chuyển sản phẩm hoặc mở thiết kế khác mà canvas chưa lưu, Studio yêu cầu xác nhận. Không dựng lại Photobooth hoặc checkout. Khi chưa xác thực/server sẵn sàng, mẫu, nền, chữ, sticker và ảnh xem trước cục bộ vẫn thao tác được; ảnh cục bộ chưa upload không được gửi vào persistence. Danh sách thiết kế trả trạng thái `cart_ready` từ Files metadata của phiên bản mới nhất. Vì `/api/assets` chưa cấp ID asset và `sticker_layers` yêu cầu `asset_id` thật, 24 SVG sticker được lưu bằng marker `[[sticker:<id>]]` trong `text_layers.content`, rồi dựng lại thành SVG khi mở; không tạo ID giả. Bản hoàn chỉnh cần hai PNG được upload/complete qua Files rồi gắn vào đúng version; lỗi để lại draft và báo UI. `cart_ready` không tự thêm giỏ, không duyệt Admin/sản xuất. Upload/asset dùng R2 private; chưa xác nhận SQL/R2 thật hoặc kiểm thử trình duyệt thực trong lượt này.

## Cách làm đúng phạm vi

1. Nhận đặc tả/dữ liệu từ giai đoạn trước; mở đúng tệp tại bảng trên.
2. Chỉ đặt xử lý thuộc trách nhiệm tệp; điểm nối chỉ import/export, không dồn nghiệp vụ trở lại.
3. Nếu đổi đầu vào/đầu ra, cập nhật người gọi, đặc tả và test cùng PR.
4. Ghi lỗi theo đường dẫn, hàm, dữ liệu và bước tái hiện; khi sửa kiểm tra phần này và điểm nối liên quan.
5. Đối chiếu báo cáo: nêu file/lớp, luồng dữ liệu, xử lý và kết quả thật; không chỉ chèn link repository.
