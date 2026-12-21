# BW-01. Luồng mua sản phẩm lưu niệm cá nhân hóa

Áp dụng cùng [đặc tả hiện hành](../REQUIREMENTS.md). [Bản luồng ban đầu](https://github.com/huytran31241023748-code/Memoria-Lab/blob/60995bc/docs/business-workflow.md) dùng để đối chiếu lịch sử.

| Bước | Thao tác và xử lý | Yêu cầu |
| --- | --- | --- |
| 1. Chọn sản phẩm | Khách xem gợi ý Trang chủ hoặc tìm trong danh mục, sau đó chọn quy cách, mẫu hoặc phụ kiện. Gợi ý lấy từ tương tác và đơn đã thanh toán khi có dữ liệu. | FR-HOME-04, FR-PRD-01/06 |
| 2. Chuẩn bị ảnh | SP1/2/3/5 có thể chụp qua Sáng tạo hoặc tải ảnh từ chi tiết sản phẩm vào Studio. SP4/6/7/8 dùng luồng tải ảnh theo bố cục cố định. | FR-PHO-01–06, FR-STU-01/02 |
| 3. Cá nhân hóa | Khách chỉnh sửa, xem trước, lưu nháp hoặc đưa thiết kế vào giỏ theo quyền. SP8 có hai thành phần. | FR-STU-03–11 |
| 4. Kiểm tra giỏ | Các thiết kế khác nhau giữ dòng riêng. Khách chọn số bản in và các dòng đủ điều kiện đặt. Những dòng khác vẫn ở giỏ. | FR-CART-01/03, FR-PRD-06 |
| 5. Checkout | Chọn tỉnh/thành và phường/xã. Backend kiểm tra dòng đã chọn, giá, voucher và phí giao hàng rồi lưu đơn với phiên bản thiết kế tương ứng. | FR-ORD-01/02, FR-VCH-01, FR-SHP-01 |
| 6. Thanh toán | VNPay Sandbox trả kết quả để backend đối chiếu. Khách có thể thanh toán lại trên đơn đủ điều kiện. Đơn đã thanh toán giữ phiên bản thiết kế đã mua và chuyển thẳng sang `approved` (Chờ sản xuất), không qua Admin duyệt hoặc gửi bản sửa sau đặt hàng. | FR-PAY-02/03, FR-ORD-05/06 |
| 7. Sản xuất và giao hàng | Khi đủ điều kiện, Admin tải thành phẩm đúng dòng và cập nhật trạng thái sản xuất, giao hàng. | FR-STU-10, FR-ADM-06/09, FR-SHP-01 |

## Trang kỷ niệm SP7

Hệ thống cấp mã liên kết theo dòng SP7 khi tạo đơn. Sau khi thanh toán, khách quản lý nội dung và chủ động bật chia sẻ. Mã QR trên tệp in dẫn tới trang của đúng dòng đơn. Người nhận xem khi liên kết hợp lệ, trang đang chia sẻ, còn hạn và đơn chưa bị hủy. Việc chuẩn bị thành phẩm có thể diễn ra trước khi khách chia sẻ nội dung.

## Tài khoản khách hàng

Khách đăng ký bằng email và xác nhận OTP khi tính năng được bật. Google hỗ trợ đăng ký, đăng nhập hoặc liên kết từ hồ sơ. Khách cần mật khẩu Memoria Lab để hủy liên kết Google. Khi xin xóa tài khoản bằng OTP, khách phải xử lý đơn hoặc giao dịch còn mở và tắt chia sẻ trang kỷ niệm còn hiệu lực. Nếu email xác nhận đơn còn được xử lý, hệ thống yêu cầu thử lại sau. Khi xóa thành công, hệ thống thu hồi phiên, ẩn danh hồ sơ và giữ lịch sử đơn. [Hợp đồng xác thực](api/account-otp-social.md).

## Ngoại lệ

Khi camera không khả dụng, khách có thể tải ảnh từ chi tiết sản phẩm. Lỗi tải tệp hoặc dữ liệu chưa đủ cần được xử lý trước khi đặt dòng. Nếu thanh toán thất bại, khách có thể thử lại trên đơn đủ điều kiện. Khách tự hủy đơn VNPay chưa thanh toán khi đủ điều kiện hoặc gửi yêu cầu hủy đơn đã thanh toán cho Admin trước sản xuất. Callback đến sau khi hủy được xử lý theo quy tắc đối soát. Xem [quy tắc hủy đơn](api/order-cancellation-request.md).
