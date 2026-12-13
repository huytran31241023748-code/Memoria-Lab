# assets — Tìm đúng file để làm và sửa lỗi

**GĐ3 đang triển khai trên nhánh Assets:** các service/controller/validator/model quản lý tài nguyên đã có mã và điểm nối Admin tại `admin.html`; hợp đồng ở [Admin Studio Assets](../../api/admin-assets-handoff.md). Bảng trạng thái bên dưới là snapshot phân công giai đoạn trước, chưa phải kết quả kiểm thử SQL thật của GĐ3.

**Trạng thái:** `implemented_refactored` là mã bản nền đã được tách; `adapter` là điểm nối; `not_implemented` là phần phải lập trình theo phân công, chưa phải chức năng hoàn thành. Các adapter frontend chưa gắn vào HTML cũng chưa hoạt động.

**Báo cáo liên quan:** 3.10; 4.3.9. Mã/tệp là phần GitHub; phần giải thích và bằng chứng viết đúng người trong [bảng báo cáo](../../bao-cao/phan-cong-muc-luc.csv). Người làm màn hình con có thể chỉ cung cấp đầu vào cho người viết chính.

| Tệp | Người phụ trách | Trách nhiệm | Trạng thái |
| --- | --- | --- | --- |
| [backend/src/services/assets/catalog.service.js](../../../backend/src/services/assets/catalog.service.js) | Cường | đọc tài nguyên thiết kế công khai | `not_implemented` |
| [backend/src/controllers/assets/catalog.controller.js](../../../backend/src/controllers/assets/catalog.controller.js) | Cường | HTTP cho đọc tài nguyên thiết kế công khai | `not_implemented` |
| [backend/src/validators/assets/catalog.validator.js](../../../backend/src/validators/assets/catalog.validator.js) | Cường | Đầu vào cho đọc tài nguyên thiết kế công khai | `not_implemented` |
| [backend/src/services/assets/management.service.js](../../../backend/src/services/assets/management.service.js) | Cường | quản lý nguồn/manifest/tệp tài nguyên | `not_implemented` |
| [backend/src/controllers/assets/management.controller.js](../../../backend/src/controllers/assets/management.controller.js) | Cường | HTTP cho quản lý nguồn/manifest/tệp tài nguyên | `not_implemented` |
| [backend/src/validators/assets/management.validator.js](../../../backend/src/validators/assets/management.validator.js) | Cường | Đầu vào cho quản lý nguồn/manifest/tệp tài nguyên | `not_implemented` |
| [backend/src/controllers/assets.controller.js](../../../backend/src/controllers/assets.controller.js) | Cường | Điểm nối các phần controllers | `adapter` |
| [backend/src/services/assets.service.js](../../../backend/src/services/assets.service.js) | Cường | Điểm nối các phần services | `adapter` |
| [backend/src/validators/assets.validator.js](../../../backend/src/validators/assets.validator.js) | Cường | Điểm nối các phần validators | `adapter` |
| [backend/src/models/assets/asset.model.js](../../../backend/src/models/assets/asset.model.js) | Cường | Truy vấn asset | `not_implemented` |
| [backend/src/models/assets.model.js](../../../backend/src/models/assets.model.js) | Cường | Điểm nối truy vấn | `adapter` |
| [backend/src/routes/assets.routes.js](../../../backend/src/routes/assets.routes.js) | Cường | Định tuyến theo thao tác và chốt quyền | `adapter` |

## Cách làm đúng phạm vi

1. Nhận đặc tả/dữ liệu từ giai đoạn trước; mở đúng tệp tại bảng trên.
2. Chỉ đặt xử lý thuộc trách nhiệm tệp; điểm nối chỉ import/export, không dồn nghiệp vụ trở lại.
3. Nếu đổi đầu vào/đầu ra, cập nhật người gọi, đặc tả và test cùng PR.
4. Ghi lỗi theo đường dẫn, hàm, dữ liệu và bước tái hiện; khi sửa kiểm tra phần này và điểm nối liên quan.
5. Đối chiếu báo cáo: nêu file/lớp, luồng dữ liệu, xử lý và kết quả thật; không chỉ chèn link repository.
