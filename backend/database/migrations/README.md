# Cập nhật cơ sở dữ liệu
Từ điều chỉnh 07/12, Huy quản lý cấu trúc CSDL, quan hệ và thứ tự script. Yến bàn giao schema/ERD/script đã làm; giữ nguyên đóng góp và kết quả GĐ1. Sau bản schema đầu, mỗi thay đổi dùng tệp riêng theo module có thứ tự `001-<noi-dung>.sql`; Huy thống nhất số thứ tự trước khi gộp để không trùng.
Ghi điều kiện chạy, thay đổi bảng/cột, ảnh hưởng dữ liệu/API, cách xác minh và hướng khôi phục.
Không sửa riêng DB trên từng máy rồi chỉ gửi mã nguồn. Không có migration nghiệp vụ trong PR dựng khung.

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
3. Bàn PR/commit có thể chạy được cho Huy và bên nhận. Huy kiểm tra quan hệ, thứ tự và phiên bản; lỗi truy vấn/nghiệp vụ do chủ module sửa. Không ghi thành công nếu script chưa chạy.
4. Huy thiết lập môi trường SQL Server dùng chung và cấu hình kết nối thực tế, tổng hợp kết quả chạy trên DB mới/cập nhật phù hợp. Mỗi người phát triển trên DB riêng theo cùng script; không bắt cả nhóm dùng DB máy Huy hoặc Yến. Merge code không tự chạy SQL và không cấp quyền thay đổi DB Production.
5. SQL dùng cho phần tích hợp ngày 05 phải có trước từ ngày 04; thay đổi bàn cuối 05 dùng từ 06. Module ngày 06 dùng cấu trúc ổn định ngày 05; thay đổi cuối 06 dùng từ 07. Bộ SQL ngày 08 phục vụ triển khai 09; patch SQL 11 phục vụ ứng viên 12 và nghiệm thu 13.

Các ngày là kế hoạch gốc; phần còn thiếu ghi trạng thái/hạn bù thống nhất trước khi bên nhận tích hợp, không ghi hồi tố. Yến và chủ module cung cấp nội dung/bằng chứng để Huy tiếp tục Word 3.3.6; không yêu cầu viết lại phần đã hoàn thành. Quyên bàn cách nhận transaction/rollback ngày 04 cho Cường; voucher tham gia transaction đó, không tự commit đơn. Yến không phải viết lại transaction nghiệp vụ thay Quyên.

## Thiết kế, phiên bản và combo — Vanh

Các script được đặt tên chưa đánh số để Huy thống nhất thứ tự migration toàn nhóm:

1. Chạy bộ schema auth đã duyệt, gồm `dbo.users.user_id INT`, rồi chạy script schema sản phẩm tạo `dbo.products.product_id INT`.
2. Chạy [designs-schema.sql](designs-schema.sql), tạo `dbo.design_combos`, `dbo.designs` và `dbo.design_versions` với FK tới users/products. Script dừng nếu thiếu bảng phụ thuộc hoặc khóa không phải `INT`; không tạo bảng cha giả.
3. Chạy seed tài khoản Quang qua wrapper của Quang nếu Customer A chưa có. Sau khi xác nhận sản phẩm 7 tồn tại, chạy [designs-seed.sql](designs-seed.sql). Seed tìm `khach.a@example.test`, không gán cứng `user_id`; product 7 vắng thì ghi SKIPPED và không thêm thiết kế. Lệnh trả `design_id`, `version_id`, `user_id`, `product_id`, `version_number` cùng URL để bên nhận ghi lại.
4. Chạy lại seed không ghi đè thiết kế/phiên bản đã có. Không ép ID fixture và không dùng ID SQL Server local thay ID trên Azure. Ảnh seed là asset công khai sẵn có tại `/images/products/product-07.jpg` và `/images/5.png`; cả hai file nguồn nằm trong `images/` và được `npm run build` đưa vào `public/`.

`combo_group_id` là `INT`. `design_combos` chỉ nhóm các thiết kế SP8; mỗi thiết kế thành phần có `component_no` 1 hoặc 2 và FK ghép đảm bảo đúng chủ sở hữu/sản phẩm. Dịch vụ tạo đủ hai thành phần combo chưa thuộc ba endpoint persistence đang bàn giao. `canvas_json` lưu JSON Konva `Stage` trong `NVARCHAR(MAX)`; phiên bản dùng `version_no` trong SQL và API trả `version_number`. Ảnh URL sinh từ API lưu riêng theo từng phiên bản và chỉ phục vụ qua route đã xác thực.

**Giới hạn xác minh:** nhánh hiện tại có schema/seed auth và chứng cứ Customer A local (`user_id=1` trên `MemoriaLab_AuthTest`), nhưng chưa có script hoặc bảng `dbo.products` trong repository. Vì vậy không áp dụng migration/seed thiết kế vào DB auth local hay Azure, không tạo bảng Products giả và không công bố ID thiết kế/phiên bản trước khi chạy thành công trên DB có Products thật. Huy cần thống nhất số migration và xác nhận bộ Products trước khi áp dụng.

Ảnh do khách tải lên không được ghi vào `public/`: local adapter mặc định lưu tại `backend/storage/designs/` với quyền hệ điều hành hạn chế và URL `/api/designs/:designId/assets/:versionNumber/:kind` kiểm tra phiên/ownership. `backend/storage/` bị Git loại trừ. Vercel không có kho bền vững đã cấu hình; endpoint lưu ảnh trả 503 trên Vercel cho tới khi Yến bàn giao adapter storage bền vững và Huy cấu hình. Không coi ổ đĩa Function hoặc public CDN là kho lưu ảnh khách/file in.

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
