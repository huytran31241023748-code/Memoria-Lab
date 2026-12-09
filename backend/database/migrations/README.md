# Cập nhật cơ sở dữ liệu
Từ điều chỉnh 07/12, Huy quản lý cấu trúc CSDL, quan hệ và thứ tự script. Yến bàn giao schema/ERD/script đã làm; giữ nguyên đóng góp và kết quả GĐ1. Sau bản schema đầu, mỗi thay đổi dùng tệp riêng theo module có thứ tự `001-<noi-dung>.sql`; Huy thống nhất số thứ tự trước khi gộp để không trùng.
Ghi điều kiện chạy, thay đổi bảng/cột, ảnh hưởng dữ liệu/API, cách xác minh và hướng khôi phục.
Không sửa riêng DB trên từng máy rồi chỉ gửi mã nguồn. Không có migration nghiệp vụ trong PR dựng khung.

## Baseline dùng chung ngày 09/12/2026 — Huy

**Trạng thái:** đã xây bộ SQL thực thi và kiểm tra ngoại tuyến; chưa chạy DDL/seed trên SQL Server hoặc Azure trong lượt bàn giao này. Không coi file có nội dung hoặc kiểm thử JavaScript đạt là nghiệm thu CSDL thật.

### Chạy trên database thử mới

1. Chủ module dùng SQL Server của mình, mở SSMS bằng tài khoản có quyền tạo cấu trúc và chọn một database thử mới. Không chọn master. Database ứng dụng Azure giữ nguyên cho đến khi Huy thực hiện lượt áp dụng riêng.
2. Mở và Execute [create-tables.sql](../create-tables.sql). File tạo đủ 46 bảng, liên kết và chỉ mục; không tạo database hoặc tài khoản đăng nhập, không xóa dữ liệu. Toàn lượt nằm trong transaction; lỗi thì rollback.
3. Chạy [verify-schema.sql](../verify-schema.sql). Mong đợi 46 dòng bảng đã đối chiếu và không có THROW; kiểm tra 377 cột về kiểu/độ dài/precision/scale/NULL/IDENTITY, cùng FK/CHECK được bật và trusted. Kiểm tra này không thay thử nghiệp vụ hoặc quyền ứng dụng.
4. Chạy [seed.sql](../seed.sql) để nạp danh mục/dữ liệu demo, rồi đọc kết quả: 8 sản phẩm, 2 voucher, 34 tỉnh (Z1=1/Z2=7/Z3=26), 3 biểu phí DRAFT. Chạy lại bỏ qua dữ liệu giống nhau; khác dữ liệu thì dừng/rollback, không UPDATE hoặc xóa dữ liệu cũ.
5. Tự cấu hình backend/.env tới DB này và chạy npm.cmd run db:check rồi npm.cmd start tại gốc repo. Kiểm thử module và ghi môi trường, commit, ca thử thực tế. File .env chỉ cấu hình kết nối, không tạo hoặc chuyển bảng/dữ liệu.

Baseline đánh dấu phiên bản bằng extended property MemoriaLabBaseline=2026-12-09-v1. Nếu DB đã có bảng nghiệp vụ nhưng chưa có dấu này, script dừng trước khi tạo bảng; không xóa bảng của người khác để chạy tiếp. Giữ DB đã có, dùng DB thử mới hoặc soạn migration đối chiếu riêng. Khi cần sửa baseline đã triển khai, dùng migration mới; không đổi file cũ rồi chạy đè.

### Nguồn và thứ tự đã thống nhất

| Phần | Nguồn kế thừa | Cách dùng với baseline |
| --- | --- | --- |
| Tài khoản, phiên, token, địa chỉ, outbox | Hợp đồng và SQL của Quang trong PR #23, mốc b32b08e | Giữ kiểu/độ dài/collation của các cột mà code auth sử dụng. Chưa merge auth nên baseline chưa làm đăng nhập hoạt động. Không chạy lại các bản auth draft để tự ALTER schema. |
| Shipping, payments, COD | [001-shipping-payments-schema.sql](001-shipping-payments-schema.sql) của Vũ Huy | Baseline tạo bảng cha, sau đó thực thi nội dung 001 được nhúng nguyên văn. Không đổi file 001. Không cần chạy 001 thêm lần nữa. |
| Sản phẩm/lựa chọn/ảnh | js/products.js trên main 41098c9 và QUY ƯỚC CHUNG | ID 1–8, giá cơ bản, 24 đường dẫn ảnh; SP1 không QR, chỉ SP7 có QR; SP8 hai thành phần. |
| Voucher, template, tài nguyên | Đặc tả của Cường và QUY ƯỚC CHUNG | Tạo bảng có đủ quan hệ để Cường viết và tự kiểm thử chức năng; không viết thay service voucher/Admin. |
| Vùng/tỉnh/phí mẫu | seed.sql | Seed đã có dữ liệu tương ứng phạm vi 002/003/004. Không chạy chồng các seed cũ: 003 còn mã NULL, 004 còn thời điểm NULL; file cũ giữ làm dấu vết bàn giao. 005 chỉ dùng sau khi có đơn và tài khoản thử hợp lệ. |

Các bảng được tạo trước, khóa ngoại nối sau khi đủ bảng cha; vì vậy không còn vòng chờ orders → shipping → addresses. Khóa cặp design_id/version_id kiểm tra phiên bản thuộc thiết kế. Không CASCADE DELETE dữ liệu nghiệp vụ.

**Nguồn mã tỉnh:** [Phụ lục I Quyết định 19/2025/QĐ-TTg](https://xaydungchinhsach.chinhphu.vn/bang-danh-muc-va-ma-so-cua-34-tinh-thanh-moi-cac-don-vi-hanh-chinh-cap-xa-moi-11925070418263625.htm). Mã giữ dạng chuỗi hai chữ số; tên hiển thị rút gọn theo bộ vận chuyển nhóm. Phân vùng là quy tắc giao hàng đã chốt của nhóm, không phải phân vùng hành chính: Lâm Đồng ở Z3.

### Cường sử dụng ngay phần nào

- Voucher: dùng vouchers, voucher_products, voucher_redemptions; bảng cha users/products/orders đã có. Seed không tạo đơn, mật khẩu hoặc lượt dùng giả. Có thể thử đọc/tính giảm từ danh mục trước; thử giữ/trừ/hoàn lượt với tài khoản/đơn thử hợp lệ khi đã chuẩn bị đủ.
- Hai mã **đã chốt**, không còn chờ Huy chọn mức giảm: MEMORIA10 = 10%, trần 50.000đ, tiền hàng tối thiểu 200.000đ; MEMORIA20K = 20.000đ, tiền hàng tối thiểu 250.000đ. Mỗi mã 100 lượt tổng, 1 lượt/tài khoản; phạm vi all gồm SP8. Bộ seed demo có hiệu lực [01/12/2026, 01/01/2027) UTC; hết kỳ dùng bộ dữ liệu thử mới, không tự ghi lại mã cũ.
- Templates/assets: dùng files, templates, template_products, assets, design_versions, design_version_assets. Không nạp template, đường dẫn preview hoặc file_id giả để báo có tài nguyên thật; chủ phần việc tự chuẩn bị file/mẫu hợp lệ.
- Quang cung cấp cách seed hai khách/một Admin và code auth tại PR #23. Khi chưa merge, lấy cùng phiên bản code/script trong PR nếu cần dùng wrapper seed; không chỉ sao chép một file SQL thiếu bộ băm. Baseline không tạo mật khẩu mặc định và không cấp role Admin.
- Cách voucher nhận transaction/commit/rollback vẫn do Quyên bàn giao. Schema tạo xong không làm checkout.service.js hết notImplemented; Cường không phải chờ checkout để viết và thử riêng hàm kiểm tra điều kiện/tính giảm, nhưng luồng tạo đơn thật còn cần code của Quyên.

### Đối chiếu bảng dữ liệu nhóm cung cấp

Baseline có đủ các trường trong bảng đối chiếu, gồm orders.updated_at. Backend phải gán updated_at=SYSUTCDATETIME() khi sửa đơn; DEFAULT chỉ ghi thời điểm tạo, không tự chạy lại khi UPDATE.

Các trường bổ sung kế thừa migration vận chuyển là shipping_zones.description/created_at, shipping_rates.rate_id, delivery_attempts.delivery_attempt_id/created_at và cod_collections.created_at. Đây là khóa/lịch sử kỹ thuật phục vụ code hiện có; bổ sung vào bảng mô tả thay vì xóa khỏi schema.

Bảng tổng quát cần ghi ngoại lệ DECIMAL(19,2) cho vouchers.value và orders.voucher_value_snapshot; các cột tiền VND khác vẫn DECIMAL(19,0). cod_collections.collection_status có thêm mismatch để ghi nhận thu sai tiền theo code vận chuyển hiện có. Biểu phí seed đúng số tiền đã thống nhất nhưng còn draft; chỉ dùng vào checkout sau lượt phê duyệt thật của Admin.

Các mốc phiên 30 phút, QR 7/180 ngày, 128 bit ngẫu nhiên, chuẩn PNG 300 ppi/lề 3 mm, quyền xem file, trả lượt voucher và điều kiện sản xuất phải được kiểm thử tại service tương ứng. Việc có bảng/cột không xác nhận các chức năng này đã triển khai.

### Những quy tắc phải giữ trong service

SQL tạo cấu trúc và ràng buộc cơ bản, không thay toàn bộ nghiệp vụ. Chủ module kiểm tra quyền sở hữu, SP8 đủ hai thành phần, đúng template/sản phẩm, khóa bản thiết kế đã đặt, chuyển trạng thái hợp lệ, giới hạn lượt voucher và tính lại tiền trong transaction của Quyên. Không dùng trạng thái trong DB để bỏ kiểm tra quyền ở API.

Tiền VND dùng DECIMAL(19,0). Riêng vouchers.value/voucher_value_snapshot dùng DECIMAL(19,2) vì cùng cột chứa phần trăm; CHECK bắt fixed là số nguyên. JSON dùng NVARCHAR(MAX) và ISJSON. Quantity là số nguyên dương, không áp trần 10 cũ. File source tối đa 10.000.000 byte (10 MB), print 20.971.520 byte (20 MiB); kiểm tra MIME/nội dung/ppi thực tế do module upload/export. Hạn/entropy public_code do backend thực thi, CHECK độ dài không chứng minh ngẫu nhiên.

### Khi áp dụng Azure và bàn giao

Huy kiểm tra DB đích rồi chạy cùng thứ tự create-tables → verify-schema → seed bằng tài khoản quản trị. Ghi commit, kết quả thật và phần còn thiếu ở hướng dẫn này và docs/trien-khai/phien-ban.md; không điền trước ngày áp dụng. Chủ module sau đó tự đổi cấu hình sang Azure và kiểm thử tích hợp riêng. Đổi .env local không thay biến môi trường Vercel, merge code không tự chạy SQL.

Biểu phí seed là demo-v1, hiệu lực demo từ 01/12/2026, trạng thái draft, chưa có approved_by/approved_at. Không giả phê duyệt. Không seed thanh toán, COD đã thu, đơn hàng, thiết kế hoặc file cá nhân. Không chạy backup/restore hoặc cấp quyền trong baseline này.

Bản đồ đầy đủ 46 bảng/cột nằm ở [schema-baseline.md](../../../docs/database/schema-baseline.md). Từ điển/ERD GĐ1 giữ nguyên lịch sử; khi lệch bản triển khai, đối chiếu SQL baseline và migration mới, không lấy ghi chú cũ để đổi tên cột.

## Ai thực hiện

| Người | Dữ liệu và trách nhiệm |
| --- | --- |
| Huy | Cấu trúc chung, khóa/quan hệ, thứ tự áp dụng; tự làm dữ liệu trang kỷ niệm; tổng hợp kiểm tra tạo lại/khôi phục CSDL và viết tiếp 3.3.6 |
| Yến | Mã lớp kết nối mssql, pool, cấu hình mẫu/lỗi kết nối; SQL metadata và quyền file của upload; giữ Word 3.3.4 |
| Quang | Tài khoản, quyền, hồ sơ, địa chỉ, token khôi phục |
| Kim Anh | Sản phẩm, biến thể, giá, thuộc tính lọc và đánh giá |
| Vanh | Thiết kế, phiên bản, preview/PNG, hai thiết kế combo |
| Quyên | Giỏ, đơn, dòng đơn, snapshot và bản sửa; điều phối transaction tạo đơn |
| Vũ Huy | Thanh toán, giao dịch, phí và vận chuyển |
| Cường | Voucher/lượt sử dụng, template và tài nguyên; không nhận SQL của toàn nhóm |

## Đầu ra và thứ tự bàn giao

1. Chủ module gửi Huy bảng/cột/khóa/quan hệ cần thêm hoặc sửa, mục đích và người sử dụng. Thống nhất với chủ module bị ảnh hưởng trước khi lập trình phần phụ thuộc; dùng cấu trúc đã chốt không cần duyệt lại từng truy vấn.
2. Chủ module tự viết script và dữ liệu thử, ghi phụ thuộc/thứ tự, cách chạy, ảnh hưởng dữ liệu cũ, kiểm tra và khôi phục. Giữ baseline create-tables.sql/seed.sql; không để nhiều người tự ghi đè cùng một file.
3. Bàn giao Pull Request/commit kèm kết quả tự chạy cho Huy và người sử dụng tiếp. Huy kiểm tra quan hệ, thứ tự và phiên bản; lỗi truy vấn/nghiệp vụ do chủ module sửa. Không ghi thành công nếu script chưa chạy.
4. Huy thiết lập môi trường SQL Server dùng chung và cấu hình kết nối thực tế, tổng hợp kết quả chạy trên DB mới/cập nhật phù hợp. Mỗi người phát triển trên DB riêng theo cùng script; không bắt cả nhóm dùng DB máy Huy hoặc Yến. Merge code không tự chạy SQL và không cấp quyền thay đổi DB Production.
5. SQL dùng cho phần tích hợp ngày 05 phải có trước từ ngày 04; thay đổi bàn cuối 05 dùng từ 06. Module ngày 06 dùng cấu trúc ổn định ngày 05; thay đổi cuối 06 dùng từ 07. Bộ SQL ngày 08 phục vụ triển khai 09; patch SQL 11 phục vụ ứng viên 12 và nghiệm thu 13.

Các ngày là kế hoạch gốc; phần còn thiếu ghi trạng thái/hạn bù thống nhất trước khi bên nhận tích hợp, không ghi hồi tố. Yến và chủ module cung cấp nội dung/bằng chứng để Huy tiếp tục Word 3.3.6; không yêu cầu viết lại phần đã hoàn thành. Quyên bàn cách nhận transaction/rollback ngày 04 cho Cường; voucher tham gia transaction đó, không tự commit đơn. Yến không phải viết lại transaction nghiệp vụ thay Quyên.

## Thiết kế, phiên bản và combo — Vanh

Các script được đặt tên chưa đánh số để Huy thống nhất thứ tự migration toàn nhóm:

1. Chạy các schema đã duyệt cho Users và Products, cùng các bảng Files/Templates và `template_products` mà Studio tham chiếu.
2. Chạy [designs-schema.sql](designs-schema.sql). Script chỉ tạo hoặc kiểm tra `combo_groups`, `designs`, `design_versions` với ID INT, JSON `NVARCHAR(MAX)`/`ISJSON`, và FK tới các module phụ thuộc; không tạo hay sửa bảng thuộc module khác.
3. Sau khi tài khoản `khach.a@example.test`, sản phẩm 7 và template `TPL-QR-01` đang active được cấp bởi các module sở hữu, chạy [designs-seed.sql](designs-seed.sql). Seed không gán cứng ID và không ghi đè phiên bản đã có; thiếu customer thì lỗi, thiếu product/template thì báo `SKIPPED` và không thêm fixture.
4. Ghi lại `design_id`, `version_id`, `user_id`, `product_id`, `template_id` thực tế từ kết quả truy vấn; ID ở DB riêng không mặc định trùng Azure. File ID preview/print được để `NULL` trong draft vì Studio không tạo dữ liệu thuộc module Files.

`combo_group_id` là INT và thiết kế đơn để NULL. `design_versions` dùng `version_id`, `version_no`, `template_id` INT, `physical_size`, `canvas_config_json`, `preview_file_id`, `print_file_id`; `template_id` bắt buộc theo baseline còn hai file ID được NULL khi lưu nháp. JSON tuân theo các key Studio trong [hợp đồng API](../../../docs/api/README.md). Preview/PNG tham chiếu qua `files.file_id`; URL không được lưu trực tiếp trên phiên bản.

**Giới hạn xác minh:** baseline [create-tables.sql](../create-tables.sql) có bảng `dbo.products`, nhưng lượt này chưa chạy migration/seed trên SQL Server hoặc Azure. Không công bố ID thiết kế/phiên bản thực tế trước khi seed thành công trên DB có customer, sản phẩm và template hợp lệ.

API Studio hiện chỉ lưu `preview_file_id`/`print_file_id` đã có trong Files hoặc `NULL`; không ghi file, không tạo hàng Files và chưa cung cấp URL tải ảnh. Route đọc file trả 501 đến khi module Files bàn giao adapter và kiểm tra quyền truy cập.

## Bộ SQL và dữ liệu thử auth GĐ2

Xem [phiếu bàn giao](auth-handoff.md) và [nội dung PR của module](auth-pr-description.md). Theo thẻ QUAN TRỌNG GĐ2, chủ module tự chạy cấu trúc/seed và kiểm thử chức năng trên SQL Server riêng trước khi bàn giao bản đã chốt. SQL, dữ liệu thử, wrapper và backend/UI đi cùng PR trên nhánh chức năng hiện tại. Huy rà và áp dụng bản đã thử lên Azure chung theo đợt; chủ module tự kiểm thử tích hợp lại sau công bố sẵn sàng. Không cần chờ Huy tạo bảng Azure mới bắt đầu tự thử, không tự chạy cấu trúc/seed vào DB nhóm.

DB riêng phải thực sự khác DB chung: kiểm tra server/database trong SSMS và cấu hình backend đang dùng, dùng tài khoản cục bộ và đúng cổng TCP thực tế. Clone chỉ tách mã nguồn, không tách dữ liệu. Hai lượt SQL Server riêng và Azure phải ghi riêng môi trường, phiên bản/commit và kết quả tại docs/kiem-thu/ket-qua.csv; không coi test giả lập là đã chạy SQL. Lượt 09/12 trên MemoriaLab_AuthTest đã chạy/rerun schema tài khoản, thử sai, phiên và token; seed hai Customer/một Admin, 15/15 ca HTTP/T-SQL đạt. Xem [bằng chứng local](../../../docs/kiem-thu/bang-chung/auth-sql-local-2026-12-09.json). Địa chỉ/email và lượt Azure chưa chạy; bảng sẵn sàng Azure dưới đây giữ nguyên trạng thái chờ xác nhận.

| Phần | Tệp | Phụ thuộc |
| --- | --- | --- |
| Tài khoản, thử sai | [auth-accounts-and-attempts.draft.sql](auth-accounts-and-attempts.draft.sql) | Database đã được phép |
| Phiên | [auth-sessions.draft.sql](auth-sessions.draft.sql) | users |
| Dữ liệu hai Customer/một Admin | [auth-seed-accounts.sql](auth-seed-accounts.sql), wrapper [seed-auth.js](../../scripts/seed-auth.js) | users và cấu hình seed riêng; không chạy lặp |
| Token khôi phục | [auth-password-reset.draft.sql](auth-password-reset.draft.sql) | users/auth_sessions |
| Địa chỉ | [auth-addresses.draft.sql](auth-addresses.draft.sql) | users và provinces do phần vận chuyển bàn |
| Dữ liệu địa chỉ A/B | [auth-seed-addresses.sql](auth-seed-addresses.sql), wrapper [seed-auth-addresses.js](../../scripts/seed-auth-addresses.js) | Tài khoản thử, addresses, mã tỉnh thực tế trong danh mục; không chạy lặp |
| Email dùng chung | [auth-email-outbox.draft.sql](auth-email-outbox.draft.sql) | users/orders; đối chiếu với script email Yến đã có, không tạo bảng riêng cho auth |
| Xác minh chỉ đọc | [auth-verify.sql](auth-verify.sql) | core_only=1: 19 cột auth; =0: 43 cột cả địa chỉ/reset/email |

Các tên .draft chưa được tự đánh số migration toàn nhóm; Huy thống nhất thứ tự trước khi gộp. Không sửa baseline create-tables.sql/seed.sql. Seed nhận mật khẩu từ môi trường riêng, bind hash vào SQL; kết quả chỉ công bố ID SQL cấp/email giả/role hoặc ID địa chỉ, không công bố mật khẩu/hash/token.

### Bản ghi sẵn sàng Azure do bên triển khai cập nhật

| Phần | Tệp/commit đã áp dụng | Bảng và dữ liệu đã có | ID fixture đã công bố | Phần còn thiếu | Trạng thái |
| --- | --- | --- | --- | --- | --- |
| Auth tài khoản/phiên | Chưa xác nhận | Chưa xác nhận | Chưa seed | Huy rà/áp dụng và công bố quyền đọc ghi | Chờ áp dụng |
| Địa chỉ | Chưa xác nhận | Chưa xác nhận | Chưa seed | provinces, schema địa chỉ và mã tỉnh thử | Chờ phụ thuộc |
| Reset/email | Chưa xác nhận | Chưa xác nhận | Không seed token đang hoạt động | email_outbox, dịch vụ email chung/cấu hình/worker | Chờ phụ thuộc |

Chỉ ghi đã áp dụng Azure khi có kết quả thật; bảng này không chặn việc chủ module tự tạo/test DB riêng. SQL kết nối được không chứng minh có bảng/dữ liệu hay SMTP hoạt động. Chủ module cập nhật kết quả đọc/ghi thật trên DB riêng trước khi bàn giao, rồi ghi lượt Azure riêng sau khi môi trường chung được công bố sẵn sàng tại docs/kiem-thu/ket-qua.csv; bản ghi này không thay báo cáo Word.
## Upload metadata

`006-uploads-files-schema.sql` chạy sau `create-tables.sql` và `verify-schema.sql`; **không phụ thuộc dữ liệu thử COD trong 005**. Với baseline 46 bảng, script giữ nguyên cột, dữ liệu và khóa ngoại đã có, bổ sung CHECK, unique storage_key, default pending và index còn thiếu. Với database thử chỉ có users, script vẫn có thể tạo files mới.

- Baseline dùng purpose VARCHAR(16), DATETIME2(7); bản upload cũ dùng VARCHAR(20), DATETIME2(3) cũng được chấp nhận. Không đổi kiểu cột hoặc độ chính xác thời gian của bảng đã có.
- Kiểm tra khóa ngoại theo quan hệ thực tế, không yêu cầu đổi FK_base_files_7 thành FK_files_users.
- CHECK/UNIQUE áp dụng cả dữ liệu cũ. Nếu vi phạm, transaction rollback toàn bộ; không xóa/sửa dữ liệu tự động. Báo tên lỗi và tệp/commit để chủ module xử lý riêng.
- Chạy lại không tạo thêm bảng, dòng dữ liệu hoặc ràng buộc cùng tên. Giữ các CHECK cũ của baseline. Không đưa migration vào build/start/deploy.

**Thử trên database riêng trước:** chạy bộ 46 bảng → verify-schema.sql → 006 → chạy lại 006 → verify-schema.sql. Sau đó chạy phép thử trong `backend/tests/uploads-schema.sql.test.js` bằng tài khoản quản trị local (lệnh bên dưới). Phép thử tạo dữ liệu tạm trong transaction rồi rollback; bộ đếm IDENTITY có thể tăng dù dữ liệu đã rollback. Không chạy phép thử trên database chung/Production.

```powershell
# Chạy tại thư mục gốc dự án. .env.upload-local là file riêng trong backend, không commit.
# Cấu hình SQL_SERVER/SQL_DATABASE/... tới database LOCAL thử nghiệm bằng quyền tạo bảng.
$env:UPLOAD_SQL_TEST_DATABASE_CONFIRM="MemoriaLab_SchemaTest"
node --env-file=backend/.env.upload-local --test backend/tests/uploads-schema.sql.test.js
```

File cấu hình riêng tuân theo backend/.env.example; không dùng cấu hình Azure cho phép thử trên. Kiểm tra file cấu hình được Git bỏ qua trước khi lưu mật khẩu. `UPLOAD_SQL_TEST_DATABASE_CONFIRM` phải khớp database thử được chọn và kết nối phải là máy local.

**Áp dụng Azure sau khi thử đạt:** Huy dùng tài khoản quản trị, xác nhận đúng MemoriaLab_Dev trên Azure rồi chạy create-tables.sql → verify-schema.sql → 006 → seed.sql → verify-schema.sql. Nếu create-tables.sql báo database có cấu trúc không khớp, dừng đối chiếu; không xóa bảng để chạy tiếp. Ghi commit, database, thời điểm, kết quả thực tế vào bản ghi bàn giao. Chưa có kết quả SQL của bản sửa này thì không ghi đã nghiệm thu.

`files.status`: pending, ready, failed, deleted; purpose: source, preview, print, share_copy, music. API khách chỉ upload source. Không seed file/object R2 giả; SQL thành công không thay kiểm thử auth/R2/email hay upload thực tế.
