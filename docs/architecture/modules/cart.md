# cart — Tìm đúng file để làm và sửa lỗi

**Trạng thái:** `implemented_refactored` là mã bản nền đã được tách; `adapter` là điểm nối; `not_implemented` là phần phải lập trình theo phân công, chưa phải chức năng hoàn thành. Các adapter frontend chưa gắn vào HTML cũng chưa hoạt động.

**Báo cáo liên quan:** 3.8; 4.3.6. Mã/tệp là phần GitHub; phần giải thích và bằng chứng viết đúng người trong [bảng báo cáo](../../bao-cao/phan-cong-muc-luc.csv). Người làm màn hình con có thể chỉ cung cấp đầu vào cho người viết chính.

**Đầu vào cần phối hợp:** products, designs. Đây là phụ thuộc nghiệp vụ cần bàn giao theo mốc, không phải xác nhận các module đã gọi nhau hoàn chỉnh.

| Tệp | Người phụ trách | Trách nhiệm | Trạng thái |
| --- | --- | --- | --- |
| [backend/src/services/cart/read.service.js](../../../backend/src/services/cart/read.service.js) | Quyên | đọc giỏ thuộc tài khoản | `not_implemented` |
| [backend/src/controllers/cart/read.controller.js](../../../backend/src/controllers/cart/read.controller.js) | Quyên | HTTP cho đọc giỏ thuộc tài khoản | `not_implemented` |
| [backend/src/validators/cart/read.validator.js](../../../backend/src/validators/cart/read.validator.js) | Quyên | Đầu vào cho đọc giỏ thuộc tài khoản | `not_implemented` |
| [backend/src/services/cart/items.service.js](../../../backend/src/services/cart/items.service.js) | Quyên | thêm/đổi/xóa dòng với định danh thiết kế | `not_implemented` |
| [backend/src/controllers/cart/items.controller.js](../../../backend/src/controllers/cart/items.controller.js) | Quyên | HTTP cho thêm/đổi/xóa dòng với định danh thiết kế | `not_implemented` |
| [backend/src/validators/cart/items.validator.js](../../../backend/src/validators/cart/items.validator.js) | Quyên | Đầu vào cho thêm/đổi/xóa dòng với định danh thiết kế | `not_implemented` |
| [backend/src/controllers/cart.controller.js](../../../backend/src/controllers/cart.controller.js) | Quyên | Điểm nối các phần controllers | `adapter` |
| [backend/src/services/cart.service.js](../../../backend/src/services/cart.service.js) | Quyên | Điểm nối các phần services | `adapter` |
| [backend/src/validators/cart.validator.js](../../../backend/src/validators/cart.validator.js) | Quyên | Điểm nối các phần validators | `adapter` |
| [backend/src/models/cart/cart.model.js](../../../backend/src/models/cart/cart.model.js) | Quyên | Truy vấn cart | `not_implemented` |
| [backend/src/models/cart/cart-item.model.js](../../../backend/src/models/cart/cart-item.model.js) | Quyên | Truy vấn cart-item | `not_implemented` |
| [backend/src/models/cart.model.js](../../../backend/src/models/cart.model.js) | Quyên | Điểm nối truy vấn | `adapter` |
| [backend/src/routes/cart.routes.js](../../../backend/src/routes/cart.routes.js) | Quyên | Định tuyến theo thao tác và chốt quyền | `adapter` |

## Cách làm đúng phạm vi

1. Nhận đặc tả/dữ liệu từ giai đoạn trước; mở đúng tệp tại bảng trên.
2. Chỉ đặt xử lý thuộc trách nhiệm tệp; điểm nối chỉ import/export, không dồn nghiệp vụ trở lại.
3. Nếu đổi đầu vào/đầu ra, cập nhật người gọi, đặc tả và test cùng PR.
4. Ghi lỗi theo đường dẫn, hàm, dữ liệu và bước tái hiện; khi sửa kiểm tra phần này và điểm nối liên quan.
5. Đối chiếu báo cáo: nêu file/lớp, luồng dữ liệu, xử lý và kết quả thật; không chỉ chèn link repository.
