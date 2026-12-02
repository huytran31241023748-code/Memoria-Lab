# memories — Tìm đúng file để làm và sửa lỗi

**Trạng thái:** `implemented_refactored` là mã bản nền đã được tách; `adapter` là điểm nối; `not_implemented` là phần phải lập trình theo phân công, chưa phải chức năng hoàn thành. Các adapter frontend chưa gắn vào HTML cũng chưa hoạt động.

**Báo cáo liên quan:** 3.7.3; 4.3.5. Mã/tệp là phần GitHub; phần giải thích và bằng chứng viết đúng người trong [bảng báo cáo](../../bao-cao/phan-cong-muc-luc.csv). Người làm màn hình con có thể chỉ cung cấp đầu vào cho người viết chính.

**Đầu vào cần phối hợp:** uploads, designs, orders. Đây là phụ thuộc nghiệp vụ cần bàn giao theo mốc, không phải xác nhận các module đã gọi nhau hoàn chỉnh.

| Tệp | Người phụ trách | Trách nhiệm | Trạng thái |
| --- | --- | --- | --- |
| [backend/src/services/memories/content.service.js](../../../backend/src/services/memories/content.service.js) | Huy | nội dung ảnh/lời nhắn/nhạc và quyền sửa/tắt | `not_implemented` |
| [backend/src/controllers/memories/content.controller.js](../../../backend/src/controllers/memories/content.controller.js) | Huy | HTTP cho nội dung ảnh/lời nhắn/nhạc và quyền sửa/tắt | `not_implemented` |
| [backend/src/validators/memories/content.validator.js](../../../backend/src/validators/memories/content.validator.js) | Huy | Đầu vào cho nội dung ảnh/lời nhắn/nhạc và quyền sửa/tắt | `not_implemented` |
| [backend/src/services/memories/sharing.service.js](../../../backend/src/services/memories/sharing.service.js) | Huy | chỉ đọc nội dung được chia sẻ, không ảnh nguồn/đơn | `not_implemented` |
| [backend/src/controllers/memories/sharing.controller.js](../../../backend/src/controllers/memories/sharing.controller.js) | Huy | HTTP cho chỉ đọc nội dung được chia sẻ, không ảnh nguồn/đơn | `not_implemented` |
| [backend/src/validators/memories/sharing.validator.js](../../../backend/src/validators/memories/sharing.validator.js) | Huy | Đầu vào cho chỉ đọc nội dung được chia sẻ, không ảnh nguồn/đơn | `not_implemented` |
| [backend/src/services/memories/qr-code.service.js](../../../backend/src/services/memories/qr-code.service.js) | Huy | mã QR gắn đường dẫn nội dung phù hợp | `not_implemented` |
| [backend/src/controllers/memories/qr-code.controller.js](../../../backend/src/controllers/memories/qr-code.controller.js) | Huy | HTTP cho mã QR gắn đường dẫn nội dung phù hợp | `not_implemented` |
| [backend/src/validators/memories/qr-code.validator.js](../../../backend/src/validators/memories/qr-code.validator.js) | Huy | Đầu vào cho mã QR gắn đường dẫn nội dung phù hợp | `not_implemented` |
| [backend/src/controllers/memories.controller.js](../../../backend/src/controllers/memories.controller.js) | Huy | Điểm nối các phần controllers | `adapter` |
| [backend/src/services/memories.service.js](../../../backend/src/services/memories.service.js) | Huy | Điểm nối các phần services | `adapter` |
| [backend/src/validators/memories.validator.js](../../../backend/src/validators/memories.validator.js) | Huy | Điểm nối các phần validators | `adapter` |
| [backend/src/models/memories/memory.model.js](../../../backend/src/models/memories/memory.model.js) | Huy | Truy vấn memory | `not_implemented` |
| [backend/src/models/memories/share.model.js](../../../backend/src/models/memories/share.model.js) | Huy | Truy vấn share | `not_implemented` |
| [backend/src/models/memories.model.js](../../../backend/src/models/memories.model.js) | Huy | Điểm nối truy vấn | `adapter` |
| [backend/src/routes/memories.routes.js](../../../backend/src/routes/memories.routes.js) | Huy | Định tuyến theo thao tác và chốt quyền | `adapter` |

## Cách làm đúng phạm vi

1. Nhận đặc tả/dữ liệu từ giai đoạn trước; mở đúng tệp tại bảng trên.
2. Chỉ đặt xử lý thuộc trách nhiệm tệp; điểm nối chỉ import/export, không dồn nghiệp vụ trở lại.
3. Nếu đổi đầu vào/đầu ra, cập nhật người gọi, đặc tả và test cùng PR.
4. Ghi lỗi theo đường dẫn, hàm, dữ liệu và bước tái hiện; khi sửa kiểm tra phần này và điểm nối liên quan.
5. Đối chiếu báo cáo: nêu file/lớp, luồng dữ liệu, xử lý và kết quả thật; không chỉ chèn link repository.
