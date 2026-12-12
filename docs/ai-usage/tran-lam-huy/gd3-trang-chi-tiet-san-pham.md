# Bàn giao trang chi tiết sản phẩm

| Mục | Nội dung |
| --- | --- |
| Sản phẩm bàn giao | Giao diện và thao tác mua hàng của 8 trang chi tiết, dùng chung `product-detail.html?id=1` đến `id=8`. |
| Phiên bản | Nhánh local `feature/product-detail-refinement` đối chiếu trên main `2dffdac`. Bản ghép local dùng màn Studio của Vanh tại PR #53, commit `d0d25e6`. |
| Người nhận | Huy duyệt giao diện và tích hợp. Vanh nhận điểm nối tải ảnh trong Studio. Kim Anh đối chiếu quy cách, tùy chọn và phụ thu của sản phẩm. |
| Đầu vào | API chi tiết và danh mục sản phẩm sẵn có, lựa chọn và phụ thu từ API, ảnh sản phẩm và tài nguyên Giáng sinh trong repo. |
| Trạng thái | Hoàn tất giao diện chi tiết. Chờ ghép màn tải ảnh của Studio vào bản triển khai chung và kiểm thử luồng lưu thật. |

## Mã nguồn và cách chạy

- `product-detail.html`, `css/product-detail.css` và `js/product-detail/` chứa giao diện, album ảnh, quy cách, tùy chọn, số lượng, ghi chú, giỏ hàng và điểm nối Studio. Wishlist và đánh giá dùng các module của nhóm.
- `js/product-festive.js` và `js/product-frost.js` dùng chung hiệu ứng tuyết, trang trí rê/bấm và tuyết tan. Đèn ở phần mô tả đã được bỏ. Các món trang trí còn lại dùng nền trong suốt, tự lắc nhẹ và tôn trọng chế độ giảm chuyển động.
- Bản xem ghép local tại [SP1](http://127.0.0.1:4209/product-detail.html?id=1), [SP5](http://127.0.0.1:4209/product-detail.html?id=5) và [SP8](http://127.0.0.1:4209/product-detail.html?id=8). Có thể đổi `id` từ 1 đến 8. SP5 dùng để kiểm tra lựa chọn phong bì và phụ thu. SP8 dùng để kiểm tra hai nhóm ảnh của combo.
- Để chạy từ mã nguồn trong môi trường nhóm, dùng `npm.cmd start` rồi mở `/product-detail.html?id=1` tại máy chủ của nhóm. Trang lấy sản phẩm từ `GET /api/products/:id`. Bản dựng tạo bằng `npm.cmd run build`. Phần bàn giao này dùng API và dữ liệu hiện có, không cần script SQL mới.

## Điểm nối Studio

- Nút **Tùy chỉnh thiết kế** mở `studio.html?product_id=<id>&source=product-detail`, kèm mã dòng giỏ nếu có. Dữ liệu bàn giao trong cùng tab gồm sản phẩm, số ô ảnh, số lượng, tùy chọn và ghi chú. Ô ảnh nằm ở Studio. Trang chi tiết giữ lại lựa chọn để mở lại khi người dùng quay về.
- Điểm nối nhận diện màn tải ảnh của Studio qua `#fixed-layout-status`. Nếu bản triển khai chưa có màn này, nút hiện trạng thái chờ và giữ lựa chọn. Dùng [PR #53 của Vanh](https://github.com/huytran31241023748-code/Memoria-Lab/pull/53) để đối chiếu điểm vào khi tích hợp chính thức.
- Đã bấm thử cả 8 nút trên bản ghép local. Số ô ảnh của SP1 đến SP8 lần lượt là 3, 4, 4, 1, 1, 3, 3, 4. SP8 có 3 ảnh cho dải in và 1 ảnh cho khung. SP7 dùng vùng QR cố định theo luồng đơn hàng.
- Khi ghép chính thức, kiểm tra giữ ảnh sau khi từ **Xem trước** quay lại Studio, giữ đúng dòng giỏ, áp dụng đúng phụ thu và ghi chú, rồi chạy một lượt có phiên đăng nhập và lưu ảnh thật. Trên bản PR dùng để thử, ảnh cục bộ của khách bị mất khi quay lại từ màn xem trước. Chưa xác nhận lưu thiết kế, ảnh và dòng giỏ trên Azure SQL/R2.

## Kiểm tra và hỗ trợ AI

- Đã kiểm tra bố cục điện thoại, tablet và laptop, ảnh toàn màn hình, giá có phụ thu, Wishlist, nút số lượng, ghi chú nhiều dòng, hiệu ứng trang trí và điểm nối Studio.
- Kiểm thử dùng `node --test backend/tests/frontend.test.js backend/tests/products-frontend-api.test.js backend/tests/cart-ui.test.js backend/tests/product-studio-handoff.test.js`. Kiểm tra gói dựng bằng `npm.cmd run build` và `git diff --check`.
- Codex hỗ trợ chỉnh giao diện, đối chiếu hợp đồng Studio, sửa điểm vào và kiểm tra trên trình duyệt. Bản local sử dụng dữ liệu mẫu để thử giao diện.
