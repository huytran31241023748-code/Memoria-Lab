# Danh sách và chi tiết đơn trong tài khoản

Giao diện Customer mở tại `account.html#orders`. Xem chi tiết dùng `account.html#orders/<order_id>`, đọc đúng đơn theo ID và phiên đăng nhập.

## API đang dùng

| API | Dữ liệu sử dụng |
| --- | --- |
| GET /api/orders | `data.orders`, ID/mã đơn, ngày đặt, tổng tiền, order_status và payment_status |
| GET /api/orders/:orderId | Snapshot từng dòng, giá/địa chỉ, thiết kế/phiên bản, tổng tiền và thanh toán |
| GET /api/shipping/:orderId | Trạng thái vận chuyển, carrier, tracking_code; chỉ gọi sau khi đã đọc được đơn thuộc quyền |

Tải từng đợt 6 đơn, tối đa 4 tác vụ chi tiết/vận chuyển cùng lúc. Bộ lọc áp dụng cho các đơn đã tải, số lượng đã tải luôn hiển thị và khách có thể Tải thêm. Refresh khi quay về tab, bfcache hoặc mở lại mục đơn; lỗi có Thử lại. Hết phiên và đổi tài khoản hủy request, xóa dữ liệu và bỏ kết quả request cũ. Không lưu dữ liệu đơn vào localStorage.

## Đầu vào cần Quyên và Vũ Huy bổ sung

- API danh sách hiện chỉ có `first_product_name`. Để tải nhanh và lọc trên toàn lịch sử, cần bàn API phân trang có từng dòng/tên snapshot, ảnh preview hợp lệ và trạng thái vận chuyển tổng hợp. Bản giao diện hiện lấy chi tiết theo đợt để hiển thị đủ sản phẩm.
- `GET /api/reviews/orders/:orderId/mine` lấy đánh giá của chính khách theo dòng trong đơn, kể cả khi bị ẩn; yêu cầu phiên Customer. Sai chủ hoặc chưa có đánh giá trả danh sách rỗng, không tiết lộ dữ liệu chủ khác. Nếu không tải được, giao diện không suy đoán là chưa đánh giá. Route bổ sung cần thông báo Quyên khi tích hợp.
- Nút Đánh giá trong từng dòng của đơn `completed` mở popup chọn sao bắt buộc; nhận xét và tối đa ba ảnh PNG/JPEG là tùy chọn. Ảnh upload qua API file và gửi `file_ids` cùng `POST /api/reviews/products/:productId`. Gửi thành công mới cập nhật trạng thái; đánh giá đã có được mở xem lại. Một đơn được đưa vào bộ lọc Đã đánh giá khi có ít nhất một sản phẩm được đánh giá; các sản phẩm còn lại vẫn đánh giá được. Bắt buộc có migration `review-images.sql` trước khi sử dụng Review.
- `shipping` đủ để hiển thị Đang giao; đơn đã hủy hoặc hoàn thành được ưu tiên. Vận chuyển `delivered` chỉ ghi Đã giao trong phần vận chuyển nếu đơn chưa `completed`. Quyên/Vũ Huy cần bàn điểm cập nhật trạng thái đơn với giao dịch và lịch sử tương ứng.
- `approved` là Chờ sản xuất sau paid; `in_production` là Đang in và đóng gói. Các mã `pending_review`/`needs_revision` cũ hiển thị Chờ sản xuất theo ánh xạ tương thích của module đơn. Không dựng lại bước duyệt mẫu.

## Kiểm tra

Mở hai tài khoản Customer khác nhau và dùng ID đơn thật của đúng môi trường. Thử chưa có đơn, dữ liệu nhiều dòng/combo, sai ID/quyền, shipping lỗi nhưng đơn vẫn đọc được, giao thành công chưa completed, đánh giá từng dòng, hủy đơn và request cũ sau đổi phiên. Không tính lại giá từ sản phẩm hiện tại.
