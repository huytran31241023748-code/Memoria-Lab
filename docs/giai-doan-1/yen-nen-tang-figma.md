# Yến — Đầu vào giai đoạn 1

**Trạng thái: mẫu để thực hiện; chưa xác nhận đặc tả hoàn chỉnh.**

Phần kỹ thuật điền trực tiếp vào các mục dưới. Mỗi bảng trường có tên, nghĩa, kiểu dự kiến, bắt buộc, kiểm tra và ví dụ. Mỗi mục ghi link PR/commit người nhận dùng được.

## 1. Bộ khung và cách chia lớp

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Cả nhóm**

Rà khung backend đã tạo, hoàn thiện README/config nếu cần. Xác nhận routes-validator-controller-service-model, lỗi chung và cách gắn module. Không tạo server riêng. Ghi phiên bản, cài/chạy/test và quy tắc cập nhật SQL.

### Mức độ đáp ứng đặc tả dự án

Backend sử dụng **Node.js, Express và mssql kết nối SQL Server**, phù hợp với định hướng kỹ thuật cập nhật của Memoria Lab. `module-manifest.json` đã liệt kê đầy đủ 13 nhóm module chức năng:

| STT | Nhóm module | STT | Nhóm module |
|:---:|---|:---:|---|
| 1 | Tài khoản & xác thực | 8 | Vận chuyển |
| 2 | Sản phẩm | 9 | Voucher |
| 3 | Thiết kế | 10 | Tải lên |
| 4 | Giỏ hàng | 11 | Tài nguyên thiết kế |
| 5 | Đơn hàng | 12 | Đánh giá |
| 6 | Trang kỷ niệm | 13 | Quản trị |
| 7 | Thanh toán | | |

**Hiện trạng:** Backend mới hoàn thiện khung kỹ thuật (`not_implemented`). Các endpoint nghiệp vụ chủ yếu trả về `501 NOT_IMPLEMENTED` hoặc được chặn qua `notImplemented`.

Các quy tắc nghiệp vụ quan trọng cần triển khai:

- **Giỏ hàng & đơn hàng:** Tách dòng theo thiết kế/cấu hình; lưu snapshot giá, tùy chọn, thiết kế và địa chỉ tại thời điểm đặt hàng.
- **Quy cách sản phẩm:** Tuân thủ cấu hình riêng của 8 sản phẩm, bao gồm QR, Scrapbook A5, Combo và các thành phần thiết kế tương ứng.
- **Trạng thái & thanh toán:** Phân biệt trạng thái đơn hàng, thiết kế, thanh toán và vận chuyển; xử lý đúng VNPay Sandbox, IPN, COD và thanh toán lặp.
- **Vòng đời thiết kế:** Quản lý nhiều phiên bản, duyệt hoặc yêu cầu chỉnh sửa; chỉ xuất file in từ phiên bản đã được duyệt.
- **Bảo mật:** Kiểm soát quyền truy cập QR, ảnh tải lên và file in; backend phải tự kiểm tra và tính toán giá, tổng đơn.
- **Đồng bộ tài liệu:** Một số nội dung vẫn đề cập SQLite + Sequelize, cần thống nhất theo SQL Server. Các tham số Qxx còn chờ chốt.

### Kiến trúc và phân chia lớp

Cấu trúc `backend/src/` đã được tổ chức theo hướng phân tầng:

| Lớp | Vai trò | Hiện trạng |
|---|---|---|
| Routes | Khai báo endpoint, phương thức HTTP | Đã có khung |
| Validators | Kiểm tra dữ liệu đầu vào | Đã có file nhưng chưa gắn vào routes |
| Controllers | Tiếp nhận request, điều phối và trả response | Đã có khung |
| Services | Xử lý nghiệp vụ | Chưa triển khai đầy đủ |
| Models | Truy vấn và thao tác SQL Server | Chưa triển khai nghiệp vụ |
| Middlewares | Xác thực, phân quyền, xử lý lỗi | Đã bố trí khung |

Luồng xử lý định hướng:

`Route → Validator → Controller → Service → Model`

Route hiện vẫn gọi trực tiếp controller; validator nghiệp vụ chưa được tích hợp. Truy vấn SQL thực tế mới có tại `health.model.js` với câu lệnh `SELECT 1`.

### Cấu hình, cài đặt và kết nối SQL Server

**Tài liệu và môi trường**

- README gốc và `backend/README.md` hướng dẫn Node.js 24+, cài dependencies bằng `npm ci`, cấu hình `backend/.env` và chạy ứng dụng từ thư mục gốc.
- Các script `start`, `dev`, `test`, `db:check`, `check` đã được bố trí trong package.json.
- `backend/.env.example` cung cấp các biến cấu hình SQL Server.

**Cấu hình kết nối**

| Thành phần | Nội dung |
|---|---|
| Biến bắt buộc | `SQL_SERVER`, `SQL_DATABASE`, `SQL_USER`, `SQL_PASSWORD` |
| Cổng mặc định | `1433` |
| Mã hóa | Bật (`encrypt`) |
| `trustServerCertificate` | Tắt |
| Connection pool | Khởi tạo tại `database.js` |
| Kiểm tra kết nối | `npm run db:check` – thực hiện `SELECT 1` |

> **Lưu ý:** `db:check` chỉ xác minh kết nối SQL Server, không xác nhận schema nghiệp vụ đã tồn tại.

### Cơ chế xử lý lỗi tập trung

Các thành phần xử lý lỗi đã được bố trí:

- `app-error.js`: Định nghĩa lỗi ứng dụng gồm HTTP status, code và message.
- `error.middleware.js`: Chuẩn hóa response lỗi theo cấu trúc `{ success, error, requestId }`.
- `app.js`: Gắn `requestId`, xử lý lỗi JSON và đăng ký middleware lỗi ở cuối chuỗi.

Kết quả kiểm tra:

| Trường hợp | HTTP Status | Mã lỗi |
|---|:---:|---|
| JSON sai cú pháp | 400 | `INVALID_JSON` |
| Endpoint không tồn tại | 404 | `API_NOT_FOUND` |
| Module chưa triển khai | 501 | `NOT_IMPLEMENTED` |
| Database không khả dụng | 503 | `DB_UNAVAILABLE` |

Các response lỗi đều có `requestId`.

### Quy trình mở rộng module

Theo `backend/README.md`, `docs/architecture/file-map.md` và `docs/api/README.md`, quy trình gồm 6 bước:

1. Tạo route trong `backend/src/routes/`.
2. Tạo controller cho từng thao tác.
3. Tạo validator và gắn trực tiếp vào route.
4. Triển khai service nghiệp vụ và model khi cần truy vấn CSDL.
5. Đăng ký route tại `routes/index.js`.
6. Cập nhật `module-manifest.json` và bổ sung test hợp đồng route.

**Lưu ý:** Quy trình đã được mô tả trong tài liệu nhưng chưa hoàn thiện đồng bộ trong mã nguồn.

###  Kết quả kiểm tra và chạy thử

#### Kiểm tra tự động

| Hạng mục | Kết quả |
|---|---|
| `npm run check` | Đạt |
| File JavaScript được ghi nhận | 366 |
| Liên kết được ghi nhận | 682 |
| File có trách nhiệm | 326 |
| Dòng thành viên/giai đoạn | 48 |
| Mục báo cáo | 230 |
| `npm test` | Đạt 31/31 test, 0 lỗi |

#### Kiểm tra HTTP server

Do cổng 3000 đang bị chiếm dụng, server được chạy thử trên cổng 3001.

| Endpoint | Kết quả | Đánh giá |
|---|---|---|
| `GET /api/health` | 200 | Server hoạt động |
| `GET /api/ready` | 503 `DB_UNAVAILABLE` | Chưa xác minh kết nối SQL do thiếu `backend/.env` |
| `GET /api/products` | 501 `NOT_IMPLEMENTED` | Module chưa triển khai |
| `GET /api/does-not-exist` | 404 `API_NOT_FOUND` | Xử lý route không tồn tại đúng |
| `POST /api/auth/login` – JSON sai | 400 `INVALID_JSON` | Xử lý lỗi cú pháp đúng |

**Kết luận kiểm thử:** Bộ khung khởi động và xử lý lỗi đúng theo thiết kế. Tuy nhiên, chưa xác nhận được kết nối SQL Server thực tế và các API nghiệp vụ chưa được triển khai.

### Quy tắc quản lý và cập nhật SQL/Database

Hiện tại, nhóm đang trong quá trình chuyển đổi phương án database sang **SQL Server dùng chung cho toàn nhóm**.

- **Yến** phụ trách quản lý và theo dõi việc cập nhật cấu trúc database.
- **Huy** phụ trách chỉnh sửa, khắc phục cấu hình và triển khai chuyển đổi database sang SQL Server dùng chung.
- Phương án đang chờ Huy hoàn thiện và phản hồi để nhóm thống nhất cách kết nối, đồng bộ và sử dụng database.
- Quy tắc cập nhật schema, migration SQL và quy trình xác minh sẽ được thống nhất sau khi hoàn tất việc chuyển đổi.

**Nội dung còn chờ xử lý:** Huy hoàn thiện việc chuyển đổi sang SQL Server dùng chung; Yến phối hợp quản lý và theo dõi các thay đổi database sau khi phương án được thống nhất.

**Nguyên tắc phối hợp**

- Không tự sửa schema trên database dùng chung.
- Không commit mật khẩu hoặc thông tin kết nối thật.
- Thống nhất thay đổi với Yến và đầu mối DB trước khi áp dụng.
- Chạy thử migration trên database trống hoặc môi trường thử nghiệm.
- Sao lưu database và các file runtime liên quan trước khi áp dụng lên môi trường có dữ liệu.
- Gửi script và hướng dẫn cho các chủ module trước khi tích hợp.

---

### Tổng hợp vấn đề và mức độ ưu tiên

| STT | Hạng mục | Vấn đề tồn đọng | Ảnh hưởng | Ưu tiên | Hướng xử lý |
|:---:|---|---|---|:---:|---|
| 1 | CSDL & SQL (#1, #7) | Chưa có schema SQL Server và seed dữ liệu thực thi cho 8 sản phẩm, cấu hình, quyền... | Chặn phát triển và kiểm thử nghiệp vụ thực tế | **P0** | Yến và đầu mối DB chốt schema; hoàn thiện `create-tables.sql`, `seed.sql` và từ điển dữ liệu |
| 2 | Cấu hình & kết nối DB (#3, #6) | Thiếu `backend/.env`; `/api/ready` trả 503; cổng 3000 bị chiếm dụng | Chưa xác minh kết nối DB thực tế | **P0** | Tạo `.env` từ `.env.example`, chạy `npm run db:check`, kiểm tra `/api/ready` trên cổng phù hợp |
| 3 | Nghiệp vụ 13 module (#1, #2) | Module còn `not_implemented`; thiếu transaction, snapshot, tính tiền, VNPay/COD, QR và duyệt file in | Chưa đáp ứng luồng nghiệp vụ hoàn chỉnh | **P1** | Triển khai tuần tự Auth/Catalog → Design/Upload → Cart/Voucher/Order/Payment → Admin/QR |
| 4 | Kiến trúc & Validator (#2, #5) | Validator chưa gắn vào routes; service/model chưa hoàn thiện | Dữ liệu đầu vào và nghiệp vụ chưa được kiểm soát đầy đủ | **P1** | Hoàn thiện luồng Route → Validator → Controller → Service → Model |
| 5 | Migration & sao lưu (#7) | Chưa có migration thực thi; tài liệu backup/restore còn mẫu | Nguy cơ lệch schema hoặc mất dữ liệu | **P2** | Chuẩn hóa migration, quy trình xác minh, hoàn thiện và thử nghiệm backup/restore |
| 6 | Tài liệu & kiểm thử (#1, #6) | Tài liệu còn SQLite/Sequelize; test mới kiểm tra hợp đồng khung | Dễ gây hiểu nhầm, thiếu kiểm chứng nghiệp vụ | **P2** | Đồng bộ tài liệu SQL Server; bổ sung test nghiệp vụ, phân quyền và xử lý lỗi theo từng module |

---

### Kết luận bàn giao

Bộ khung Backend Memoria Lab đã hoàn thiện nền tảng kỹ thuật cơ bản gồm cấu trúc phân tầng, cấu hình môi trường, cơ chế xử lý lỗi tập trung, quy trình mở rộng module và bộ kiểm thử khung.

Tuy nhiên, hệ thống **chưa sẵn sàng triển khai nghiệp vụ thực tế** do schema SQL Server, dữ liệu seed và 13 nhóm module vẫn chưa được hoàn thiện.

Các công việc ưu tiên tiếp theo là:

1. Chốt và hoàn thiện schema SQL Server cùng dữ liệu seed.
2. Xác minh kết nối DB trên môi trường dùng chung.
3. Triển khai nghiệp vụ theo thứ tự phụ thuộc giữa các module.
4. Tích hợp validator, test nghiệp vụ và quy trình migration.
5. Đồng bộ tài liệu kỹ thuật theo kiến trúc SQL Server._

## 2. Figma chung và điều phối

**Loại: Cả hai** · **DL: 02/12** · **Bàn giao: Vanh, Quyên, cả nhóm**

Tạo project Figma chung gồm 5 page: 00 Quy chuẩn; 01 Tài khoản; 02 Mua sắm; 03 Sáng tạo; 04 Quản trị. Trích xuất màu sắc, font chữ từ `css/style.css`, xây dựng Design System với bảng màu, typography, icon và các Component dùng chung. Cấp quyền truy cập để thành viên sử dụng quy chuẩn và thiết kế theo page được phân công.

**Kết quả cần điền:**

- **Link Figma:** [Memoria Lab – Figma](https://www.figma.com/files/team/1711628083346268698/folder/706614131?fuid=1549003121738801622)
- **Kết quả:** Đã tạo project gồm 5 page; trang Quy chuẩn có bảng màu, font chữ, icon, Button và Product Card. Các Component đã xuất hiện trong tab Assets và có thể tái sử dụng.
- **Lưu ý:** Thành viên tiếp tục hoàn thiện page được phân công. Khi thay đổi Component dùng chung, cần trao đổi với Yến để đảm bảo thống nhất giao diện.
## 3. SQL, ERD và từ điển dữ liệu

**Loại: GitHub** · **DL: 03/12** · **Bàn giao: Các chủ module**

Nhận đặc tả 02/12, hoàn thiện backend/database/create-tables.sql, seed.sql, docs/database/erd.drawio và tu-dien-du-lieu.md. Ghi PK/FK/kiểu/ràng buộc; đơn giữ bản riêng, một đơn nhiều lần payment. Bỏ chốt THROW trong SQL chỉ khi đã có chương trình thực và đã chạy thử DB trống.

**Kết quả cần điền:**

### 3.1. Rà soát xung đột và thiếu sót đặc tả dữ liệu

Phần này rà soát 8 tệp đặc tả trong `docs/giai-doan-1/` và đối chiếu với `REQUIREMENTS.md`, `docs/quyet-dinh-ky-thuat.md`, `docs/database/tu-dien-du-lieu.md`, `docs/api/README.md`, `js/products.js` cùng hai tệp SQL hiện có (`backend/database/create-tables.sql` và `seed.sql`, vẫn đang chặn bằng `THROW`).

Các đề xuất dưới đây là **đề xuất để chốt**, chưa phải quyết định đã duyệt. Mức ưu tiên:
- **P0:** chặn việc viết SQL.
- **P1:** cần chốt trước khi seed dữ liệu hoặc viết API.
- **P2:** nên xử lý nhưng không chặn.

#### A. Xung đột giữa các đặc tả

| # | Mức | Xung đột | Đề xuất thống nhất |
|---|---|---|---|
| A1 | P0 | Mã combo: Vanh khai báo `VARCHAR(64)` (ví dụ `cmb_801`), còn Quyên, Kim Anh và từ điển dùng `INT` (ví dụ `301`). | Dùng `INT`. Tạo bảng `combo_groups` để quản lý mã nhóm. Cột `combo_group_id` trên thiết kế là khóa ngoại, cho phép NULL. Vanh sửa lại ví dụ. |
| A2 | P0 | Trạng thái thanh toán có ba bộ mã khác nhau. Vũ Huy dùng `cod_pending` và `cod_collected`. Quyên và Huy dùng `unpaid`, `paid`, `needs_review`, `refund_requested`, `refunded`. Cường dùng `pending_vnpay` và `refund_pending`. | Theo bộ của Quyên và Huy. Trạng thái thanh toán của đơn nằm ở `orders.payment_status`. Trạng thái từng lần thử VNPay nằm ở `payment_attempts`. Thông tin thu COD nằm ở bảng thu COD riêng. Bỏ các mã `cod_*`, `pending_vnpay`, `refund_pending`. |
| A3 | P0 | Vũ Huy viết "đơn chuyển sang `needs_review`", nhưng `order_status` của Quyên không có mã này. | Đây là trạng thái thanh toán, nên đặt ở `payment_status = needs_review`. `order_status` giữ nguyên. Điều kiện chuyển sang sản xuất đọc từ `payment_status`. |
| A4 | P0 | Địa chỉ trên đơn: Vũ Huy dùng `address_line`, `delivery_note` (≤ 255 ký tự) và `address_snapshot_at`. Quyên và Huy dùng `address_detail`, `customer_note` (≤ 500 ký tự). Vũ Huy ghi `district` là "chờ xác nhận". | Dùng `address_detail`. Bỏ `address_snapshot_at` vì trùng với `created_at`. Với ghi chú giao hàng, Quyên và Vũ Huy chọn một trong hai: thêm cột riêng hoặc gộp vào `customer_note`. `district` cho phép NULL. |
| A5 | P0 | Bảng `orders` của Quyên thiếu các cột mà phần khác cần: `payment_status` và thời điểm đổi trạng thái (Vũ Huy), `shipping_zone` và `rate_version` (Vũ Huy), khóa voucher (hiện chỉ có mã chữ). Quyên nêu hạn chờ thanh toán 24 giờ nhưng không có cột lưu hạn. | Thêm các cột trên. Cột hạn thanh toán cho phép NULL vì chưa chốt Q11. |
| A6 | P0 | `order_items` không có `admin_feedback`, `reviewed_by`, `reviewed_at`, trong khi Cường và Vanh yêu cầu ở mọi dòng đơn. Giỏ hàng có `personal_note` nhưng đơn thì không, nên lời nhắn của khách sẽ mất khi đặt hàng. | Thêm bốn cột vào `order_items`. Chép `personal_note` sang đơn khi tạo đơn. |
| A7 | P0 | Bảng thiết kế của Vanh có ba vấn đề. Thứ nhất, không có `user_id` chủ sở hữu, trong khi Quyên, Huy và Quang đều cần. Thứ hai, thiết kế và phiên bản gộp chung một bảng. Thứ ba, vừa có `canvas_config_json` vừa có tám cột JSON rời; `z_index` là một số cho cả thiết kế, trong khi thứ tự lớp thực ra theo từng đối tượng. Ngoài ra, khổ in viết `5x15cm` ở Vanh nhưng `5 × 15 cm` ở Kim Anh. | Tách thành `designs(design_id, user_id, product_id, combo_group_id)` và `design_versions(version_id, design_id, version_no, template_id, physical_size, canvas_config_json, preview_file_id, print_file_id, created_at)`. Bỏ `z_index` rời. Khổ in dùng mã `5x15`, `10x15`, `A5`. |
| A8 | P0 | Quản lý file: `file_id` của Vanh là chuỗi (`img_01`), còn Huy dùng số nguyên (`[301, 302]`, `music_asset_id`). `preview_url` và `print_file_url` là đường dẫn công khai, trong khi Huy và Yến đã chốt kho riêng với URL có hạn. Cột `print_file_url` ghi "không bắt buộc" nhưng quy tắc cùng dòng lại yêu cầu có trước khi thêm giỏ. Chưa rõ PNG in được sinh vào lúc nào. | `files.file_id` là số nguyên. `img_01` chỉ là khóa tạm phía trình duyệt. Hai cột preview và print là khóa ngoại tới `files`. Đề xuất PNG in được sinh khi tạo phiên bản và không đổi nữa; Admin chỉ tải được file của phiên bản đã duyệt. Cần Vanh, Cường và Huy xác nhận. |
| A9 | P0 | Trang kỷ niệm của Huy lưu `version_id` cố định. Khi Admin yêu cầu sửa, dòng đơn chuyển sang phiên bản mới, nhưng Q06 yêu cầu URL và `memory_id` giữ nguyên, nên `version_id` trong trang sẽ lỗi thời. `share_status` chỉ có ba giá trị, không phân biệt được "chủ trang tắt" (bật lại được) với "hệ thống khóa vì đơn hủy hoặc hết hạn" (không được bật lại theo Q07). | Trang kỷ niệm chỉ gắn với `design_id`. Khi đặt hàng, kiểm tra phiên bản thuộc đúng thiết kế đó. Thêm cột `locked_reason` (NULL, owner, order_cancelled, expired). |
| A10 | P0 | Lựa chọn và phụ kiện: Kim Anh mô tả theo kiểu cột (`option_code`, `accessory_price`…), Quyên lưu JSON như `{"envelope":"kraft"}`, `js/products.js` dùng nhãn chữ như "Phong bì" và "Chất liệu". SP1 có lựa chọn chất liệu (bóng hoặc nhám, phụ thu 0đ), nhưng bảng phụ kiện của Kim Anh ghi "không có phụ kiện". | Thêm bảng `product_options` và `product_option_values(product_id, option_code, value_code, name, surcharge, is_active)`. JSON trong giỏ và đơn chỉ lưu mã. Cho phép lựa chọn có phụ thu 0. |
| A11 | P1 | Giá trong giỏ: Kim Anh (mục 4.4) chuyển `unit_price` và `line_total` sang giỏ, nhưng Quyên nói giỏ không lưu giá. `selected_options` và `options_json` là hai tên cho cùng một thứ. | Giỏ không có cột giá. Chỉ dùng một cột `options_json`. Giá được chụp lại ở `order_items` khi đặt. |
| A12 | P1 | Mẫu thiết kế: Vanh yêu cầu mỗi `template_id` thuộc đúng một sản phẩm. Danh sách của Cường chưa đủ: SP3 và SP5 chưa có mẫu, hai mẫu `TPL-PS-02` và `TPL-SB-01` không ghi sản phẩm áp dụng, `TPL-FR-01` ghi "thành phần combo" nên không rõ áp dụng cho SP4 hay SP8. Mã sticker của Vanh là `stk_heart_01`, của Cường là `STK-01`. | Dùng bảng `templates` và bảng nối `template_products` (quan hệ nhiều-nhiều). Chốt một quy ước đặt mã duy nhất. Cường và Kim Anh bổ sung các mẫu còn thiếu. |
| A13 | P1 | Khách chưa đăng nhập: Vanh đề xuất lưu `session_id` và `guest_token` trong CSDL. Quyên, Quang và Huy lại giữ bản nháp ở trình duyệt, chỉ tạo giỏ, upload hay trang kỷ niệm sau khi đăng nhập. | Không tạo dòng khách vãng lai trong CSDL. Mọi `user_id` và `owner_user_id` là bắt buộc. |
| A14 | P1 | Tên khóa người dùng khác nhau: `address.account_id` (Quang), `owner_user_id` (Huy), `user_id` (Quyên). | Dùng `user_id` cho mọi khóa ngoại. Riêng `memories.owner_user_id` giữ theo hợp đồng của Huy nhưng vẫn tham chiếu `users.user_id`. Quang và Huy xác nhận. |
| A15 | P1 | Kiểu dữ liệu không thống nhất. Tiền là `INT` (Kim Anh), `DECIMAL` không ghi độ chính xác (Quyên, trừ `grand_total`), hoặc "số nguyên" (Vũ Huy). Thời gian là `DATETIME` (Quyên) nhưng từ điển dùng `DATETIME2` theo UTC. | Mọi khoản tiền dùng `DECIMAL(19,0)`. Mọi thời điểm dùng `DATETIME2` theo UTC, mặc định `SYSUTCDATETIME()`. Phần trăm giảm voucher dùng cột riêng kiểu `DECIMAL(5,2)`. |
| A16 | P1 | Giao dịch tạo đơn (Quyên) mới gồm đơn, dòng đơn, voucher và xóa giỏ. Vũ Huy còn cần tạo dòng thu COD (nếu là COD), bản ghi vận chuyển `not_ready` và lịch sử trạng thái đầu tiên. | Ghi rõ vào hợp đồng là tất cả nằm trong cùng một transaction; lỗi một bước thì hoàn tác toàn bộ. |
| A17 | P1 | Dữ liệu ví dụ mâu thuẫn. Quyên dùng cùng thiết kế `101`/`v501` cho cả SP1 và SP7, trong khi một thiết kế chỉ thuộc một sản phẩm. Mã combo là `cmb_801` (Vanh) hay `301` (Quyên)? Chủ trang kỷ niệm là user 12 (Huy) hay user 25 (Quyên, Quang)? | Seed dùng SP7 với thiết kế `101`, phiên bản `501`, trang `71` của user 25. Ví dụ SP1 đổi sang thiết kế khác. Combo dùng mã `301`. |

#### B. Thiếu sót: dữ liệu chưa được đặc tả đủ để tạo bảng

| # | Mức | Thiếu gì | Đề xuất |
|---|---|---|---|
| B1 | P0 | Bảng file và upload chưa có. Mục upload của Yến chưa điền. Huy cần biết file nào là ảnh gốc, preview, PNG in hay bản sao chia sẻ để dọn đúng loại và kiểm tra tham chiếu trước khi xóa. | `files(file_id, user_id, purpose, storage_key, mime_type, size_bytes, width, height, status, created_at, deleted_at)`. `purpose` nhận một trong các giá trị: `source`, `preview`, `print`, `share_copy`, `music`. Ràng buộc dung lượng: ảnh ≤ 10.000.000 byte, PNG in ≤ 20.971.520 byte. |
| B2 | P1 | Email xác nhận đơn và email sự kiện (FR-ORD-07, 08) yêu cầu ghi nhận lỗi gửi và gửi lại không được tạo đơn mới, nhưng chưa có bảng nào. | `email_outbox(email_id, user_id, order_id, kind, status, attempts, last_error, sent_at)`. |
| B3 | P0 | Sản phẩm: Kim Anh chỉ mô tả bằng các trường rời, chưa có bảng. Thiếu cờ `is_active` (Cường yêu cầu chỉ ẩn, không xóa), thiếu danh sách 24 ảnh theo vai trò, thiếu số ô ảnh tối thiểu và tối đa, thiếu cờ có QR. Ngoài ra `physical_size` và `material` có nhiều giá trị (SP1 hai chất liệu, SP4 và SP8 hai khổ) nhưng bộ lọc lại coi như một giá trị. | `products`, `product_components(product_id, component_no, name, physical_size, min_photos, max_photos, has_qr)`, `product_images(role, sort_no)`, `product_materials`. Seed ID 1–8 bằng `IDENTITY_INSERT`. |
| B4 | P0 | Voucher: phạm vi "theo sản phẩm" không có bảng tương ứng. Chưa có bảng ghi lượt dùng nên không kiểm soát được quy tắc giữ, trừ, trả lượt. Trạng thái `expired` trùng với `end_at`. Cờ `stackable` mâu thuẫn với quy tắc "một đơn một voucher" (Quyên và Cường đều ghi). Đơn chỉ lưu mã voucher, không lưu loại và mức giảm tại thời điểm đặt. | `vouchers`, `voucher_products`, `voucher_redemptions(voucher_id, order_id UNIQUE, user_id, state reserved/consumed/released, thời điểm)`. Đơn chụp lại loại và giá trị voucher lúc đặt. Bỏ `expired` khỏi trạng thái. |
| B5 | P0 | Tài nguyên Studio: Cường yêu cầu cảnh báo khi gỡ tài nguyên đang được dùng, nhưng hiện tài nguyên chỉ nằm trong JSON của Vanh nên không truy vấn được. FR-STU-08 và FR-ADM-10 yêu cầu thiết kế cũ không đổi khi mẫu được sửa. | `assets(asset_id, code, type, name, file_id, license_source, is_active)`. `design_version_assets(version_id, asset_id)` được ghi khi lưu. Khi sửa mẫu thì tạo bản ghi mới, không ghi đè bản cũ. |
| B6 | P0 | Trang kỷ niệm của Huy thiếu các cột mà Q06–Q07 yêu cầu: thời điểm tạo và cập nhật (cho hạn nháp 7 ngày), thời điểm kích hoạt đầu (cho hạn 180 ngày), lý do khóa, liên kết dòng đơn. `shared_photo_ids` là một danh sách nhét trong một cột. Lời nhắn chưa có giới hạn độ dài. | `memory_photos(memory_id, file_id, sort_no)`. `public_code` là UNIQUE, ít nhất 128 bit ngẫu nhiên, không xóa cứng nên không bao giờ cấp lại. |
| B7 | P0 | Vũ Huy yêu cầu danh mục 34 tỉnh/thành và ba vùng Z1, Z2, Z3, nhưng chưa có bảng. Phường/xã "thuộc tỉnh đã chọn" nhưng chưa có danh mục nào. | `provinces(province_code, name, zone_code)` với 34 dòng (1 + 7 + 26, khớp danh sách của Vũ Huy). `shipping_rates(zone_code, fee, rate_version, approval_status, effective_from, effective_to)`. Phường/xã lưu dạng chữ, chưa ràng buộc theo tỉnh, chờ Huy xác nhận nguồn danh mục. |
| B8 | P1 | Lịch sử: `order_status_history` của Quyên có cột `actor` dạng chữ, không có mã người thực hiện. Chưa có lịch sử đổi phiên bản dòng đơn (Quyên yêu cầu "mỗi lần đổi ghi lịch sử"), chưa có lịch sử giao hàng và thanh toán (Vũ Huy yêu cầu không xóa). | Thêm `actor_user_id`, bảng `order_item_version_history`, bảng `shipment_status_history`. Giữ `payment_events` như Vũ Huy đề xuất. |
| B9 | P1 | Tài khoản: chưa có `created_at`, `updated_at` (Dashboard cần đếm khách mới theo kỳ). Chưa chốt các giá trị của `status`, cách chuẩn hóa email, khóa chính của bảng token khôi phục. Chưa có cách giới hạn số lần đăng nhập sai (trên Vercel không giữ được trạng thái trong bộ nhớ). Cột `is_default` của địa chỉ còn chờ xác nhận. | Thêm các cột và bảng tương ứng. Nếu dùng `is_default`, tạo unique có điều kiện để mỗi tài khoản chỉ có một địa chỉ mặc định. |
| B10 | P1 | Đánh giá: chưa ai đặc tả trường dữ liệu. Tệp của Kim Anh không có mục đánh giá; Cường và Quang chỉ nêu quy tắc chung. | `reviews(review_id, product_id, user_id, order_item_id, rating, comment, status, created_at)`, với `UNIQUE(user_id, order_item_id)`. Thang điểm và số lần sửa chờ Q14. |
| B11 | P1 | Hoàn tiền: Quyên, Cường và Vũ Huy đều nhắc đến "cần hoàn tiền" nhưng không ai khai báo trường nào (số tiền, mã chứng từ, thời điểm). Việc này phụ thuộc Q11. | Tạm giữ chỗ với các cột tối thiểu, ghi rõ "chờ Q11". |
| B12 | P1 | Các yêu cầu Must chưa có dữ liệu: lịch sử xem sản phẩm (FR-CUS-02), sản phẩm liên quan và mua kèm (FR-PRD-07, FR-CART-05), giá gốc và giá giảm (FR-HOME-03), banner (FR-HOME-01). Danh sách yêu thích là Should và `QUY_UOC` đã loại khỏi phạm vi bắt buộc. | Huy quyết định làm hay hoãn. Nếu làm thì cần thêm các bảng như `product_views`, `product_relations`. |
| B13 | P1 | `docs/api/README.md` mới có 45 route khung, thiếu nhiều thao tác đã được đặc tả. Với Admin: xác nhận thu COD, cập nhật vận đơn, bắt đầu sản xuất, bàn giao, hoàn tất, hủy đơn, đối soát VNPay, quản lý người dùng, sản phẩm, voucher, tài nguyên, kiểm duyệt đánh giá. Với khách: sửa hoặc xóa địa chỉ, đổi mật khẩu, xác nhận token khôi phục, xem danh sách thiết kế. | Thêm bảng hợp đồng cho từng endpoint. README yêu cầu chủ module xác nhận trước khi thêm route. |

#### C. Rủi ro kỹ thuật khi viết SQL

| # | Mức | Rủi ro | Cách xử lý |
|---|---|---|---|
| C1 | P0 | Chưa biết phiên bản SQL Server cục bộ có hỗ trợ kiểu JSON native hay không. | Dùng `NVARCHAR(MAX)` kèm `CHECK (ISJSON(cot) = 1)`. Cách này chạy được trên cả SQL Server Express lẫn Azure SQL. Cột cần lọc hoặc tìm kiếm thì tách thành cột thường. |
| C2 | P0 | Khóa dòng giỏ của Quyên gồm user, product, options, design, version. Không thể đặt UNIQUE trên cột `NVARCHAR(MAX)`. SQL Server chỉ cho một giá trị NULL trong UNIQUE thường, nên dòng combo (không có design) sẽ bị xung đột. | Băm JSON đã chuẩn hóa thành `options_hash BINARY(32)`. Dùng unique có điều kiện cho dòng thường, và `UNIQUE(user_id, combo_group_id)` riêng cho combo. |
| C3 | P0 | Chưa có cơ chế đảm bảo "phiên bản thuộc đúng thiết kế" và "phiên bản đã đặt không bị sửa". | Đặt `UNIQUE(design_id, version_id)` trên `design_versions`, dùng làm đích của khóa ngoại ghép từ giỏ, đơn và bảng thành phần. Thêm `UNIQUE(design_id, version_no)`. Chốt cách chặn sửa phiên bản đã dùng: bằng trigger hoặc bằng quy ước trong service. |
| C4 | P0 | Chống ghi nhận thanh toán trùng (P5, P10) cần ràng buộc ở tầng CSDL chứ không chỉ ở code. | `UNIQUE(txn_ref)`. `UNIQUE(order_id, attempt_no)`. Unique có điều kiện: tối đa một lần `succeeded` cho mỗi đơn. `UNIQUE(order_id)` cho bảng thu COD và bảng vận chuyển. |
| C5 | P1 | Mã đơn dạng `ML20261207-0001` cần bộ đếm theo ngày an toàn khi có nhiều đơn đặt cùng lúc. | Dùng `SEQUENCE` hoặc bảng đếm có khóa, không dùng `MAX() + 1`. |
| C6 | P1 | Một số dữ liệu được tính từ dữ liệu khác nhưng vẫn lưu riêng: trạng thái tổng hợp của đơn, trạng thái thiết kế của combo, các tổng tiền. | Chỉ cập nhật trong service và transaction. Thêm CHECK trên cùng một dòng: `line_total = (unit_price + surcharge_per_unit) × quantity`, `grand_total = subtotal − discount_total + shipping_fee`, và `grand_total ≥ 0`. |
| C7 | P1 | Miền giá trị các cột chưa có ràng buộc. | `quantity BETWEEN 1 AND 10`. Tiền ≥ 0. SĐT đúng 10 chữ số bắt đầu bằng 0, kiểm tra bằng `NOT LIKE '%[^0-9]%'` (LIKE của SQL Server không hỗ trợ `{9}`). Trạng thái dùng `CHECK IN (...)` cho bản đầu, vì Q11 còn mở. |
| C8 | P1 | Chính sách xóa dữ liệu chưa rõ. | Không dùng `CASCADE DELETE` cho đơn, thiết kế hay thanh toán. Sản phẩm, voucher, tài nguyên, mẫu chỉ ẩn bằng `is_active`. Tài khoản bị khóa chứ không xóa. |
| C9 | P1 | Quy tắc viết SQL của dự án: không `DROP DATABASE`, phải chạy được trên DB trống. | Script chạy lặp lại được (`IF OBJECT_ID(...) IS NULL`). Seed chạy trong transaction, dùng `IDENTITY_INSERT`. Mật khẩu seed dùng giá trị băm giữ chỗ, mật khẩu thật nạp qua biến môi trường (không đưa lên GitHub). Chuỗi tiếng Việt dùng `NVARCHAR` và tiền tố `N'...'`. |

#### D. Số liệu chưa được duyệt: seed phải gắn nhãn dữ liệu thử

| Nội dung | Tình trạng hiện tại | Cách xử lý khi seed |
|---|---|---|
| Phí giao hàng | Quyên dùng 30.000đ cố định (số tạm). Vũ Huy đề xuất ba vùng Z1, Z2, Z3 với mức 30.000, 35.000, 40.000đ, trạng thái `draft`, chờ Huy duyệt. | Seed với `approval_status = 'draft'`, không coi là phí chính thức. |
| Voucher MEMORIA10 (giảm 10%, trần 50.000đ, đơn từ 200.000đ) | Quyên gọi là "voucher mẫu của Cường", Cường ghi là "đề xuất", Q09 chưa chốt. | Đánh dấu là dữ liệu thử. |
| Phụ thu 5.000đ (SP5) và 20.000đ (SP8) | Có trong tài liệu của Kim Anh và Quyên, không có trong `js/products.js`. Theo quyết định kỹ thuật, phải có quyết định hoặc nhãn dữ liệu thử. | Đánh dấu là dữ liệu thử, chờ Kim Anh và Cường xác nhận. |
| Hạn thanh toán đơn VNPay | 24 giờ là con số Quyên đề xuất. Hạn của URL thanh toán chờ Huy. Q11 chưa chốt. | Để NULL hoặc dùng giá trị thử, ghi rõ. |
| Hủy đơn và hoàn tiền (Q10, Q11) | Cường ghi "hủy sau sản xuất chưa chốt". Quyên ghi không cho hủy từ `in_production`. Hai cách này cần Huy chốt. Hai trạng thái `returning` và `returned` chỉ dùng khi quy trình hoàn hàng được chốt. | Không seed dữ liệu hoàn tiền. |
| Các mục nhỏ khác | Lâm Đồng xếp vào Z3 (chờ Huy xác nhận). Combo tính "bán chạy" theo thành phần hay theo bộ (Cường chưa chốt). Thang điểm đánh giá và thời hạn token khôi phục (Q14). Giới hạn độ dài `display_name` và lời nhắn. Mục 5.4 của Cường còn ghi "10 MB vs 15 MB", đã lỗi thời so với 10 MB/ảnh và 20 MiB/PNG (Q04, Q08). | Cập nhật lại theo quyết định Q04 và Q08 trước khi viết API. |
#### Bàn giao: ERD Memoria Lab

##### Trạng thái

Hoàn thành bản vẽ `docs/database/erd.drawio`. Chưa đối chiếu trực tiếp trong draw.io và chưa đối chiếu với `create-tables.sql` đã chạy trên SQL Server.

##### Mô tả ngắn

ERD thể hiện 46 bảng và 89 quan hệ khóa ngoại của cơ sở dữ liệu Giai đoạn 1, sinh từ đặc tả trong `docx` "Đặc tả kiến trúc lớp, đối tượng, quan hệ và cơ sở dữ liệu". Mỗi bảng ghi đủ cột, kiểu dữ liệu, PK, FK, UQ và cờ NULL.

Các bảng được chia thành 9 nhóm theo màu, tương ứng với nhóm A–I trong đặc tả: tài khoản, sản phẩm, thiết kế, giỏ hàng, đơn hàng, voucher, thanh toán, vận chuyển và đánh giá.

Đường nối dùng ký hiệu chân chim ở phía bảng con. Khóa ngoại tới `users` ở các cột người thực hiện hoặc người duyệt được vẽ nét đứt xám.

##### Điều chỉnh so với đặc tả

- Bỏ `music_asset_id` khỏi `memories` theo yêu cầu.
- `order_items.memory_id` là khóa ngoại đơn tới `memories`. Đặc tả ghi khóa ghép `(memory_id, user_id)` nhưng bảng này không có `user_id`; khóa ghép chỉ áp dụng cho `cart_items`.

##### Việc còn mở

- Quy định nghiệp vụ trang kỷ niệm: điều kiện tạo trang, quan hệ một thiết kế với nhiều trang, xóa trang, điều kiện kích hoạt, quyền xem của người xem QR. ERD đang theo đặc tả hiện có (`designs` 1–N `memories`, nhưng `memories.design_id` có UNIQUE trong bản SQL nháp).
- Cần đồng bộ lại đặc tả docx nếu quy định trang kỷ niệm thay đổi.

##### Đầu ra

- `docs/database/erd.drawio`

##### Bước tiếp theo

1. Mở ERD trong draw.io hoặc extension Draw.io của VS Code và kiểm tra bố cục.
2. Đối chiếu danh sách bảng và khóa ngoại với `create-tables.sql` sau khi chạy trên DB trống.
3. Chốt quy định trang kỷ niệm và cập nhật ERD cùng đặc tả nếu có thay đổi.
4. Cập nhật `docs/database/tu-dien-du-lieu.md` theo ERD đã chốt.

## 4. Kết nối và kiểm tra nền tảng

**Loại: GitHub** · **DL: 03/12** · **Bàn giao: Cả nhóm**

Cài đặt và kiểm tra Node.js v26.13.1, npm v11.20.0, Git v2.51.0; sử dụng VS Code chạy source code, `npm run check` và `npm test`. Kiểm tra SQL Server Express, cấu hình TCP/IP, SQL Server Authentication và kết nối bằng SSMS. Cấu hình `.env` riêng, chạy `npm run db:check` để kiểm tra kết nối backend. Thử tạo database phát triển và xác định phương án kết nối chung cho nhóm.

**Kết quả cần điền:**

| Nội dung | Kết quả thực tế |
|---|---|
| Công cụ và phiên bản | Node.js v26.13.1, npm v11.20.0, Git v2.51.0; sử dụng VS Code và SSMS |
| Kiểm tra source code | `npm run check` thành công; `npm test` đạt 31/31 test |
| Kiểm tra SQL Server | Dịch vụ SQL Server (SQLEXPRESS) hoạt động; TCP/IP bật, sử dụng cổng 1433 |
| Kết nối SSMS | Kết nối thành công đến `tcp:localhost,1433` bằng SQL Server Authentication. Truy vấn xác nhận tài khoản `memoria_dev`, giao thức TCP và cổng 1433 |
| Kết nối backend | `npm run db:check` thành công sau khi cấu hình `SQL_TRUST_SERVER_CERTIFICATE=true` cho môi trường local |
| Tạo database | Đã tạo database `MemoriaLab_Dev` thành công trên SQL Server local |
| Cấu hình môi trường | File `.env` đã cấu hình đầy đủ thông tin kết nối, không đưa lên GitHub |
| Phương án làm việc nhóm | Database local không tự chia sẻ khi tải code. Đề xuất triển khai SQL Server trên máy chủ chung để các thành viên cùng kết nối database |
| Phần còn thiếu | Kiểm tra phương án hosting, email và lưu trữ file; phối hợp Huy nếu cần triển khai các dịch vụ này |

**Lưu ý khi thực hiện:**

- **Thiết lập SSMS:** SQL Server cần được cài đặt và dịch vụ `SQL Server (SQLEXPRESS)` phải ở trạng thái Running. Khi kết nối bằng SQL Server Authentication, cần bật chế độ Mixed Mode và sử dụng đúng tài khoản đăng nhập.
- **Địa chỉ kết nối:** Đã kết nối thành công bằng `tcp:localhost,1433`. Cần bật TCP/IP và cấu hình cổng 1433 trong SQL Server Configuration Manager. Nếu kết nối bằng `localhost` không thành công, thử `tcp:localhost,1433`.
- **Xác thực tài khoản:** Windows Authentication và SQL Server Authentication là hai phương thức khác nhau. Khi kiểm tra tài khoản `memoria_dev`, cần chọn SQL Server Authentication để xác nhận đúng tài khoản.
- **Cấu hình backend:** File `.env` phải được tạo từ cấu hình mẫu và điền thông tin SQL Server tương ứng với máy cá nhân. Đối với môi trường local, đã sử dụng `SQL_TRUST_SERVER_CERTIFICATE=true` để xử lý vấn đề chứng chỉ khi kết nối.
- **Quyền database:** Khi tạo database bằng tài khoản SQL riêng, cần đảm bảo tài khoản có quyền tạo database. Database `MemoriaLab_Dev` đã được tạo thành công sau quá trình thiết lập.
- **Làm việc nhóm:** SSMS chỉ là công cụ quản lý SQL Server, không phải nơi lưu trữ database dùng chung. Database hiện tại nằm trên máy local; nếu muốn cả nhóm cùng truy cập dữ liệu, cần thiết lập SQL Server trên máy chủ chung và cấp quyền kết nối cho từng thành viên.
- **Bảo mật:** Không đưa file `.env`, mật khẩu SQL Server hoặc thông tin kết nối nhạy cảm lên GitHub.
## 5. Figma tài khoản và Admin ưu tiên

**Loại: Cả hai** · **DL: 03/12** · **Bàn giao: Quang, Cường**

Đăng nhập/đăng ký/reset/profile/address; Admin layout/danh sách đơn/chi tiết thiết kế. Vanh/Quyên tự kiểm tra trước nộp 03; Yến rà tổng thể 04, họ sửa 05. Không đặt việc nhận cuối 03 và review hoàn tất cũng cuối 03.

**Kết quả cần điền:**

_Chưa điền. Chủ phần việc thay dòng này bằng bảng/nội dung thực tế; ghi phần còn thiếu và người xử lý._

## Nội dung báo cáo riêng

**Loại: Báo cáo** · **DL: 03/12**

Viết 2.7.1–2.7.5 trong [tài liệu nhóm](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit). Không chỉ dán đường dẫn tệp GitHub.
Nêu yêu cầu/quy trình/căn cứ, có bảng/sơ đồ phù hợp; phân biệt thiết kế dự kiến và hiện trạng.
Ghi link tới đúng mục đã viết khi bàn giao. Các ảnh/bảng kỹ thuật cần cả sản phẩm GitHub lẫn diễn giải trong Word được xếp **Cả hai**.

## Xác nhận bàn giao

| Sản phẩm | Link/commit | Người nhận | Dùng từ ngày | Phần còn thiếu |
| --- | --- | --- | --- | --- |
| Chưa bàn giao | | | | |

Phần Figma/sitemap: GitHub giữ link và phiên bản; báo cáo viết 2.5.4/3.1 theo đúng người và giai đoạn trong bảng mục lục. Hạn bản thiết kế không tự biến thành hạn hoàn thiện toàn bộ Chương 3.

## Nơi lập trình sau khi bàn giao đặc tả

Đọc [bản đồ file mới](../architecture/file-map.md). Các điểm nối đã ghi vẫn giữ; xử lý đặt ở tệp con theo trách nhiệm. Người nhận đặc tả không tự đổi cấu trúc dữ liệu/API khi tách file. Hạn và mục báo cáo giữ theo phân công.
