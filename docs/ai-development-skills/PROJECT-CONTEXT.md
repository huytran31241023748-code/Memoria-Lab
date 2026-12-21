# Quyết định người dùng đã xác nhận — 10/12/2026

> Phạm vi chụp tại ngày 10/12/2026. Dùng [REQUIREMENTS.md](../../REQUIREMENTS.md) và [Change Log](../../CHANGELOG.md) để tra phiên bản hiện hành và các quyết định sau mốc này.

Snapshot phục vụ AI đọc dự án. Nguồn: trưởng nhóm xác nhận trực tiếp trong cuộc trao đổi ngày 10/12/2026. Đây là **phạm vi đã chốt, không phải báo cáo đã code/merge/test xong**. Nhiều tài liệu cũ còn COD/duyệt/Vercel toàn bộ; không lấy chúng để đảo quyết định mới. Xác minh code/nhánh/phiên bản triển khai trước khi báo tiến độ.

## Công nghệ

HTML/CSS/JavaScript, Node.js/Express, `mssql` và Azure SQL; SSMS là công cụ quản trị. Konva.js cho Sáng tạo. Frontend Vercel, backend Render; file riêng tư Cloudflare R2; email Brevo HTTPS API. Không đổi sang SQLite/Sequelize hay khôi phục Gmail SMTP theo ghi chú cũ.

## Luồng

- Menu Sáng tạo chỉ cho SP1/2/3/5: chọn SP → chọn mẫu/khung → chụp → chỉnh sửa → xem trước → giỏ.
- Từ Chi tiết SP1/2/3/5: upload → chuyển ảnh/đúng SP vào khu vực chỉnh Sáng tạo, không bắt chụp lại. Luồng camera không có nút upload trực tiếp; khi không dùng được camera dẫn về upload từ sản phẩm.
- SP4/6/7/8: upload riêng, bố cục cố định, sắp/căn/cắt/xem trước; không chữ/sticker/nền tự do. SP8 gồm 3 ảnh dải + 1 ảnh khung, hai thiết kế/file, một dòng giỏ.
- Đổi mẫu cùng SP được; đổi SP phải quay lại bước chọn với cảnh báo và lựa chọn lưu nháp.
- Không có Mua ngay. Thêm giỏ chưa ảnh không cần login. Thêm/cập nhật giỏ có ảnh (kể cả chưa đủ) cần login; lưu nháp và checkout cần login. Giữ ảnh/nội dung/bước sau login.
- Dòng thiếu ảnh/chưa hoàn thiện không chọn checkout được; chỉ đặt các dòng hợp lệ được chọn, giữ dòng khác trong giỏ. Backend kiểm tra lại file/ảnh/giá/voucher/phí/tổng.
- Chỉ VNPay Sandbox; bỏ COD. Bỏ Admin duyệt/yêu cầu sửa/duyệt lại thiết kế. Paid khóa bản đã mua; không sửa ảnh/thiết kế của bản đó.
- Thiết kế của tôi có Bản nháp/Đã đặt hàng; có Lưu bản nháp. Chuyển nhãn sau paid, giữ snapshot độc lập theo đơn. Sửa nháp không đổi bản đã mua.
- Tải ảnh thành phẩm chỉ sau paid và file sẵn sàng: bản hoàn chỉnh đã ghép/chỉnh; SP8 hai file, SP7 có QR.
- SP7 ba ảnh được làm trước đặt hàng; QR cấp khi tạo đơn thành công, giữ URL ổn định và ghép vào vùng cố định khi tạo file in. Paid mới mở tạo trang kỷ niệm bằng ảnh thêm và lời nhắn; không nhạc. Chưa tạo nội dung không cản sản xuất, trang đích báo chưa chia sẻ. Sửa nội dung trang không sửa ba ảnh sản phẩm.
- Hủy/thất bại giao dịch không tự hủy đơn. Thử lại cùng đơn sau kiểm tra trusted state. Yêu cầu hủy trước sản xuất do Admin xử lý; hủy đơn không tự đồng nghĩa đã hoàn tiền. Không tự đặt thêm thời hạn/phí hủy.
- Wishlist, Review/Rating thuộc scope. Khách chưa đăng nhập được thêm/bỏ yêu thích và lưu trên trình duyệt. Khách đã đăng nhập dùng danh sách của tài khoản. Review theo dòng đơn hoàn thành, đúng chủ, rating 1–5 và chống gửi trùng.

## Trách nhiệm

| Người | Phần chính hiện hành |
| --- | --- |
| Huy | QR/kỷ niệm SP7, Liên hệ, Azure SQL, cấu hình và triển khai/tích hợp |
| Quang | Tài khoản/quyền/lịch sử, Wishlist, Review/Rating, Giới thiệu; màn users/review Admin |
| Kim Anh | Danh sách/chi tiết SP và UI upload từ sản phẩm; màn sản phẩm Admin; không Trang chủ/Photobooth |
| Vanh | Toàn bộ Sáng tạo/Photobooth, thiết kế/phiên bản/xuất; engine bố cục/căn cắt cho upload riêng |
| Quyên | Giỏ/checkout/đơn, điểm gọi email xác nhận, màn đơn Admin |
| Yến | mssql/pool, file/R2, email/Brevo, điều phối Figma; không Review/Rating |
| Vũ Huy | VNPay/shipping, Kết quả thanh toán, Hướng dẫn/FAQ/chính sách và màn chuyên môn Admin |
| Cường | Khung Admin, Dashboard, voucher/khuyến mãi/tài nguyên/file phục vụ sản xuất |
| Trang chủ | **Chưa phân công, thực hiện sau**; vẫn giữ luồng/3.5.1, không giao ngầm Kim Anh |

Chủ module tự viết/thử script cấu trúc/seed/verify trên DB riêng; Huy rà/thứ tự/áp dụng Azure chung. Không tự tạo bảng từ build/start/request hoặc chạy lại baseline trên Azure. Kiểm thử 1366/768/390 px và đủ tải/rỗng/lỗi/thành công. Một task không bao gồm tự sửa PR GĐ2 chưa được giao.
