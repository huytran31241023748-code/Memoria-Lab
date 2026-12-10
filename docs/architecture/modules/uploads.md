# uploads — Tìm đúng file để làm và sửa lỗi

**Trạng thái:** `implemented_refactored` là mã bản nền đã được tách; `adapter` là điểm nối; `not_implemented` là phần chưa lập trình; `implemented_pending_integration` là code đã có nhưng chưa chạy tích hợp/production. Endpoint vẫn phụ thuộc auth server và R2 credentials; migration chạy sau baseline 46 bảng hoặc DB thử có `users.user_id`; kiểm thử SQL thực tế của bản cập nhật vẫn cần thực hiện.

**Báo cáo liên quan:** 3.2–3.3; 4.1.4. Mã/tệp là phần GitHub; phần giải thích và bằng chứng viết đúng người trong [bảng báo cáo](../../bao-cao/phan-cong-muc-luc.csv). Người làm màn hình con có thể chỉ cung cấp đầu vào cho người viết chính.

| Tệp | Người phụ trách | Trách nhiệm | Trạng thái |
| --- | --- | --- | --- |
| [backend/src/services/uploads/receive.service.js](../../../backend/src/services/uploads/receive.service.js) | Yến | xin URL PUT direct-to-R2, tạo metadata pending, xác minh và promote object khi complete | `implemented_unit_tested_r2_pending` |
| [backend/src/controllers/uploads/receive.controller.js](../../../backend/src/controllers/uploads/receive.controller.js) | Yến | HTTP cho xin URL và hoàn tất upload | `implemented_pending_integration` |
| [backend/src/validators/uploads/receive.validator.js](../../../backend/src/validators/uploads/receive.validator.js) | Yến | source JPEG/PNG/WebP; preview/print PNG và giới hạn dung lượng | `implemented_unit_tested_r2_pending` |
| [backend/src/services/uploads/access.service.js](../../../backend/src/services/uploads/access.service.js) | Yến | presigned GET chỉ cho đúng chủ, file ready và purpose riêng tư | `implemented_pending_integration` |
| [backend/src/controllers/uploads/access.controller.js](../../../backend/src/controllers/uploads/access.controller.js) | Yến | HTTP không cache cho URL đọc file riêng | `implemented_pending_integration` |
| [backend/src/validators/uploads/access.validator.js](../../../backend/src/validators/uploads/access.validator.js) | Yến | Kiểm tra file_id đầu vào | `implemented_pending_integration` |
| [backend/src/services/uploads/validation.service.js](../../../backend/src/services/uploads/validation.service.js) | Yến | dò MIME thực, pixel dimensions và pHYs 300 ppi cho PNG in | `implemented_unit_tested_r2_pending` |
| [backend/src/controllers/uploads/validation.controller.js](../../../backend/src/controllers/uploads/validation.controller.js) | Yến | Chưa có route công khai riêng; xác minh gọi từ complete upload | `not_implemented` |
| [backend/src/validators/uploads/validation.validator.js](../../../backend/src/validators/uploads/validation.validator.js) | Yến | Kiểm tra đầu vào xác minh binary trong service | `implemented_pending_integration` |
| [backend/src/controllers/uploads.controller.js](../../../backend/src/controllers/uploads.controller.js) | Yến | Điểm nối các phần controllers | `adapter` |
| [backend/src/services/uploads.service.js](../../../backend/src/services/uploads.service.js) | Yến | Điểm nối các phần services | `adapter` |
| [backend/src/validators/uploads.validator.js](../../../backend/src/validators/uploads.validator.js) | Yến | Điểm nối các phần validators | `adapter` |
| [backend/src/models/uploads/file.model.js](../../../backend/src/models/uploads/file.model.js) | Yến | Thêm/đọc/cập nhật metadata bằng SQL tham số hóa; lọc file xóa và khóa khi liên kết | `implemented_unit_tested_sql_unverified` |
| [backend/src/models/uploads.model.js](../../../backend/src/models/uploads.model.js) | Yến | Điểm nối truy vấn | `adapter` |
| [backend/src/routes/uploads.routes.js](../../../backend/src/routes/uploads.routes.js) | Yến | POST tạo URL, POST complete, GET URL đọc riêng; bắt buộc auth | `implemented_unit_tested_r2_pending` |

Migration schema: [006-uploads-files-schema.sql](../../../backend/database/migrations/006-uploads-files-schema.sql) (sau create-tables.sql và verify-schema.sql, không chờ seed COD 005). Nơi lưu: Cloudflare R2 private bucket. Không có seed file giả.

API nhận `source` (JPEG/PNG/WebP ≤ 10.000.000 byte) và artifact Studio `preview`/`print` (PNG ≤ 20.971.520 byte). `print` phải có pHYs hợp lệ 300 ppi. Complete copy object từ key staging sang key cuối trước khi đọc/xác minh, rồi mới đánh dấu `ready`; presigned PUT còn hạn chỉ ghi được staging, không ghi đè file đã xác minh. Files API generic vẫn không cấp GET cho `print`; route asset Studio chỉ stream file theo quyền owner/version. `cart_ready` không đồng nghĩa duyệt Admin hoặc sản xuất. `share_copy` và `music` vẫn chưa được upload qua API khách; QR phải kiểm tra Q06–Q07.

## Cách làm đúng phạm vi

1. Nhận đặc tả/dữ liệu từ giai đoạn trước; mở đúng tệp tại bảng trên.
2. Chỉ đặt xử lý thuộc trách nhiệm tệp; điểm nối chỉ import/export, không dồn nghiệp vụ trở lại.
3. Nếu đổi đầu vào/đầu ra, cập nhật người gọi, đặc tả và test cùng PR.
4. Ghi lỗi theo đường dẫn, hàm, dữ liệu và bước tái hiện; khi sửa kiểm tra phần này và điểm nối liên quan.
5. Đối chiếu báo cáo: nêu file/lớp, luồng dữ liệu, xử lý và kết quả thật; không chỉ chèn link repository.
