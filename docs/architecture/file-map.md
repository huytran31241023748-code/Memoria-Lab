# Bản đồ file và nơi triển khai

## Nền tảng dùng chung

| Tệp/thư mục | Nội dung phải đặt tại đây | Chủ chính |
| --- | --- | --- |
| `backend/src/server.js` | Mở/đóng cổng và giải phóng tài nguyên | Yến |
| `backend/src/app.js`, `routes/index.js` | Lắp middleware, API và tài nguyên công khai | Yến |
| `backend/src/config/env.js`, `database.js` | Cấu hình và pool SQL Server | Yến |
| `backend/src/middlewares/auth.middleware.js`, `role.middleware.js` | Kiểm tra danh tính/quyền từ server | Quang |
| `backend/src/middlewares/error.middleware.js` | Phản hồi lỗi thống nhất, không lộ bí mật | Yến |
| `backend/database/` | SQL tạo bảng, seed và cập nhật theo thứ tự | Yến |
| `backend/storage/` | Vị trí runtime riêng tư, không public/commit | Yến/Huy |
| `js/core/api-client.js` | Gọi API cho các trang mới | Yến/Quyên |
| HTML gốc, `css/`, `js/`, `images/` hiện có | Kế thừa giao diện; chuyển API có kiểm tra tương thích | Chủ chức năng |

## Tệp theo chức năng

Mỗi hàng dưới có đủ năm tệp **đã tạo** trong `backend/src/`:
`routes/<module>.routes.js`, `controllers/<module>.controller.js`, `services/<module>.service.js`,
`models/<module>.model.js`, `validators/<module>.validator.js`.

Routes định tuyến/quyền; validator kiểm tra đầu vào; controller chỉ xử lý HTTP; service giữ nghiệp vụ;
model chỉ truy vấn SQL tham số hóa. Trong bộ khung service/model/validator nghiệp vụ còn báo chưa triển khai.

| Module | Chủ chính | Phần việc | Mốc dự kiến |
| --- | --- | --- | --- |
| `auth` | Quang | tài khoản và xác thực | 03–06/12 |
| `products` | Kim Anh | sản phẩm, lựa chọn và giá | 04–08/12 |
| `designs` | Vanh | thiết kế, phiên bản và xuất in | 04–08/12 |
| `cart` | Quyên | giỏ theo tài khoản | 04–08/12 |
| `orders` | Quyên | đặt hàng, bản lưu đơn và chuyển trạng thái | 05–08/12 |
| `memories` | Huy | QR và nội dung kỷ niệm được chia sẻ | 05–08/12 |
| `payments` | Vũ Huy | VNPay Sandbox, COD và đối soát | 04–08/12 |
| `shipping` | Vũ Huy | tính phí và vận chuyển | 04–08/12 |
| `vouchers` | Cường | kiểm tra và quản lý voucher | 04–08/12 |
| `uploads` | Yến | ảnh nguồn và quyền truy cập file | 04–08/12 |
| `assets` | Cường | mẫu, sticker, nền và phông chữ | 05–08/12 |
| `reviews` | Kim Anh | đánh giá sản phẩm hợp lệ | 06–08/12 |
| `admin` | Cường | ghép màn hình quản trị và Dashboard | 04–08/12 |

`health` là ví dụ chạy được xuyên route → controller → service → model (`SELECT 1` chỉ trên readiness).
Không sao chép server/config sang từng module. Khi chức năng lớn hơn, tách theo trách nhiệm thực tế
như `order-pricing.service.js`, `design-export.service.js`, `vnpay-signature.service.js` trong đúng lớp;
ghi bổ sung trong PR để chủ phần việc biết, không tạo file rỗng chỉ để tăng số lượng.

## Giao diện sẽ phát triển trong GĐ2–3

| Chức năng | Nơi mã giao diện mới | Người làm |
| --- | --- | --- |
| Tài khoản/khu vực cá nhân | `js/pages/auth.js`, `account.js` | Quang |
| Photobooth | `js/pages/photobooth.js` | Kim Anh |
| Studio | `js/pages/studio.js`; tách công cụ dưới `js/studio/` khi triển khai | Vanh |
| Checkout/theo dõi đơn | `js/pages/checkout.js`, `orders.js` | Quyên |
| QR/kỷ niệm | `js/pages/memory.js` | Huy |
| Kết quả thanh toán | `js/pages/payment-result.js` | Vũ Huy |
| Quản trị | `js/pages/admin.js`; tách màn hình dưới `js/admin/` khi triển khai | Cường và chủ màn hình |

Các tên ở bảng giao diện là **đường dẫn dự kiến**, chưa tạo màn hình giả. Chủ module tạo cùng HTML/CSS
khi thực hiện theo Figma và sitemap. Không đổi đường dẫn trang cũ khi chưa cập nhật các liên kết.

Các endpoint trong [danh mục API](../api/README.md) là điểm nối nền tảng; payload/SQL cuối được bàn trong GĐ1.

## Các phần nghiệp vụ tách riêng đã tạo chỗ triển khai

| Tệp trong `backend/src/services/` | Người | Trách nhiệm |
| --- | --- | --- |
| `email.service.js` | Yến | gửi email dùng chung, không báo đã gửi khi SMTP chưa hoạt động; hiện báo chưa triển khai |
| `order-pricing.service.js` | Quyên | tính tổng tại server từ giá, phụ kiện, voucher và phí; hiện báo chưa triển khai |
| `order-state.service.js` | Quyên | kiểm tra quyền/điều kiện và chuyển trạng thái đơn; hiện báo chưa triển khai |
| `design-export.service.js` | Vanh | xuất đúng PNG và phiên bản được duyệt; hiện báo chưa triển khai |
| `design-version.service.js` | Vanh | lưu phiên bản độc lập với bản được đặt/duyệt; hiện báo chưa triển khai |
| `vnpay.service.js` | Vũ Huy | xác thực chữ ký, mã đơn, số tiền và chống callback lặp; hiện báo chưa triển khai |
| `cod.service.js` | Vũ Huy | ghi nhận thu COD theo quyền và điều kiện; hiện báo chưa triển khai |
| `shipping-quote.service.js` | Vũ Huy | tính phí từ bảng được nhóm duyệt; hiện báo chưa triển khai |
| `voucher-rules.service.js` | Cường | kiểm tra điều kiện và lượt dùng voucher; hiện báo chưa triển khai |
| `dashboard.service.js` | Cường | thống kê theo trạng thái và phân biệt Sandbox/tiền thu; hiện báo chưa triển khai |

Yến giữ cấu hình email ở `backend/src/config/email.js`; Quang và Quyên gọi cùng tiện ích. Không tạo ba SMTP client riêng.
