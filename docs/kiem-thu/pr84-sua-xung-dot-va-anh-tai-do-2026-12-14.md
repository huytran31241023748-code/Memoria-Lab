# PR84 · Xử lý xung đột và ảnh tải dở · 14/12/2026

- Bản rà: PR84 `3bd7c2c`, main `a081ba0` (đã có PR83 và PR85).
- Giữ `memory.html` và `memory-edit.html` từ main; giải quyết xung đột modify/delete, không xóa hai trang kỷ niệm. Menu Sáng tạo từ PR85 được bảo toàn.
- SP1/2/3/5 chưa có thiết kế nhưng còn ảnh đã xác minh trong phiên: nút bổ sung ảnh về trang sản phẩm đúng cart_item_id để khôi phục ảnh và vị trí ô bằng luồng hiện có. Không có ảnh tải dở thì tiếp tục mở Studio; dòng đã có thiết kế vẫn mở đúng Studio.
- Kiểm thử hồi quy mới đã tái hiện lỗi điều hướng trước sửa; sau sửa 111/111 ca giỏ, checkout, ảnh tải dở và frontend đạt. Bao phủ cả SP1/2/3/5, bảo toàn dữ liệu phiên và chặn chọn thanh toán khi thiếu ảnh.
- Không thêm SQL hoặc đổi biến môi trường. Chưa kiểm thử trực quan desktop/tablet/mobile và Azure/R2/VNPay thật trong lượt này.
