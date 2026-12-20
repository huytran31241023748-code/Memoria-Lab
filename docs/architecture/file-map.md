# Bản đồ file theo chức năng

> Bản đồ phân công theo thời điểm lập tài liệu. Kiểm tra file thực trên nhánh đang làm và đối chiếu với [đặc tả hiện hành](../../REQUIREMENTS.md), [API](../api/README.md) và [bàn giao](../ban-giao/README.md) trước khi dùng nhãn tiến độ.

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
| Hoàn tác trong Studio | `js/studio/history.js` | `state.js`, `canvas.js`, `page.js`; giới hạn 20 bước |
| Tổng đơn sai | `backend/src/services/orders/pricing.service.js` | sản phẩm, voucher, phí; chưa triển khai |
| File in sai phiên bản/đơn | `backend/src/services/designs/export.service.js` | `version.model.js` tham chiếu order; export chỉ gắn file vào version draft chưa có order |
| Callback VNPay lặp | `backend/src/services/payments/idempotency.service.js` | signature, vnpay-ipn và trạng thái đơn |
| Một màn hình Admin lỗi | `js/admin/<man-hinh>.js` | API chủ chức năng; không sửa toàn bộ Admin |

## Dọn API duyệt thiết kế cũ

Đã loại bỏ sáu file khung `admin/design-approval.*` và `orders/revisions.*`, các import tương thích và operation trong module-manifest. Đơn thanh toán thành công đi thẳng tới `approved` (Chờ sản xuất); giữ schema và các mã lịch sử. Bản đồ JSON và danh mục bàn giao không còn trỏ các file đã xóa. Xem [hợp đồng API](../api/README.md#loại-bỏ-api-duyệt-thiết-kế-lỗi-thời).

## Quy tắc các lớp

`routes` chọn operation cụ thể và kiểm tra quyền → controller của nhóm thao tác → service nghiệp vụ → model theo thực thể.
Validator cùng nhóm thao tác được hoàn thiện theo đặc tả trước khi gắn vào route; hiện vẫn chặn chưa triển khai.
`backend/src/{controllers,services,models,validators}/<module>.*.js` chỉ nối các tệp con để giữ đường dẫn bàn giao đã ghi.
Các alias như `order-pricing.service.js` trỏ tới một nguồn xử lý duy nhất, không giữ hai công thức.

Giao diện nền dùng các script nhỏ `defer` theo thứ tự trong HTML, giữ API window để tương thích bản nền.
Studio dùng module ES tại `js/studio/` và được nối từ `studio.html`; các module mới khác chỉ hoạt động khi có HTML điểm vào tương ứng.
`js/pages/*.js` là điểm vào mỏng, không chứa toàn bộ xử lý một trang.

Studio: [studio.html](../../studio.html), [css/studio.css](../../css/studio.css),
[js/studio/page.js](../../js/studio/page.js) điều phối chọn SP1/SP2/SP3/SP5, giao diện và API,
[js/studio/state.js](../../js/studio/state.js) ánh xạ khổ, số khung và template theo sản phẩm,
[js/studio/canvas.js](../../js/studio/canvas.js) dựng Stage/Transformer,
[js/studio/persistence.js](../../js/studio/persistence.js) nối `/api/designs`,
[js/studio/export.js](../../js/studio/export.js) đóng băng preview/PNG in cùng trạng thái canvas,
[js/studio/images.js](../../js/studio/images.js) dùng upload 2 pha `/api/uploads` cho ảnh nguồn và PNG output,
[js/studio/sticker-catalog.js](../../js/studio/sticker-catalog.js) cung cấp 24 sticker SVG an toàn CORS.

Mỗi module có bảng tệp, chủ phần việc và phần báo cáo ở các liên kết trên. Dữ liệu kiểm tra máy nằm trong
[backend-files.json](backend-files.json), [frontend-files.json](frontend-files.json), [thứ tự script](script-load-order.json).

Nền tảng: Yến chuẩn bị mã app/server, lớp kết nối `mssql`, pool và phụ trách storage; Huy thiết lập SQL Server, cấu hình kết nối thực tế và triển khai Vercel; Quang giữ xác thực/middleware quyền. Từ GĐ2, Huy điều phối cấu trúc CSDL, quan hệ và thứ tự script; mỗi chủ module tự viết/kiểm thử SQL của mình. Giữ nguyên đóng góp GĐ1. Xem [quy trình SQL](../../backend/database/migrations/README.md) và [trách nhiệm giao diện](../website-refinement.md).
[Sáu giai đoạn](../ke-hoach/6-giai-doan.md) · [GitHub/Báo cáo/Cả hai](../ban-giao/README.md).
