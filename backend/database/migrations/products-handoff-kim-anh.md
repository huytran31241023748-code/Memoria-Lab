# Bàn giao kiểm tra SQL sản phẩm — Kim Anh

## Mục đích

Tài liệu này bàn giao phần catalog sản phẩm cho Huy rà soát và chạy kiểm thử SQL tích hợp. Phạm vi chỉ gồm đọc danh sách/chi tiết sản phẩm, thuộc tính lọc, ảnh, lựa chọn và phụ thu. Không thay đổi người phụ trách, không tạo lại baseline và không chạy DDL trên Azure.

## Thành phần đã có trong nhánh

- Schema: `products`, `product_components`, `product_images`, `product_options`, `product_option_values` nằm trong `backend/database/create-tables.sql`.
- Dữ liệu demo: `backend/database/seed.sql` có bộ sản phẩm ID 1–8, thành phần, 24 đường dẫn ảnh, nhóm lựa chọn và giá trị lựa chọn/phụ thu.
- API: `GET /api/products` và `GET /api/products/:productId`.
- Kiểm thử tích hợp SQL: `backend/tests/products-sql.integration.test.js`. Test chỉ đọc dữ liệu, không INSERT/UPDATE/DELETE.
- Hợp đồng API và giới hạn giá được mô tả trong [docs/api/README.md](../../../docs/api/README.md#danh-mục-sản-phẩm-kim-anh).

## Thứ tự và điều kiện trước khi chạy

1. Đọc [migrations README](README.md) và xác nhận database đích đã có baseline `2026-12-09-v1`, schema sản phẩm và seed tương thích.
2. **Không chạy lại** `create-tables.sql` hoặc `seed.sql` trên Azure chỉ để kiểm thử phần Kim Anh. README baseline ghi nhận Azure đã có 46 bảng và seed 8 sản phẩm; nếu trạng thái thực tế khác, Huy đối chiếu trước và quyết định migration/seed riêng.
3. Dùng cấu hình backend/.env của môi trường được Huy cấp. Không đưa .env, mật khẩu hoặc chuỗi kết nối vào PR/log.
4. Chạy test bằng tài khoản ứng dụng được cấp quyền đọc các bảng sản phẩm. Test hiện tại là read-only; không cần quyền DDL.

## Lệnh kiểm tra

Chạy tại thư mục `backend` sau khi cấu hình .env đúng môi trường:

```powershell
npm.cmd run db:check
$env:RUN_SQL_INTEGRATION = "true"
node --env-file=.env --test --test-concurrency=1 tests/products-sql.integration.test.js
Remove-Item Env:RUN_SQL_INTEGRATION
```

Có thể chạy tương đương trên môi trường hỗ trợ biến môi trường:

```powershell
$env:RUN_SQL_INTEGRATION = "true"
npm.cmd test
Remove-Item Env:RUN_SQL_INTEGRATION
```

Lệnh thứ hai chạy toàn bộ test backend, không chỉ test sản phẩm. Không bật biến này thì test tích hợp sẽ được skip; npm.cmd test mặc định không tự chạy SQL thật.

## Các ca tích hợp có sẵn

- Đọc catalog và xác nhận có ít nhất 8 sản phẩm; sản phẩm ID 1 tồn tại.
- Lọc theo category, material, physical size, theme và khoảng giá.
- Lọc kết hợp để kết quả khớp sản phẩm ID 1.
- Tìm kiếm và sắp xếp giá tăng/giảm.
- Đọc chi tiết sản phẩm ID 5 và xác nhận phụ thu phong bì kraft 5.000đ.
- Đọc chi tiết sản phẩm ID 8 và xác nhận phụ thu hộp kraft 20.000đ.
- Mã sản phẩm không tồn tại trả lỗi 404 `PRODUCT_NOT_FOUND`.

## Cách ghi kết quả

Huy hoặc người thực sự chạy test cập nhật [docs/kiem-thu/ket-qua.csv](../../../docs/kiem-thu/ket-qua.csv) với:
- Môi trường cụ thể (SQL Server riêng hay Azure SQL; không ghi mật khẩu/host bí mật).
- Commit chính xác được kiểm thử.
- Lệnh và các ca thực tế đã chạy.
- Số ca đạt/thất bại, lỗi và đường dẫn bằng chứng.
- Trạng thái chỉ được ghi đạt trong đúng môi trường đã chạy. Kết quả mock/JSDOM không thay thế SQL Server thật.

## Giới hạn cần giữ

- Kiểm thử này xác nhận API catalog đọc dữ liệu SQL; không nghiệm thu checkout hoặc tính giá đơn hàng.
- Giá/phụ thu trong catalog chỉ là dữ liệu hiển thị. Checkout phải đọc lại dữ liệu ở server và tính trong transaction; luồng đó không thuộc phần đã nghiệm thu ở đây.
- Đường dẫn ảnh trong seed là metadata catalog; test này không xác nhận object ảnh thật tồn tại trên kho lưu trữ.
- Kết nối SQL thành công không xác nhận Azure/Vercel, R2, email hoặc VNPay hoạt động.
- Chưa có kết quả SQL thực được ghi nhận trong tài liệu này. Huy kiểm tra, chạy và ghi kết quả thực tế trước khi đánh dấu nghiệm thu.

## Người nhận

**Huy:** rà schema/seed đã áp dụng, xác nhận thứ tự/phụ thuộc, chạy test tích hợp ở môi trường được chọn và phản hồi lỗi nếu có.

**Kim Anh:** tiếp nhận lỗi thuộc API/catalog/dữ liệu sản phẩm và cập nhật phần mình; không tự sửa baseline hoặc chạy DDL trên Azure.

## Giai đoạn 3 · Tìm kiếm và bộ lọc danh mục

Trang `products.html` lấy danh sách thật từ Express qua `GET /api/products`. Bộ lọc **Có mã QR** gửi `has_qr=true` và backend kiểm tra cột hiện có `dbo.product_components.has_qr`. Phần này dùng tiếp danh mục, ảnh và lựa chọn của baseline.

### Database đã có dữ liệu

1. Trong SSMS, chọn database đích rồi mở và chạy [`backend/database/verify-product-discovery.sql`](../verify-product-discovery.sql). Tệp chỉ đọc. Kết quả gồm ID 1–8 và dòng `PRODUCT_DISCOVERY_READY`. Chỉ ID 7 có `has_qr = 1`.
2. Tạo hoặc cập nhật `backend/.env` theo [cấu hình mẫu](../../.env.example) với `SQL_SERVER`, `SQL_PORT`, `SQL_DATABASE`, `SQL_USER`, `SQL_PASSWORD`, và tùy chọn mã hóa của môi trường. Tài khoản ứng dụng cần quyền đọc năm bảng catalog.
3. Từ gốc repository chạy `npm.cmd run db:check` rồi `npm.cmd start`. Mở `http://localhost:3000/products.html` hoặc dùng cổng đã cấu hình. Kiểm tra thêm `GET /api/products?has_qr=true` trả về đúng ID 7. Lệnh chạy test tích hợp chỉ đọc nằm ở mục **Lệnh kiểm tra** phía trên.

### Database mới

Chuẩn bị theo [thứ tự SQL chung](README.md#chạy-trên-database-thử-mới) để có cấu trúc và seed. Với một database phát triển riêng chỉ dùng để thử danh mục, chạy [`create-tables.sql`](../create-tables.sql), [`seed.sql`](../seed.sql), rồi [`verify-product-discovery.sql`](../verify-product-discovery.sql). Các màn Studio, giỏ hàng và thanh toán có chuỗi migration riêng trong README chung.

Trên Vercel, điền các biến SQL vào đúng môi trường của dự án và triển khai lại sau khi cập nhật biến. URL API và trang sản phẩm dùng cùng tên miền. Dữ liệu thử qua SQL Server local và kết quả trên Vercel/Azure được ghi riêng.
