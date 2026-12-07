# Quy ước dự án cuối kỳ

## Công nghệ và phạm vi đã xác nhận

HTML/CSS/JavaScript, Node.js/Express, SQL Server qua `mssql`; SSMS là công cụ quản trị; Konva.js cho Studio; Vercel cho ứng dụng. [Quyết định và điểm nối](quyet-dinh-ky-thuat.md) là bổ sung hiện hành; không sửa đè tệp bàn giao đã hoàn thành. Không chuyển sang ASP.NET hoặc SQLite.
Giữ repository và giao diện hiện có. Tám mã sản phẩm 1–8; sản phẩm 1 không QR, sản phẩm 7 có QR trong bản đầu;
Scrapbook A5 một mặt kèm đế; combo có hai thiết kế 5×15 và 10×15 cm. VNPay Sandbox và COD gồm hàng cá nhân hóa.
Không tự thêm video, blog, wishlist, chatbot hoặc tích điểm vào phạm vi bắt buộc.

## Chủ phần việc và tệp dùng chung

| Người | Chịu trách nhiệm chính | Phối hợp |
| --- | --- | --- |
| Huy | QR, trực tiếp triển khai Vercel/thiết lập và kết nối SQL Server, cấu trúc CSDL/thứ tự script | Chủ module tự làm SQL; Huy kiểm soát quan hệ và phiên bản chung |
| Quang | Tài khoản, quyền, kế hoạch kiểm thử; code trang giới thiệu từ GĐ3 | Bàn code/bằng chứng giới thiệu cho Kim Anh viết 3.5.5 |
| Kim Anh | Dữ liệu/giá sản phẩm, trang cửa hàng, Photobooth, review | Vanh nhận ảnh; Quyên nhận sản phẩm/giá |
| Quyên | Giỏ, tổng tiền, đơn, email xác nhận và Figma mua sắm | Nhận giá/voucher/phí/thiết kế, không tạo bản sao nghiệp vụ |
| Vanh | Dữ liệu thiết kế, Studio, phiên bản, xuất PNG và Figma sáng tạo | Kim Anh, Quyên, Cường, Huy |
| Yến | Nền backend, mã lớp kết nối mssql/pool, metadata/quyền file, email dùng chung và điều phối Figma | Bàn giao SQL/ERD đã có cho Huy; giữ nguyên đóng góp GĐ1 |
| Vũ Huy | VNPay, COD, phí/giao hàng, kết quả thanh toán; code liên hệ/hướng dẫn từ GĐ3 | Bàn bằng chứng trang thông tin cho Kim Anh viết 3.5.6–3.5.7; không tự tính tổng đơn khác |
| Cường | Voucher, tài nguyên Studio, khung Admin/Dashboard | Ghép màn hình của chủ chức năng; không viết lại nghiệp vụ của họ |

## Cách lưu và trao đổi dữ liệu

- Mỗi đặc tả trường có tên, nghĩa, kiểu, bắt buộc, kiểm tra và ví dụ; mỗi trạng thái có quyền/điều kiện chuyển.
- Từ GĐ2, Huy chốt cấu trúc SQL và thứ tự script; chủ module tự viết/kiểm thử thay đổi của mình. Yến chuẩn bị mã lớp kết nối chung; Huy thiết lập SQL Server và cấu hình kết nối thực tế. Thay đổi phá vỡ hợp đồng phải cập nhật người gọi, dữ liệu thử và tài liệu; xem [quy trình SQL](../backend/database/migrations/README.md).
- Backend tính lại tiền; đơn giữ bản lưu riêng của giá/địa chỉ/thiết kế. Sửa giỏ không sửa đơn cũ.
- Trạng thái đơn, duyệt thiết kế, thanh toán và vận chuyển là các nhóm riêng.
- COD chưa thu vẫn có thể sản xuất sau duyệt; VNPay cần kết quả hợp lệ. In đúng phiên bản được duyệt.
- QR chỉ chia sẻ nội dung cho phép; không cấp quyền xem ảnh nguồn, địa chỉ hoặc thanh toán.
- Không tự đặt giá, phí, hạn lưu, giới hạn ảnh, chính sách hủy/hoàn hoặc điều kiện voucher còn mở.

## Đầu ra và báo cáo

Mỗi nhiệm vụ ghi rõ GitHub, Báo cáo hoặc Cả hai, theo [quy định bàn giao](ban-giao/README.md).
Mẫu đã tạo chưa được xem là đặc tả hoàn chỉnh; chương trình chạy chưa được xem là chức năng được nghiệm thu.
Không ghi kết quả kiểm thử hoặc tiến độ thành viên khi chưa có chứng cứ.

## Chia nhỏ theo trách nhiệm

Xem [bản đồ từng file](architecture/file-map.md). Điểm nối module/trang chỉ lắp các phần; xử lý nằm trong thư mục con theo chức năng. Giao diện sản phẩm/giỏ hiện có đã được tách thật; Studio/Admin và nghiệp vụ mới vẫn cần triển khai theo phân công. Mỗi đầu việc tiếp tục phân biệt GitHub, Báo cáo và Cả hai.
