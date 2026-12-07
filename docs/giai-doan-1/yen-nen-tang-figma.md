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

#### 6.3. Kiểm tra HTTP server

Do cổng 3000 đang bị chiếm dụng, server được chạy thử trên cổng 3001.

| Endpoint | Kết quả | Đánh giá |
|---|---|---|
| `GET /api/health` | 200 | Server hoạt động |
| `GET /api/ready` | 503 `DB_UNAVAILABLE` | Chưa xác minh kết nối SQL do thiếu `backend/.env` |
| `GET /api/products` | 501 `NOT_IMPLEMENTED` | Module chưa triển khai |
| `GET /api/does-not-exist` | 404 `API_NOT_FOUND` | Xử lý route không tồn tại đúng |
| `POST /api/auth/login` – JSON sai | 400 `INVALID_JSON` | Xử lý lỗi cú pháp đúng |

**Kết luận kiểm thử:** Bộ khung khởi động và xử lý lỗi đúng theo thiết kế. Tuy nhiên, chưa xác nhận được kết nối SQL Server thực tế và các API nghiệp vụ chưa được triển khai.

### 7. Quy tắc quản lý và cập nhật SQL/Database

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

### II. Tổng hợp vấn đề và mức độ ưu tiên

| STT | Hạng mục | Vấn đề tồn đọng | Ảnh hưởng | Ưu tiên | Hướng xử lý |
|:---:|---|---|---|:---:|---|
| 1 | CSDL & SQL (#1, #7) | Chưa có schema SQL Server và seed dữ liệu thực thi cho 8 sản phẩm, cấu hình, quyền... | Chặn phát triển và kiểm thử nghiệp vụ thực tế | **P0** | Yến và đầu mối DB chốt schema; hoàn thiện `create-tables.sql`, `seed.sql` và từ điển dữ liệu |
| 2 | Cấu hình & kết nối DB (#3, #6) | Thiếu `backend/.env`; `/api/ready` trả 503; cổng 3000 bị chiếm dụng | Chưa xác minh kết nối DB thực tế | **P0** | Tạo `.env` từ `.env.example`, chạy `npm run db:check`, kiểm tra `/api/ready` trên cổng phù hợp |
| 3 | Nghiệp vụ 13 module (#1, #2) | Module còn `not_implemented`; thiếu transaction, snapshot, tính tiền, VNPay/COD, QR và duyệt file in | Chưa đáp ứng luồng nghiệp vụ hoàn chỉnh | **P1** | Triển khai tuần tự Auth/Catalog → Design/Upload → Cart/Voucher/Order/Payment → Admin/QR |
| 4 | Kiến trúc & Validator (#2, #5) | Validator chưa gắn vào routes; service/model chưa hoàn thiện | Dữ liệu đầu vào và nghiệp vụ chưa được kiểm soát đầy đủ | **P1** | Hoàn thiện luồng Route → Validator → Controller → Service → Model |
| 5 | Migration & sao lưu (#7) | Chưa có migration thực thi; tài liệu backup/restore còn mẫu | Nguy cơ lệch schema hoặc mất dữ liệu | **P2** | Chuẩn hóa migration, quy trình xác minh, hoàn thiện và thử nghiệm backup/restore |
| 6 | Tài liệu & kiểm thử (#1, #6) | Tài liệu còn SQLite/Sequelize; test mới kiểm tra hợp đồng khung | Dễ gây hiểu nhầm, thiếu kiểm chứng nghiệp vụ | **P2** | Đồng bộ tài liệu SQL Server; bổ sung test nghiệp vụ, phân quyền và xử lý lỗi theo từng module |

---

### III. Kết luận bàn giao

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

_Chưa điền. Chủ phần việc thay dòng này bằng bảng/nội dung thực tế; ghi phần còn thiếu và người xử lý._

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
