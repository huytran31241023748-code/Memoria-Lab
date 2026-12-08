# Điểm nối giao diện sau rà soát 09/12

- Sáu trang dùng `css/site-components.css` cho biểu tượng nhận diện và liên hệ footer; quy tắc footer-contact đã chuyển khỏi style.css. Tiếp tục dùng chung khi thêm trang; không nạp cả style.css vào cart chỉ để chữa icon.
- Quyên nối `#cart-checkout` trong cart.html với trang checkout khi luồng xác thực/giỏ máy chủ/tạo đơn đã hoạt động; bỏ disabled và thay thông báo `#checkout-status` cùng lúc. Hiện đây là nút chuẩn bị, không gọi API, không có trang thanh toán giả. Giỏ trống ẩn toàn bộ tổng kết và CTA theo logic hiện có. Tạm tính chưa gồm phí, voucher và giá phụ kiện được chốt ở server.
- Vanh nối `#detail-customize` với Studio. `data-product-id` đã nhận ID đúng từ dữ liệu sản phẩm. Khi bật, truyền sản phẩm/template/lựa chọn theo hợp đồng chung; combo giữ hai thiết kế. Không còn handler giả đưa con trỏ vào ghi chú. Hiện chưa đổi đường dẫn hoặc bật trang Sáng tạo chưa có.
- Yến/Vanh giữ kiểm tra ảnh JPG/PNG/WebP, 10 MB/ảnh và xử lý ảnh không đọc được tại giao diện. Đây là xem thử bằng object URL, không phải lưu cloud; backend vẫn phải kiểm tra loại thực/dung lượng/quyền và bàn file_id theo hợp đồng, không lưu blob URL vào đơn.
- Kim Anh/Quyên dùng chung giá sản phẩm và giá phụ kiện từ backend khi tích hợp. Đợt sửa không đặt phụ thu, không đổi giá tám sản phẩm hoặc điều kiện thanh toán/QR.
- Logo M tái sử dụng images/memoria-favicon.svg đã có cho header/footer; không thay toàn bộ bộ nhận diện hoặc ảnh sản phẩm của thành viên.
- Giữ yêu cầu QR SP7 có ảnh/lời nhắn/nhạc và Q06–Q07: người sở hữu bật sau duyệt và đủ điều kiện sản xuất; COD đủ điều kiện không cần ghi nhận đã thu. Chức năng QR chưa được triển khai bởi đợt giao diện này.
