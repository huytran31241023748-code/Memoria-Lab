# Nhận diện favicon Memoria Lab

- Công cụ: ChatGPT, tạo ảnh ý tưởng, hỗ trợ viết SVG và xuất ICO.
- Yêu cầu: thay favicon bằng dải ảnh gấp thành chữ M màu hồng rượu/kem; thực hiện trên nhánh riêng.
- Thực hiện: dựng lại hình học vector theo ý tưởng được chọn; cập nhật SVG, ICO và URL phiên bản favicon trên các trang. Thêm biểu tượng vector nền trong suốt để dùng lại, chưa thay wordmark header/footer.
- Giới hạn: bản vector được tinh giản cho tab nhỏ, không phải bản cắt ảnh từ bảng concept. Không thay nghiệp vụ/API/SQL.

## Bổ sung biểu tượng header/footer và sửa giỏ hàng

- Yêu cầu: đặt biểu tượng cạnh tên thương hiệu ở đầu/cuối trang; dùng màu kem trên footer tối; sửa SVG liên hệ bị phóng lớn ở giỏ hàng.
- Thay đổi: thêm ảnh trang trí có kích thước cố định vào liên kết thương hiệu; thêm biến thể màu sáng; chuyển quy tắc liên hệ footer từ style.css sang CSS thành phần chung được nạp sau CSS riêng trên 16 trang. Không nạp toàn bộ style.css vào giỏ hàng để tránh ghi đè bố cục.

- Kiểm tra bổ sung: build đạt 175 tệp; kiểm tra dự án đạt 411 JavaScript/908 liên kết; diff không có lỗi khoảng trắng. Chưa kiểm tra trực quan desktop/mobile vì Chromium trong môi trường bị đóng khi khởi động.

## Sửa kiểm tra hồi quy nhận diện
- Log CI #151: kiểm tra dự án đạt, npm test lỗi vì hash HTML nền thay đổi khi thêm biểu tượng/CSS và phiên bản favicon.
- Chỉ chuẩn hóa các bổ sung nhận diện đã duyệt trước khi so baseline; kiểm tra đủ hai biểu tượng đúng đường dẫn/màu và CSS chung. Giữ nguyên hash baseline để tiếp tục phát hiện thay đổi ngoài phạm vi.
- Kết quả npm test: 182 đạt, 0 lỗi, 1 bỏ qua theo điều kiện sẵn có.

## Cập nhật bộ logo chính thức — 12/12
- Huy chốt header dùng logo mới cùng biểu tượng M, footer dùng logo có slogan Capture · Keep · Cherish; favicon dùng mẫu có nền `favicon-style-2.png`.
- Đổi tên bản footer có slogan thành `images/logo-memoria-footer-slogan.png`, bỏ bản `images/logo-memoria-footer.png` không slogan đã xác nhận dư. Giữ mẫu gốc header và hai favicon PNG.
- Đồng bộ HTML/CSS, tái tạo ICO và SVG favicon từ ảnh đã duyệt, tăng phiên bản URL để tránh cache; thêm favicon Admin. Không đổi API/SQL.
- Kiểm thử tập trung frontend/Admin: 33/33 đạt. Giữ hash nội dung nền, chỉ chuẩn hóa phần nhận diện mới. Chưa nghiệm thu trực quan trên thiết bị thật.
- Đồng bộ PR55 mới trên main: giữ Review/Wishlist, bổ sung nhận diện trang admin-account và favicon trang review. Kiểm thử tập trung sau tích hợp: 35/35 đạt.
- Chốt tiếp 12/12: header chỉ dùng logo chữ, bỏ biểu tượng M đứng cạnh; favicon tab có nền và logo footer slogan giữ nguyên. Cập nhật CSS dùng chung, Admin desktop/mobile và bố cục Admin đơn hàng để không bị mất logo khi ẩn biểu tượng. Đồng bộ kiểm thử nhận diện, tăng phiên bản URL CSS.
