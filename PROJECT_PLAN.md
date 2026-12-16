# Kế hoạch và phân công dự án Memoria Lab

Đề tài **Memoria Lab – Website thương mại điện tử sản phẩm lưu niệm cá nhân hóa**, học phần Phát triển ứng dụng thương mại điện tử, Nhóm 4.

[Yêu cầu hiện hành](REQUIREMENTS.md) · [Thay đổi phạm vi](CHANGELOG.md) · [Quyết định kỹ thuật](docs/quyet-dinh-ky-thuat.md) · [Hồ sơ bàn giao](docs/ban-giao/README.md) · [Tài liệu triển khai](docs/trien-khai/vercel.md)

## Bảng phân công cuối kỳ

Số mục lấy theo báo cáo Word `Nhom04.docx` ngày 16/12/2026. Thành viên được ghi ở mỗi mục chịu trách nhiệm tổng hợp nội dung và minh chứng. Số mục cha bao gồm các mục con. Khi một mục tổng hợp nhiều chức năng, từng người bàn giao kết quả phần mình phụ trách cho người tổng hợp.

| STT | Thành viên | Vai trò | Trang và công việc phụ trách | Mục báo cáo |
| --- | --- | --- | --- | --- |
| 1 | Trần Lâm Huy (Nhóm trưởng) | PM, Tech Lead | Liên hệ, Trang kỷ niệm QR. Điều phối tiến độ, review PR, tích hợp, triển khai và bàn giao. Kiểm thử quyền truy cập QR, luồng SP7 và tình huống lỗi dịch vụ. | Chương 1. Tổng quan đề tài – 1.2, 1.4.<br>Chương 2. Phân tích hệ thống – 2.4.4, 2.6.6.<br>Chương 3. Phát triển hệ thống – 3.3.1, 3.3.5, 3.3.6, 3.3.7, 3.5.6, 3.7.3, 3.11.<br>Chương 4. Bảo mật và kiểm thử hệ thống – 4.1.5, 4.3.5, 4.4.7, 4.4.9, 4.6.<br>Chương 5. Kết luận và hướng phát triển – 5.1, 5.3. |
| 2 | Nguyễn Hoàng Kim Anh | BA, Full-stack Developer | Danh sách sản phẩm và chi tiết tám sản phẩm. Chuẩn hóa quy cách, phát triển thành phần giao diện dùng chung và quản lý danh mục, sản phẩm, biến thể, giá. Kiểm thử các trang sản phẩm. | Chương 1. Tổng quan đề tài – 1.1.<br>Chương 2. Phân tích hệ thống – 2.1, 2.3.1, 2.6.1.<br>Chương 3. Phát triển hệ thống – 3.4, 3.5.2, 3.5.3, 3.5.4, 3.10.3.<br>Chương 4. Bảo mật và kiểm thử hệ thống – 4.3.2. |
| 3 | Vương Thị Anh | UI/UX Designer, Full-stack Developer | Sáng tạo, Web Photobooth, Custom Studio, Xem trước & Đặt in. Thiết kế Figma khu vực Sáng tạo. Kiểm thử chụp ảnh, chỉnh sửa và mở lại bản nháp. | Chương 2. Phân tích hệ thống – 2.6.2, 2.6.4.<br>Chương 3. Phát triển hệ thống – 3.7.1, 3.7.2.<br>Chương 4. Bảo mật và kiểm thử hệ thống – 4.3.4, 4.4.3. |
| 4 | Lâm Phú Cường | Full-stack Developer | Admin, gồm khung quản trị, Dashboard, voucher, template, tài nguyên thiết kế và thành phẩm. Tổng hợp kiểm thử quản trị, kiểm tra bàn giao sản xuất và đối chiếu dữ liệu giữa các giao diện với SQL Server. | Chương 2. Phân tích hệ thống – 2.6.7.<br>Chương 3. Phát triển hệ thống – 3.9.4, 3.10.1, 3.10.2, 3.10.4, 3.10.6, 3.10.8.<br>Chương 4. Bảo mật và kiểm thử hệ thống – 4.3.9, 4.4.2, 4.4.8.<br>Chương 5. Kết luận và hướng phát triển – 5.4. |
| 5 | Vũ Trọng Huy | Back-end Developer | Hướng dẫn, FAQ và chính sách. Tích hợp VNPay, xử lý thời hạn thanh toán, phí và theo dõi vận chuyển. Kiểm thử thanh toán và hủy đơn, tổng hợp kiểm thử phí vận chuyển, voucher và email. | Chương 1. Tổng quan đề tài – 1.5.<br>Chương 2. Phân tích hệ thống – 2.6.5.<br>Chương 3. Phát triển hệ thống – 3.5.7, 3.9.1, 3.9.2, 3.9.3.<br>Chương 4. Bảo mật và kiểm thử hệ thống – 4.1.6, 4.3.7, 4.3.8, 4.4.4. |
| 6 | Phạm Đình Quang | QA, Full-stack Developer | Giới thiệu, xác thực, hồ sơ, sổ địa chỉ, Thiết kế của tôi, Wishlist, quản lý khách hàng và đánh giá trong Admin. Phụ trách kế hoạch kiểm thử, kiểm tra phân quyền, tài khoản và tiếp tục thao tác sau đăng nhập. | Chương 1. Tổng quan đề tài – 1.3.<br>Chương 2. Phân tích hệ thống – 2.4.2, 2.5.1, 2.5.2, 2.5.3, 2.5.5.<br>Chương 3. Phát triển hệ thống – 3.5.5, 3.6, 3.10.5.<br>Chương 4. Bảo mật và kiểm thử hệ thống – 4.1.1, 4.1.2, 4.1.8, 4.2, 4.3.3, 4.4.5.<br>Chương 5. Kết luận và hướng phát triển – 5.2. |
| 7 | Nguyễn Ngọc Thúy Quyên | UI/UX Designer, Full-stack Developer | Giỏ hàng, checkout, kết quả đặt hàng, danh sách và chi tiết đơn phía khách hàng và Admin. Thiết kế Figma trang công khai, tài khoản và luồng mua hàng. Kiểm thử đặt hàng, thao tác lặp, responsive và tương tác. | Chương 2. Phân tích hệ thống – 2.3.2, 2.3.3, 2.4.1, 2.5.4, 2.6.3.<br>Chương 3. Phát triển hệ thống – 3.7.4, 3.8, 3.10.7.<br>Chương 4. Bảo mật và kiểm thử hệ thống – 4.3.6, 4.4.1, 4.4.6, 4.5.2, 4.5.3. |
| 8 | Vũ Hà Phi Yến | UI/UX Designer, Back-end Developer | Trang chủ. Thiết kế Figma nhận diện, thành phần dùng chung và khu vực Admin, tổng hợp phần thiết kế. Phụ trách lớp kết nối và truy cập dữ liệu, lưu tệp, dịch vụ Brevo. Tổng hợp kiểm thử trang chủ và các trang thông tin, đối chiếu giao diện và kiểm tra lưu giữ, khôi phục dữ liệu. | Chương 2. Phân tích hệ thống – 2.2, 2.3.4, 2.4.3, 2.7.<br>Chương 3. Phát triển hệ thống – 3.1, 3.2, 3.3.2, 3.3.3, 3.3.4, 3.5.1, 3.9.5.<br>Chương 4. Bảo mật và kiểm thử hệ thống – 4.1.3, 4.1.4, 4.1.7, 4.3.1, 4.5.1, 4.5.4, 4.5.5. |

### Minh chứng và bàn giao

- [Lịch sử commit](https://github.com/huytran31241023748-code/Memoria-Lab/commits/main/) và [danh sách pull request](https://github.com/huytran31241023748-code/Memoria-Lab/pulls?q=is%3Apr).
- [Bảng phân công và minh chứng đóng góp của nhóm](https://docs.google.com/spreadsheets/d/1eJ1J088PnPgRg2XK-QkzYYVgHOOGAT-d/edit?gid=1128739764).
- [Hồ sơ kiểm thử](docs/kiem-thu/) và [nhật ký sử dụng AI theo thành viên](AI_USAGE_LOG.md).

## Kế hoạch theo giai đoạn

[Kế hoạch sáu giai đoạn từ ngày 02 đến 13/12](docs/ke-hoach/6-giai-doan.md) lưu đầu việc, đầu ra kỹ thuật và thời hạn của từng đợt. Xem thêm [hướng dẫn Giai đoạn 1](docs/giai-doan-1/README.md), [phân công giao diện và hiệu ứng](docs/website-refinement.md) và [kế hoạch trước ngày 02/12](docs/lich-su/PROJECT_PLAN.md-truoc-02-12.md).

Trần Lâm Huy phụ trách môi trường triển khai và cấu hình kết nối thực tế. Vũ Hà Phi Yến phụ trách mã kết nối `mssql`, pool và lớp truy cập dữ liệu. Thành viên phụ trách từng module chuẩn bị các thay đổi SQL và cách kiểm tra tương ứng. Thông tin triển khai hiện hành được ghi trong [tài liệu triển khai](docs/trien-khai/vercel.md).
