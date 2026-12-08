# Bản đồ file theo chức năng

Mỗi tệp có một trách nhiệm. Điểm vào cũ giữ vai trò kết nối; xử lý chuyển xuống thư mục chức năng.
Không gom đăng ký/đăng nhập hoặc tạo/sửa/hủy đơn vào một hàm `handle`/`execute` chung.
Không coi số lượng file hoặc chỗ giữ hàm là bằng chứng chức năng đã hoàn thành.

## Mở phần đang phụ trách

Nền triển khai do Huy phụ trách: [app.js](../../app.js) là điểm vào Vercel, [vercel.json](../../vercel.json) cấu hình dự án, [build-public.js](../../scripts/build-public.js) sinh `public/`, [deployment.test.js](../../backend/tests/deployment.test.js) kiểm tra phạm vi file công khai và đường API/quyền. Thành viên giữ vị trí nguồn hiện tại; `public/` là bản sinh tự động, không phải nơi nhận task mới. Xem [hướng dẫn triển khai](../trien-khai/vercel.md).

| Nhóm | Bản đồ file chi tiết | Vai trò |
| --- | --- | --- |
| `account` | [account](modules/account.md) | Backend/giao diện theo trách nhiệm ghi trong bảng |
| `admin` | [admin](modules/admin.md) | Backend/giao diện theo trách nhiệm ghi trong bảng |
| `assets` | [assets](modules/assets.md) | Backend/giao diện theo trách nhiệm ghi trong bảng |
| `auth` | [auth](modules/auth.md) | Backend/giao diện theo trách nhiệm ghi trong bảng |
| `cart` | [cart](modules/cart.md) | Backend/giao diện theo trách nhiệm ghi trong bảng |
| `cart-ui` | [cart-ui](modules/cart-ui.md) | Backend/giao diện theo trách nhiệm ghi trong bảng |
| `checkout` | [checkout](modules/checkout.md) | Backend/giao diện theo trách nhiệm ghi trong bảng |
| `designs` | [designs](modules/designs.md) | Backend/giao diện theo trách nhiệm ghi trong bảng |
| `memories` | [memories](modules/memories.md) | Backend/giao diện theo trách nhiệm ghi trong bảng |
| `memory` | [memory](modules/memory.md) | Backend/giao diện theo trách nhiệm ghi trong bảng |
| `order-history` | [order-history](modules/order-history.md) | Backend/giao diện theo trách nhiệm ghi trong bảng |
| `orders` | [orders](modules/orders.md) | Backend/giao diện theo trách nhiệm ghi trong bảng |
| `payment-result` | [payment-result](modules/payment-result.md) | Backend/giao diện theo trách nhiệm ghi trong bảng |
| `payments` | [payments](modules/payments.md) | Backend/giao diện theo trách nhiệm ghi trong bảng |
| `photobooth` | [photobooth](modules/photobooth.md) | Backend/giao diện theo trách nhiệm ghi trong bảng |
| `product-detail` | [product-detail](modules/product-detail.md) | Backend/giao diện theo trách nhiệm ghi trong bảng |
| `products` | [products](modules/products.md) | Backend/giao diện theo trách nhiệm ghi trong bảng |
| `reviews` | [reviews](modules/reviews.md) | Backend/giao diện theo trách nhiệm ghi trong bảng |
| `shared` | [shared](modules/shared.md) | Backend/giao diện theo trách nhiệm ghi trong bảng |
| `shipping` | [shipping](modules/shipping.md) | Backend/giao diện theo trách nhiệm ghi trong bảng |
| `studio` | [studio](modules/studio.md) | Backend/giao diện theo trách nhiệm ghi trong bảng |
| `uploads` | [uploads](modules/uploads.md) | Backend/giao diện theo trách nhiệm ghi trong bảng |
| `vouchers` | [vouchers](modules/vouchers.md) | Backend/giao diện theo trách nhiệm ghi trong bảng |

## Ví dụ khoanh vùng lỗi

| Hiện tượng | Bắt đầu kiểm tra | Điểm nối cần đối chiếu |
| --- | --- | --- |
| Một ô ảnh chọn/gỡ không đúng | `js/product-detail/photo-slot.js` | `photo-upload.js` và cấu hình sản phẩm |
| Gallery không đóng/trả focus | `js/product-detail/lightbox.js` | `gallery.js` |
| Dòng giỏ hiển thị sai | `js/cart/item-view.js` | `page-view.js`, dữ liệu dòng |
| Tăng/xóa không cập nhật tổng | `js/cart/events.js`, `commands.js` | `persistence.js`, `summary.js` và sự kiện cartUpdated |
| Hoàn tác trong Studio | `js/studio/history.js` | `state.js`, công cụ ảnh/chữ/lớp; chưa triển khai |
| Tổng đơn sai | `backend/src/services/orders/pricing.service.js` | sản phẩm, voucher, phí; chưa triển khai |
| File in sai phiên bản | `backend/src/services/designs/export.service.js` | versions, Admin/print-access và snapshot đơn |
| Callback VNPay lặp | `backend/src/services/payments/idempotency.service.js` | signature, vnpay-ipn và trạng thái đơn |
| Một màn hình Admin lỗi | `js/admin/<man-hinh>.js` | API chủ chức năng; không sửa toàn bộ Admin |

## Quy tắc các lớp

`routes` chọn operation cụ thể và kiểm tra quyền → controller của nhóm thao tác → service nghiệp vụ → model theo thực thể.
Validator cùng nhóm thao tác được hoàn thiện theo đặc tả trước khi gắn vào route; hiện vẫn chặn chưa triển khai.
`backend/src/{controllers,services,models,validators}/<module>.*.js` chỉ nối các tệp con để giữ đường dẫn bàn giao đã ghi.
Các alias như `order-pricing.service.js` trỏ tới một nguồn xử lý duy nhất, không giữ hai công thức.

Giao diện đang chạy dùng các script nhỏ `defer` theo thứ tự trong HTML, giữ API window để tương thích bản nền.
Các phần Studio/Admin/tài khoản/checkout mới dùng module ES tại thư mục chức năng; chưa tự bật lên website.
`js/pages/*.js` là điểm vào mỏng, không chứa toàn bộ xử lý một trang.

Mỗi module có bảng tệp, chủ phần việc và phần báo cáo ở các liên kết trên. Dữ liệu kiểm tra máy nằm trong
[backend-files.json](backend-files.json), [frontend-files.json](frontend-files.json), [thứ tự script](script-load-order.json).

Nền tảng: Yến chuẩn bị mã app/server, lớp kết nối `mssql`, pool và phụ trách storage; Huy thiết lập SQL Server, cấu hình kết nối thực tế và triển khai Vercel; Quang giữ xác thực/middleware quyền. Từ GĐ2, Huy điều phối cấu trúc CSDL, quan hệ và thứ tự script; mỗi chủ module tự viết/kiểm thử SQL của mình. Giữ nguyên đóng góp GĐ1. Xem [quy trình SQL](../../backend/database/migrations/README.md) và [trách nhiệm giao diện](../website-refinement.md).
[Sáu giai đoạn](../ke-hoach/6-giai-doan.md) · [GitHub/Báo cáo/Cả hai](../ban-giao/README.md).

Thành phần nhận diện/liên hệ dùng chung: `css/site-components.css`. Điểm nối CTA giỏ/Studio và phạm vi xem thử ảnh: [bàn giao giao diện](../trien-khai/storefront-handoff.md).
