# Bàn giao Admin Sản phẩm

## Cách chạy

1. Huy chọn đúng database hiện có trong SSMS, chạy [014-admin-product-catalog.sql](../../backend/database/migrations/014-admin-product-catalog.sql) rồi chạy [script kiểm tra chỉ đọc](../../backend/database/migrations/014-admin-product-catalog-verify.sql).
2. Backend dùng cấu hình SQL Server, phiên Admin và `APP_BASE_URL` hiện có. Tài khoản ứng dụng cần quyền đọc `products`, `product_images`, `product_components`, `orders` và `order_items`. Để lưu thay đổi, cần quyền thêm và cập nhật `products`, cùng quyền thêm, cập nhật hoặc xóa dòng ảnh và thành phần khi quản trị viên thay đổi cấu hình. Migration dùng tài khoản quản trị và không cấp thêm quyền.
3. Phần tải ảnh dùng cấu hình R2 trong `backend/.env.example`. Quyền hiện có cần cho phép ghi và đọc đối tượng dưới tiền tố `catalog/products/`. Để chạy riêng trên máy, dùng `npm.cmd ci` rồi `npm.cmd start` ở thư mục gốc. Đăng nhập Admin và mở `/admin.html#products`.

## Giao diện đã nối

- Danh sách desktop và thẻ mobile có tìm theo tên hoặc mã, lọc danh mục, trạng thái và QR, sắp xếp, phân trang, tạo bản nháp và mốc cập nhật. Có trạng thái đang tải, rỗng, không có kết quả và lỗi.
- Icon mắt mở xem nhanh có bộ ảnh, nút xem chi tiết, chỉnh sửa và trạng thái thiếu ảnh hoặc lỗi tải. Icon bút mở đúng mã sản phẩm ở `#products/<id>/edit`. Bấm tên sản phẩm để mở `#products/<id>`.
- Admin chỉnh tên, danh mục, giá, mô tả, trạng thái và tối đa 5 ảnh. API lưu theo mốc phiên bản để tránh ghi đè thay đổi của Admin khác. Ảnh tải từ máy đi qua R2 và được kiểm tra loại cũng như kích thước. Có thể dùng ảnh trong thư mục `images` hoặc URL HTTPS.
- Sản phẩm mới lưu ở trạng thái bản nháp. SP1–SP8 giữ quy cách Studio gồm bố cục, số ảnh và QR. Bản nháp ngoài luồng Studio có thể thêm, sửa và bỏ thành phần. Mở bán cần luồng đặt hàng tương ứng.
- Ngừng kinh doanh ẩn sản phẩm khỏi cửa hàng. Xóa sản phẩm đưa vào bộ lọc **Đã xóa** sau xác nhận, giữ liên kết với đơn cũ. Mở chi tiết từ bộ lọc này để khôi phục về trạng thái chưa mở bán.

## Điểm nối của Cường

`GET /api/admin/products/summary?from=2026-12-01&to=2026-12-12` dùng phiên Admin hiện có và trả dữ liệu từ SQL. `from` và `to` là ngày UTC, bao gồm cả ngày `to`. API trả `to_exclusive` để Dashboard biết mốc trên của khoảng thực tế. Mặc định là 30 ngày gần nhất tính cả hôm nay.

| Trường | Gắn vào Dashboard |
| --- | --- |
| `data.catalog.total` | Tổng sản phẩm trong danh mục hiện tại |
| `data.catalog.active` | Sản phẩm đang kinh doanh |
| `data.catalog.hidden` | Sản phẩm chưa mở bán, gồm bản nháp và sản phẩm ngừng kinh doanh |
| `data.top_products` | Tối đa 10 sản phẩm xếp theo số lượng đặt, mỗi dòng có `product_id`, `name`, `ordered_quantity` |

Ba số đếm danh mục là trạng thái hiện tại và loại mục **Đã xóa**. Xếp hạng lấy `order_items.quantity` từ đơn có `orders.created_at` trong kỳ và loại đơn đã hủy. Đơn lịch sử vẫn được tính dù sản phẩm hiện tại đã ngừng bán hoặc đã xóa khỏi danh mục. Kỳ không có đơn trả `top_products: []`.

```js
import { apiRequest } from "../core/api-client.js";

const period = new URLSearchParams({ from: selectedFrom, to: selectedTo });
const { data } = await apiRequest("admin/products/summary?" + period, {
  cache: "no-store",
});
// Gắn data.catalog và data.top_products vào các thẻ của Dashboard.
```

Cường nhận hợp đồng ở trên để gắn số liệu vào Dashboard. Phần màn sản phẩm, kiểm tra quyền, truy vấn và tính số liệu đã nằm trên nhánh.

## Kiểm tra

- `npm.cmd run check`, `npm.cmd run build`, `npm.cmd test`.
- Đã thử giao diện ở 1366, 390 và 320 px với SQL local. Luồng thêm, sửa, chống tạo trùng, chống ghi đè, lưu ảnh theo thứ tự và xóa hoặc khôi phục được kiểm tra trên database thử. Dữ liệu dùng trong các giao dịch kiểm thử được hoàn tác.
- Chưa áp dụng migration trên Azure và chưa thử tải ảnh lên kho R2 dùng chung. Bản chạy local để duyệt giao diện chỉ đọc.
