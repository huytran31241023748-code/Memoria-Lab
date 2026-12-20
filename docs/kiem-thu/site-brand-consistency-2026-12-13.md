# Đồng nhất nhận diện và liên hệ — 13/12/2026

Yêu cầu Huy: thống nhất footer Liên hệ và các trang còn lệch; favicon Sáng tạo; bỏ tìm kiếm khỏi menu, căn chỉnh menu; email memorialabs.service@gmail.com và Facebook https://www.facebook.com/share/1A9wg3Jj5y/; thay biểu tượng Facebook; kiểm tra desktop/tablet/mobile.

## Thực hiện

- Dùng footer trang chủ làm chuẩn cho 19 trang có footer, đủ sáu liên kết và thông tin liên hệ mới. Giữ trang kỷ niệm có hiệu ứng và ID tuyết footer; không thêm footer vào trang chuyển hướng hoặc khung Admin.
- Dùng cùng hai favicon ICO/SVG v4 cho 29 trang HTML để tránh cache cũ, kể cả các bước chọn sản phẩm/chụp/chỉnh/xem trước và các trang chuyển hướng.
- Bỏ nút tìm kiếm sản phẩm trong header; giữ bộ tìm/lọc ở trang Sản phẩm. Căn menu bằng CSS chung, xuống hàng riêng ở tablet/mobile; nạp CSS nhận diện sau CSS từng trang.
- Email footer dùng mailto; Facebook dùng link nhóm xác nhận với noopener/noreferrer, biểu tượng SVG tô đặc. Không đổi cấu hình gửi mail Brevo hay secret.

## Kiểm tra đã thực hiện

- Audit HTML bằng jsdom: 29 trang có cùng favicon; không còn nút tìm kiếm trên header; 19 footer có email/Facebook và đủ sáu liên kết; CSS chung ở cuối; giữ ID hiệu ứng footer trang kỷ niệm.
- 18/18 ca contact.test.js và auth-header.test.js đạt, không skip.
- npm run build đạt; npm run check đạt; git diff --check đạt.

## Kiểm tra còn thiếu

Chưa xác nhận trực quan desktop 1440px, tablet 768px, mobile 390px. Chromium local thiếu executable; tải qua Playwright thất bại. Trình duyệt cloud không truy cập được localhost. Auto-review từ chối cài Chromium thay thế vì coi là workaround sau chặn trình duyệt. Không tuyên bố responsive đã nghiệm thu; PR để draft chờ kiểm tra Preview trong trình duyệt được phép.

Cần kiểm tra trên Preview: header khi guest/đăng nhập, năm mục menu không chồng/cắt; footer logo/email/Facebook không tràn; tab/focus các liên kết; so sánh Trang chủ/Liên hệ/Studio ở cả ba kích thước. Các bài đã chạy dùng DOM và API mock, không nghiệm thu SQL/R2/camera/checkout thật.

## Bổ sung Hướng dẫn & FAQ

Theo Huy xác nhận: thêm liên kết help.html tên Hướng dẫn & FAQ vào cả 19 footer; đánh dấu trang hiện tại ở help.html. Bổ sung Sáng tạo còn thiếu trên menu trang Hướng dẫn. Giữ nguyên 16 câu hỏi và CSS nội dung FAQ; chưa thêm trang trí mới. Audit DOM xác nhận sáu liên kết/footer, đúng một liên kết help và menu Help có Sáng tạo.

## Review PR trước merge

Preview công khai của commit 030bb68 đã mở được trong cloud browser: menu Help có Sáng tạo, không có tìm kiếm; footer desktop hiển thị email/Facebook/FAQ đúng, không thấy chồng/cắt ở viewport được cung cấp. Chưa kiểm tra tablet/mobile. CI phát hiện hai test cũ giữ CSS v3 và nút tìm kiếm. Đã cập nhật kỳ vọng v4/không tìm kiếm và baseline DOM cho các thay đổi nhận diện được Huy duyệt; không bỏ assertion hoặc skip test.

## Kiểm tra tích hợp PR #108 ngày 20/12/2026

- Vercel ghép chân trang khi build. Express ghép cùng mẫu khi phục vụ HTML local. JavaScript đồng bộ tên danh mục và chạy tuyết. Khi API lỗi, khách vẫn dùng được các liên kết dự phòng.
- Giải quyết xung đột tại bốn trang Sáng tạo bằng cách giữ nội dung và chú thích theo main rồi thay chân trang. Kiểm thử DOM đối chiếu phần còn lại với main trước khi tích hợp.
- Kiểm thử HTTP đối chiếu 19 trang cửa hàng giữa bản build và Express, xác nhận có đúng một chân trang, có liên kết điều hướng và không phục vụ tệp mẫu riêng. Kiểm thử danh mục dùng API mô phỏng cho cả phản hồi thành công và lỗi.
- Không có migration SQL hay thay đổi biến môi trường.
