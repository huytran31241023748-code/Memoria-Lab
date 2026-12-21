# Memoria Lab

**Website thương mại điện tử sản phẩm lưu niệm cá nhân hóa**

Đồ án học phần Phát triển ứng dụng thương mại điện tử. Memoria Lab cho phép khách biến ảnh cá nhân thành dải ảnh, postcard, thiệp, khung ảnh hoặc scrapbook đặt in. Website kết nối quy trình chọn sản phẩm, thiết kế, đặt hàng, thanh toán thử và bàn giao thành phẩm trong cùng một hệ thống.

[Trải nghiệm website](https://memorialab.vercel.app/) · [Xem danh mục sản phẩm](https://memorialab.vercel.app/products.html) · [Hướng dẫn cài đặt trên máy mới](docs/SETUP_GUIDE.md)

## Mục tiêu và thành viên

Nhóm 4 phát triển Memoria Lab cho học phần Phát triển ứng dụng thương mại điện tử. Mục tiêu là cho phép khách tự thiết kế sản phẩm từ ảnh cá nhân, đặt in và theo dõi đơn trên cùng một website. [Xem tám thành viên, vai trò và bảng phân công](docs/bao-cao/README.md).

## Chức năng chính

| Khu vực | Nội dung |
| --- | --- |
| Cửa hàng | Tìm kiếm, lọc, sắp xếp và xem chi tiết sản phẩm. Hiển thị lựa chọn cá nhân hóa, đánh giá và giá khuyến mãi. Trang chủ gợi ý sản phẩm dựa trên tương tác và đơn đã thanh toán, có danh sách dự phòng khi dữ liệu chưa đủ. |
| Web Photobooth và Custom Studio | Chọn mẫu, chụp ảnh bằng camera hoặc tải ảnh từ trang sản phẩm theo từng luồng. Căn ảnh, chỉnh thiết kế, xem trước, lưu bản nháp và chọn số bản in. |
| Giỏ hàng và thanh toán | Mỗi thiết kế khác nhau giữ một dòng giỏ riêng. Khách chọn dòng đủ điều kiện, nhập địa chỉ, áp dụng voucher và thanh toán qua VNPay Sandbox. |
| Khu vực khách hàng | Đăng ký bằng email có OTP khi bật, đăng nhập bằng Google, quản lý hồ sơ, địa chỉ, yêu thích và bản nháp. Khách có thể hủy liên kết Google hoặc yêu cầu xóa tài khoản bằng OTP khi đủ điều kiện. Xem đơn, tiếp tục thanh toán trên đơn đủ điều kiện và tải thành phẩm khi sẵn sàng. |
| Trang kỷ niệm QR | Với SP7, khách đã thanh toán có thể tạo nội dung ảnh và lời nhắn, bật hoặc tắt chia sẻ. Người nhận quét QR trên thành phẩm để mở nội dung được chia sẻ. |
| Quản trị | Quản lý sản phẩm, danh mục, khuyến mãi, voucher, khách hàng, đánh giá và tài nguyên Studio. Theo dõi đơn hàng, thanh toán, vận chuyển và tải tệp phục vụ sản xuất. |

## Danh mục và quy cách cá nhân hóa

| Mã | Sản phẩm | Luồng thiết kế |
| --- | --- | --- |
| SP1 | Photostrip 1×3 – Hàn Quốc | Sáng tạo hoặc tải ảnh từ trang sản phẩm vào Studio |
| SP2 | Photostrip 1×4 – Vintage | Sáng tạo hoặc tải ảnh từ trang sản phẩm vào Studio |
| SP3 | Postcard 2×2 – Y2K | Sáng tạo hoặc tải ảnh từ trang sản phẩm vào Studio |
| SP4 | Khung tranh Desktop Custom | Tải 1 ảnh vào bố cục cố định |
| SP5 | Thiệp kỷ niệm cá nhân hóa | Sáng tạo hoặc tải ảnh từ trang sản phẩm vào Studio |
| SP6 | Scrapbook để bàn | Tải 3 ảnh vào mẫu A5 một mặt kèm đế trưng bày |
| SP7 | Dải ảnh + QR Digital Keepsake | Tải 3 ảnh cho dải ảnh. Sau thanh toán có thể tạo trang kỷ niệm riêng |
| SP8 | Set quà combo Photostrip + Frame | Tải ảnh cho hai thành phần. Một dòng hàng, hai tệp thành phẩm |

## Luồng trải nghiệm gợi ý

1. Mở trang **Sản phẩm**, chọn một mẫu Photostrip rồi dùng **Sáng tạo** để chụp ảnh hoặc tải ảnh từ trang chi tiết.
2. Căn ảnh, xem trước mẫu in, chọn số bản và đưa vào giỏ. Có thể lưu bản nháp để mở lại từ tài khoản.
3. Tại giỏ hàng, chọn dòng đã đủ ảnh rồi vào checkout. Chọn tỉnh/thành và phường/xã, áp dụng voucher nếu đủ điều kiện và kiểm tra tổng tiền.
4. Thanh toán qua VNPay Sandbox và kiểm tra lại trong **Chi tiết đơn hàng**. Thành phẩm có thể tải khi đã sẵn sàng.
5. Nếu dùng SP7, mở thao tác tạo hoặc quản lý trang kỷ niệm từ đơn đã thanh toán. Lưu nội dung, bật chia sẻ và quét QR để kiểm tra trang người nhận.

## Kiến trúc và công nghệ

| Thành phần | Công nghệ và vai trò |
| --- | --- |
| Giao diện | HTML, CSS và JavaScript. Konva.js phục vụ canvas thiết kế. Vercel xuất bản giao diện và chuyển tiếp các yêu cầu `/api/*`. |
| Backend | Node.js 24 và Express trên Render. Backend kiểm tra phiên, quyền truy cập, giá, voucher, phí giao hàng và kết quả VNPay Sandbox. |
| Cơ sở dữ liệu | SQL Server trên Azure SQL, kết nối qua `mssql`. Tệp khởi tạo, seed và migration nằm trong `backend/database/`. |
| Tệp và email | Cloudflare R2 lưu ảnh và thành phẩm cần kiểm soát quyền. Brevo gửi email giao dịch và OTP. Google OAuth hỗ trợ đăng ký, đăng nhập và liên kết tài khoản khách hàng. |

Website dùng VNPay Sandbox cho giao dịch thử. Phiên bản thiết kế đã thanh toán được lưu theo dòng đơn để xử lý và xuất đúng thành phẩm. Liên kết QR công khai chỉ cấp quyền xem nội dung kỷ niệm mà khách đã bật chia sẻ.

## Chạy nhanh trên máy đã có môi trường

Cần Git, Node.js 24.x và SQL Server nếu thử các chức năng có dữ liệu. Chạy các lệnh sau tại thư mục gốc:

```powershell
git clone https://github.com/huytran31241023748-code/Memoria-Lab.git
Set-Location Memoria-Lab
npm.cmd ci
Copy-Item backend/.env.example backend/.env
```

Tạo database thử riêng. Chạy `create-tables.sql`, `verify-schema.sql`, `seed.sql` và các migration theo thứ tự trong Setup Guide. Điền tên database, SQL Login, mật khẩu, `SESSION_SECRET` và `APP_BASE_URL=http://localhost:3000` trong `backend/.env`. Sau đó chạy:

```powershell
npm.cmd run db:check
npm.cmd start
```

Mở [http://localhost:3000](http://localhost:3000/). Kiểm tra [API health](http://localhost:3000/api/health) và [API readiness](http://localhost:3000/api/ready). Các luồng tải ảnh, gửi email, Google và thanh toán cần cấu hình dịch vụ thử tương ứng. [Setup Guide — Cài đặt, thứ tự SQL và tài khoản demo](docs/SETUP_GUIDE.md).

## Kiểm tra và hồ sơ bàn giao

Bản cài thử từ kho mã nguồn đã được kiểm tra trên Node.js 24 và SQL Server local mới. Các bước đã xác minh gồm cài thư viện, build, nạp dữ liệu, đọc danh mục tám sản phẩm, đăng nhập bằng tài khoản thử và mở giỏ. Kết quả kiểm thử theo từng môi trường được lưu trong hồ sơ nhóm.

| Nội dung | Tài liệu |
| --- | --- |
| Hướng dẫn người dùng | [Luồng trải nghiệm và đặt in](#luồng-trải-nghiệm-gợi-ý) · [Hướng dẫn và FAQ trên website](https://memorialab.vercel.app/help.html) |
| Tài liệu thiết kế | [Giao diện và Figma](docs/ui-design.md) · [ERD và thiết kế dữ liệu](docs/database/erd-doi-chieu.md) · [Yêu cầu hiện hành](REQUIREMENTS.md) |
| Tài liệu nhà phát triển | [Setup Guide](docs/SETUP_GUIDE.md) · [API](docs/api/README.md) · [Luồng nghiệp vụ](docs/business-workflow.md) · [Bản đồ mã nguồn](docs/architecture/file-map.md) |
| Kiểm thử và triển khai | [Hồ sơ kiểm thử](docs/kiem-thu/) · [Nhật ký triển khai](docs/trien-khai/phien-ban.md) · [Change Log](CHANGELOG.md) |
| Đóng góp và sử dụng AI | [Quy trình đóng góp](CONTRIBUTING.md) · [AI Agent](AGENTS.md) · [AI Usage Log](AI_USAGE_LOG.md) · [Khai báo ảnh sử dụng AI](docs/ai-generated-images.md) |

[Mục lục tài liệu dự án](docs/README.md)
