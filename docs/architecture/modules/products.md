# products — Tìm đúng file để làm và sửa lỗi

**Trạng thái:** `implemented_refactored` là mã bản nền đã được tách; `adapter` là điểm nối; `not_implemented` là phần phải lập trình theo phân công, chưa phải chức năng hoàn thành. Các adapter frontend chưa gắn vào HTML cũng chưa hoạt động.

**Báo cáo liên quan:** 3.5; 4.3.2. Mã/tệp là phần GitHub; phần giải thích và bằng chứng viết đúng người trong [bảng báo cáo](../../bao-cao/phan-cong-muc-luc.csv). Người làm màn hình con có thể chỉ cung cấp đầu vào cho người viết chính.

| Tệp | Người phụ trách | Trách nhiệm | Trạng thái |
| --- | --- | --- | --- |
| [backend/src/services/products/catalog.service.js](../../../backend/src/services/products/catalog.service.js) | Kim Anh | danh sách, tìm kiếm, năm thuộc tính lọc và sắp xếp | `not_implemented` |
| [backend/src/controllers/products/catalog.controller.js](../../../backend/src/controllers/products/catalog.controller.js) | Kim Anh | HTTP cho danh sách, tìm kiếm, năm thuộc tính lọc và sắp xếp | `not_implemented` |
| [backend/src/validators/products/catalog.validator.js](../../../backend/src/validators/products/catalog.validator.js) | Kim Anh | Đầu vào cho danh sách, tìm kiếm, năm thuộc tính lọc và sắp xếp | `not_implemented` |
| [backend/src/services/products/detail.service.js](../../../backend/src/services/products/detail.service.js) | Kim Anh | chi tiết, lựa chọn và giá của sản phẩm | `not_implemented` |
| [backend/src/controllers/products/detail.controller.js](../../../backend/src/controllers/products/detail.controller.js) | Kim Anh | HTTP cho chi tiết, lựa chọn và giá của sản phẩm | `not_implemented` |
| [backend/src/validators/products/detail.validator.js](../../../backend/src/validators/products/detail.validator.js) | Kim Anh | Đầu vào cho chi tiết, lựa chọn và giá của sản phẩm | `not_implemented` |
| [backend/src/services/products/management.service.js](../../../backend/src/services/products/management.service.js) | Kim Anh | quản lý dữ liệu sản phẩm cho Admin | `not_implemented` |
| [backend/src/controllers/products/management.controller.js](../../../backend/src/controllers/products/management.controller.js) | Kim Anh | HTTP cho quản lý dữ liệu sản phẩm cho Admin | `not_implemented` |
| [backend/src/validators/products/management.validator.js](../../../backend/src/validators/products/management.validator.js) | Kim Anh | Đầu vào cho quản lý dữ liệu sản phẩm cho Admin | `not_implemented` |
| [backend/src/controllers/products.controller.js](../../../backend/src/controllers/products.controller.js) | Kim Anh | Điểm nối các phần controllers | `adapter` |
| [backend/src/services/products.service.js](../../../backend/src/services/products.service.js) | Kim Anh | Điểm nối các phần services | `adapter` |
| [backend/src/validators/products.validator.js](../../../backend/src/validators/products.validator.js) | Kim Anh | Điểm nối các phần validators | `adapter` |
| [backend/src/models/products/product.model.js](../../../backend/src/models/products/product.model.js) | Kim Anh | Truy vấn product | `not_implemented` |
| [backend/src/models/products/variant.model.js](../../../backend/src/models/products/variant.model.js) | Kim Anh | Truy vấn variant | `not_implemented` |
| [backend/src/models/products.model.js](../../../backend/src/models/products.model.js) | Kim Anh | Điểm nối truy vấn | `adapter` |
| [backend/src/routes/products.routes.js](../../../backend/src/routes/products.routes.js) | Kim Anh | Định tuyến theo thao tác và chốt quyền | `adapter` |

## Cách làm đúng phạm vi

1. Nhận đặc tả/dữ liệu từ giai đoạn trước; mở đúng tệp tại bảng trên.
2. Chỉ đặt xử lý thuộc trách nhiệm tệp; điểm nối chỉ import/export, không dồn nghiệp vụ trở lại.
3. Nếu đổi đầu vào/đầu ra, cập nhật người gọi, đặc tả và test cùng PR.
4. Ghi lỗi theo đường dẫn, hàm, dữ liệu và bước tái hiện; khi sửa kiểm tra phần này và điểm nối liên quan.
5. Đối chiếu báo cáo: nêu file/lớp, luồng dữ liệu, xử lý và kết quả thật; không chỉ chèn link repository.
