# reviews — Tìm đúng file để làm và sửa lỗi

**Trạng thái:** `implemented_refactored` là mã bản nền đã được tách; `adapter` là điểm nối; `implemented` là phần đã có code; `not_implemented` là phần phải lập trình theo phân công, chưa phải chức năng hoàn thành. Các adapter frontend chưa gắn vào HTML vẫn chưa hoạt động; UI review trên trang sản phẩm do phần giao diện được phân công riêng kết nối vào mount point.

**Báo cáo liên quan:** 3.5; 4.3.2. Mã/tệp là phần GitHub; phần giải thích và bằng chứng viết đúng người trong [bảng báo cáo](../../bao-cao/phan-cong-muc-luc.csv). Người làm màn hình con có thể chỉ cung cấp đầu vào cho người viết chính.

| Tệp | Người phụ trách | Trách nhiệm | Trạng thái |
| --- | --- | --- | --- |
| [backend/src/services/reviews/read.service.js](../../../backend/src/services/reviews/read.service.js) | Quang | danh sách và điểm tổng hợp hợp lệ | `implemented` |
| [backend/src/controllers/reviews/read.controller.js](../../../backend/src/controllers/reviews/read.controller.js) | Quang | HTTP cho danh sách và điểm tổng hợp hợp lệ | `implemented` |
| [backend/src/validators/reviews/read.validator.js](../../../backend/src/validators/reviews/read.validator.js) | Quang | Đầu vào cho danh sách và điểm tổng hợp hợp lệ | `implemented` |
| [backend/src/services/reviews/submission.service.js](../../../backend/src/services/reviews/submission.service.js) | Quang | điều kiện đã mua, quyền và nội dung đánh giá | `implemented` |
| [backend/src/controllers/reviews/submission.controller.js](../../../backend/src/controllers/reviews/submission.controller.js) | Quang | HTTP cho điều kiện đã mua, quyền và nội dung đánh giá | `implemented` |
| [backend/src/validators/reviews/submission.validator.js](../../../backend/src/validators/reviews/submission.validator.js) | Quang | Đầu vào cho điều kiện đã mua, quyền và nội dung đánh giá | `implemented` |
| [backend/src/services/reviews/moderation.service.js](../../../backend/src/services/reviews/moderation.service.js) | Quang | quản lý đánh giá theo quy tắc đã chốt | `implemented` |
| [backend/src/controllers/reviews/moderation.controller.js](../../../backend/src/controllers/reviews/moderation.controller.js) | Quang | HTTP cho quản lý đánh giá theo quy tắc đã chốt | `implemented` |
| [backend/src/validators/reviews/moderation.validator.js](../../../backend/src/validators/reviews/moderation.validator.js) | Quang | Đầu vào cho quản lý đánh giá theo quy tắc đã chốt | `implemented` |
| [backend/src/controllers/reviews.controller.js](../../../backend/src/controllers/reviews.controller.js) | Quang | Điểm nối các phần controllers | `adapter` |
| [backend/src/services/reviews.service.js](../../../backend/src/services/reviews.service.js) | Quang | Điểm nối các phần services | `adapter` |
| [backend/src/validators/reviews.validator.js](../../../backend/src/validators/reviews.validator.js) | Quang | Điểm nối các phần validators | `adapter` |
| [backend/src/models/reviews/review.model.js](../../../backend/src/models/reviews/review.model.js) | Quang | Truy vấn review | `implemented` |
| [backend/src/models/reviews.model.js](../../../backend/src/models/reviews.model.js) | Quang | Điểm nối truy vấn | `adapter` |
| [backend/src/routes/reviews.routes.js](../../../backend/src/routes/reviews.routes.js) | Quang | Định tuyến GET/POST review công khai/Customer | `adapter` |
| [backend/src/routes/admin.routes.js](../../../backend/src/routes/admin.routes.js) | Quang | Admin lọc review và ẩn/hiện | `implemented` |

## Cách làm đúng phạm vi

1. Nhận đặc tả/dữ liệu từ giai đoạn trước; mở đúng tệp tại bảng trên.
2. Chỉ đặt xử lý thuộc trách nhiệm tệp; điểm nối chỉ import/export, không dồn nghiệp vụ trở lại.
3. Nếu đổi đầu vào/đầu ra, cập nhật người gọi, đặc tả và test cùng PR.
4. Ghi lỗi theo đường dẫn, hàm, dữ liệu và bước tái hiện; khi sửa kiểm tra phần này và điểm nối liên quan.
5. Đối chiếu báo cáo: nêu file/lớp, luồng dữ liệu, xử lý và kết quả thật; không chỉ chèn link repository.

Chủ module hiện hành: **Quang**. Phần backend Review trong PR #45 do Kim Anh đóng góp được giữ nguyên lịch sử; Quang tiếp nhận tích hợp UI và tiếp tục bảo trì, không viết thêm một bộ API song song.
