# Đơn hàng của tôi trong tài khoản Customer

## Mục tiêu và phạm vi

Thực hiện yêu cầu đã giao cho trang tài khoản Customer theo hai ảnh mẫu. Dùng header, footer, sidebar, avatar và cơ chế phiên hiện có. Danh sách mở tại `account.html#orders`; bấm Xem chi tiết mở `account.html#orders/<order_id>`. Trang chi tiết có đường quay về danh sách. Giữ các tệp khung quản trị của Cường theo bản đã bàn giao.

## Phương án

Tích hợp hai màn vào trang tài khoản để dùng chung bố cục và danh tính. Tạo HTML độc lập sẽ phải sao chép shell tài khoản và xử lý đồng bộ avatar/menu. Tách danh sách và chi tiết thành component trong `js/order-history/` giúp tái sử dụng shell và dùng API của Quyên trực tiếp.

## Dữ liệu và điểm phối hợp

- `GET /api/orders` lấy danh sách theo tài khoản trong phiên.
- `GET /api/orders/:orderId` lấy các dòng sản phẩm, giá và địa chỉ snapshot, lịch sử và thanh toán. API danh sách hiện chỉ có sản phẩm đầu tiên; tải chi tiết theo nhóm nhỏ để dựng thẻ và ghi nhu cầu bổ sung dữ liệu danh sách cho Quyên trong bàn giao.
- `GET /api/shipping/:orderId` lấy tình trạng, hãng và mã vận đơn thực tế. Thiếu dữ liệu vận chuyển hiện lời nhắc phù hợp, vẫn cho đọc đơn.
- Dữ liệu đánh giá dùng thông tin đã lưu theo dòng đơn do backend cung cấp. Nếu phiên bản API chưa cung cấp trạng thái đánh giá của chính khách, ghi rõ đầu vào thiếu. Hiển thị nút Đánh giá cho dòng đủ điều kiện trong đơn hoàn thành, dẫn tới trang trống có mã đơn và dòng đơn.
- Chưa áp dụng bộ lọc Đã đánh giá ở cấp toàn đơn. Quy tắc với đơn nhiều dòng còn cần quyết định riêng.

## Trạng thái

| Dữ liệu backend | Hiển thị |
| --- | --- |
| `awaiting_payment` | Chờ thanh toán |
| `approved` | Chờ sản xuất |
| `in_production` | Đang in và đóng gói |
| `handed_over` hoặc vận chuyển `shipping` | Đang giao |
| `completed` | Hoàn thành |
| `cancelled` | Đã hủy, ưu tiên hơn trạng thái vận chuyển cũ |
| Vận chuyển `delivered`, đơn chưa `completed` | Giữ trạng thái xử lý đơn, ghi Đã giao trong phần vận chuyển |
| Có đánh giá được lưu cho dòng đơn | Đã đánh giá tại dòng đó |

Thanh toán hiển thị riêng theo `payment_status`. Không ghi lại trạng thái đơn từ giao diện. Các mã duyệt cũ đọc theo ánh xạ tương thích của module đơn, không thêm bước chờ duyệt vào tiến trình mới.

## Giao diện và lỗi

Danh sách có mã đơn, ngày đặt, trạng thái, dòng sản phẩm, tổng tiền, Xem chi tiết. Chi tiết có tiến trình, sản phẩm, địa chỉ nhận, thông tin vận chuyển, tiền hàng/giảm giá/phí/tổng và liên hệ hỗ trợ. Các khoản tiền lấy từ API.

Bố cục ba kích thước 1366/768/390 px; thẻ đơn và nhóm thông tin tự xếp dọc trên mobile. Có tải/rỗng/lỗi/thử lại, ID không hợp lệ và tài nguyên không thuộc tài khoản. Đổi tài khoản hoặc hết phiên phải xóa dữ liệu đơn cũ và bỏ kết quả request đến muộn. Văn bản API được hiển thị an toàn.

## Tệp dự kiến

- Tích hợp `account.html`, `js/pages/account.js`, `js/account/addresses.js`, `js/account/header-menu.js` và giữ đích đăng nhập tại `js/account/header.js`.
- Thực hiện danh sách, chi tiết, trình bày trạng thái và vòng đời tải tại `js/order-history/`; thêm `css/account-orders.css`.
- Thêm trang đánh giá trống theo yêu cầu, ghi link và các đầu vào cần bàn giao cho Quyên trong `docs/api/`.
- Ca thử tại `backend/tests/account-orders.test.js`; khai báo AI GĐ3 trong thư mục riêng của phần việc.

## Kiểm chứng

Test trạng thái đơn/vận chuyển, đọc đúng ID, chống hiển thị HTML từ API, lỗi một phần, đổi phiên, nhãn đánh giá theo dòng. Kiểm tra ảnh thực tế tại ba kích thước, truy vấn SQL local đã có, quyền hai Customer và chốt Admin. Chạy integrity skill, check, build và test, ghi rõ môi trường và giới hạn.
