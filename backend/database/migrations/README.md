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
