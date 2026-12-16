# Thiết kế của tôi

`GET /api/designs/account` yêu cầu phiên Customer và nhận chủ thiết kế từ phiên. API trả `{ success, data }` với `data` là danh sách thẻ. Phiên Admin nhận HTTP 403. Endpoint Studio `GET /api/designs` giữ hợp đồng dữ liệu riêng và cũng yêu cầu Customer.

| Trường | Cách sử dụng |
| --- | --- |
| `status` | `draft` (Bản nháp) hoặc `ordered` (Đã đặt hàng). Bản nháp lấy phiên bản mới nhất nếu phiên bản đó chưa có đơn đã `paid`. Thẻ đã đặt lấy đúng phiên bản được tham chiếu trong dòng đơn đã `paid`. |
| `product_id`, `product_name`, `physical_size`, `updated_at` | Tên sản phẩm, khổ thiết kế và ngày lưu phiên bản. Thẻ đã đặt dùng tên lưu trong đơn. Combo có các file riêng theo thành phần. |
| `edit_url` | URL mở bản nháp trong Studio cho sản phẩm Studio hỗ trợ. |
| `design_id`, `version_id` | Chỉ có trên thẻ nháp SP1–SP8. Nếu ảnh chưa xuất hoặc tải lỗi, giao diện dùng `GET /api/designs/:designId?version_id=...` để dựng ảnh theo đúng phiên bản, kể cả khi `edit_url` trống. SP8 dựng riêng từng thành phần. Quyền đọc được kiểm tra theo phiên. |
| `order_code`, `ordered_at`, `paid_at`, `order_url` | Mã đơn, thời điểm đặt/thanh toán và URL trang đơn hiện có. |
| `files` | Mỗi thành phần có `component_no`, `preview_url` và `download_url`. Link có giá trị khi file tương ứng sẵn sàng. API file kiểm tra lại quyền và tình trạng thanh toán. |
| `memory_url`, `memory_active` | URL trình quản lý kỷ niệm và trạng thái kích hoạt cho dòng SP7 đã thanh toán đủ điều kiện. Link tải PNG SP7 còn phụ thuộc luồng ghép QR. |

Mở `account.html#designs` sau đăng nhập. Nghiệm thu với hai tài khoản, một bản nháp chưa thanh toán, một dòng đơn đã thanh toán và một combo đã thanh toán. Kiểm tra cả ba bộ lọc, URL mở nháp, khả năng tải từng file và quyền truy cập chéo. Không dùng mã thiết kế hay đơn từ cơ sở dữ liệu khác.
