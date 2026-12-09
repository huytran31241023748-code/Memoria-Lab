# SQL và dữ liệu thử module tài khoản GĐ2

Bổ sung bộ schema, dữ liệu thử và điểm nối auth. Header khách hiện Đăng nhập/Đăng ký trước tìm kiếm/giỏ hàng; có phiên thay bằng icon người dẫn account.html, không mở menu. account.html chỉ là khung chung chờ nội dung tài khoản, có kiểm tra phiên và đăng xuất; mở lại login không hiện form khi đã đăng nhập. Chủ module tự chạy script và kiểm thử trên SQL Server riêng trước khi bàn giao bản đã chốt; Huy rà và áp dụng bản đã thử lên Azure chung, sau đó chủ module kiểm thử tích hợp lại. Phần tài khoản/phiên/thử sai đã chạy DDL, seed và 15 ca HTTP/T-SQL thật trên SQL Server riêng; script token đã tạo và đối chiếu metadata. Địa chỉ, email và tích hợp Azure còn chưa được kiểm thử, không báo toàn bộ module đã hoàn thành.

## Tệp chạy và phụ thuộc

1. auth-accounts-and-attempts.draft.sql: tạo users/login_attempts; sau đó auth-sessions.draft.sql tạo phiên. Hai tệp đủ phần schema xác thực mốc 18:00, không chờ email/địa chỉ.
2. auth-seed-accounts.sql qua backend/scripts/seed-auth.js: tạo hai Customer và một Admin. Wrapper cần auth-seed-support.js, tiện ích băm/validator/config/mssql trong cùng PR. Mật khẩu nhập riêng qua môi trường, chỉ SQL ID/email giả/role được công bố.
3. auth-password-reset.draft.sql: tạo password_reset_requests, phụ thuộc users/auth_sessions.
4. auth-addresses.draft.sql: tạo địa chỉ với FK users/provinces và unique có lọc cho một mặc định. Chờ provinces của module vận chuyển; kiểu/collation mã tỉnh kế thừa catalog thực tế.
5. auth-seed-addresses.sql qua backend/scripts/seed-auth-addresses.js: thêm hai địa chỉ thuộc Customer A/B đã seed. AUTH_SEED_PROVINCE_CODE phải tồn tại trong danh mục được nhóm công bố.
6. auth-email-outbox.draft.sql: bảng dùng chung đúng QUY ƯỚC CHUNG, phụ thuộc users/orders. Huy/Yến đối chiếu script email đã có để chọn nguồn phù hợp; không dùng outbox auth riêng.
7. auth-verify.sql: chỉ đọc metadata sau từng lượt; core_only=1 kiểm tra 19 cột auth cơ bản, mặc định kiểm tra 43 cột của sáu bảng. Đối chiếu thêm PK/FK/UNIQUE/CHECK/default/collation/IDENTITY trước nghiệm thu.

Chi tiết, điều kiện môi trường, cách chạy và bảng fixture tại backend/database/migrations/auth-handoff.md.

## Dữ liệu dùng tiếp và kết quả mong đợi

- khach.a@example.test, khach.b@example.test: customer/active; admin.qa@example.test: admin/active. Không cố định ID minh họa. Người thử ghi user_id do database riêng cấp; sau khi áp dụng Azure, Huy công bố lại ID trên Azure cho các chủ module. Không dùng ID local thay ID Azure.
- Hai địa chỉ có address_id và user_id riêng; một mặc định mỗi Customer, district NULL, mã tỉnh lấy từ catalog; dữ liệu khác là giả, không giao hàng.
- Không seed phiên/token đang hoạt động hoặc mật khẩu/hash vào repository. Kết nối SQL không thay kiểm thử đăng ký/login và quyền.

## Chạy lại và ảnh hưởng dữ liệu

- Schema chỉ tạo khi thiếu/đối chiếu cấu trúc đã có; không xóa hoặc ghi đè dữ liệu cũ. Huy thống nhất số migration trước merge, giữ baseline của nhóm.
- Hai seed chỉ chạy một lần; gặp email/địa chỉ đã tồn tại thì rollback, không tự sửa mật khẩu/role/mặc định. Đối chiếu dữ liệu trước khi thử lại.
- Email auth dùng email_outbox, event_key giữ nguyên khi gửi lại, chỉ xử lý kind auth; không tác động email đơn. Quên mật khẩu phản hồi chung theo nhóm. Dịch vụ Nodemailer/Gmail SMTP/App Password do Yến bàn, Huy cấu hình; auth không tự thêm thư viện hoặc secret.

## Xác minh và trạng thái

- Quy trình đã chốt: tạo cấu trúc trên database SQL Server riêng bằng SSMS, nạp dữ liệu thử theo hướng dẫn module, cấu hình backend kết nối đúng DB đó và kiểm thử; sửa lỗi ngay trên nhánh chức năng. Khi bản SQL/code/dữ liệu đã thử ổn định, bàn cùng PR tại backend/database/migrations/. Huy rà/áp dụng Azure theo đợt; chủ module tự kiểm thử lại trên Azure, không chuyển trách nhiệm kiểm thử chức năng cho Huy.
- Hai lượt SQL Server riêng và Azure phải ghi riêng môi trường, phiên bản/commit, ca thử, kết quả và bằng chứng tại docs/kiem-thu/ket-qua.csv; lỗi tại docs/kiem-thu/loi-va-kiem-tra-lai.csv. Lưu file trong clone không làm DB riêng nếu backend/.env vẫn trỏ Azure.
- Kết quả hiện tại: npm.cmd run check đạt; npm.cmd test có 104 test, 103 đạt, 1 bỏ qua do quyền symlink Windows, 0 lỗi. Chín ca DOM kiểm tra hai trạng thái header/khung account; Edge headless với SQL local thật có 75 lượt đạt trên chín trang, bốn chiều rộng, hai trạng thái và điều hướng/logout tại account. Bằng chứng tại docs/kiem-thu/bang-chung/auth-header-links-2026-12-09.json; từng ca và giới hạn ghi trong sổ kiểm thử. Runner chạy từng file để giảm cấp phát scrypt giữa các process; giữ nguyên tham số băm và ca request đồng thời.
- SQL Server riêng: 127.0.0.1:14333, instance SQLEXPRESS02, database MemoriaLab_AuthTest. Chạy thành công auth-accounts-and-attempts.draft.sql, auth-sessions.draft.sql, auth-password-reset.draft.sql và thử chạy lại cả ba; seed-auth.js tạo hai Customer/một Admin. ID local A=1, B=2, Admin=3; không dùng làm ID Azure.
- npm.cmd run test:auth-sql: 15/15 đạt, không bỏ qua. Bao phủ lưu đăng ký, băm mật khẩu, email trùng/đăng ký đồng thời, danh tính A/B, quyền Admin, nguồn request, thông báo chung, khóa tài khoản, hết/gia hạn phiên, logout, 5 lần sai/15 phút và sáu lượt sai đồng thời, seed lặp không ghi đè. Admin vào service dashboard còn khung 501: chỉ xác nhận vượt middleware, không nghiệm thu dashboard.
- Đã sửa xung đột collation SQL 468 giữa email bảng tạm seed và users.email; seed thành công sau sửa. auth-verify.sql xác nhận 19 cột auth và 5 cột token khớp, CHECK/FK hiện có được bật và trusted. Bằng chứng tại docs/kiem-thu/bang-chung/auth-sql-local-2026-12-09.json; từng ca/lỗi tại hai sổ CSV. Bản auth đã công bố tại b32b08e; các kết quả trên được chạy trước lượt đồng bộ main 83de52b, không dùng để xác nhận bản tích hợp/Azure.
- backend/.env Azure giữ nguyên. backend/.env.auth-local bị Git bỏ qua chứa cấu hình thử riêng, dùng các lệnh db:check:auth-local/start:auth-local/test:auth-sql; không nộp file cấu hình riêng hoặc mật khẩu. Tài khoản app local chỉ đọc/ghi, không CREATE TABLE/ALTER dbo.
- Azure: chưa chạy tạo bảng/seed hoặc nghiệm thu auth; chưa gửi email thật. Test storage/email giả lập không được ghi thành nghiệm thu SQL. Sau áp dụng, Huy ghi commit/schema/ID fixture/phần còn thiếu trong migrations/README.md; chủ module kiểm thử tích hợp lại trên Azure và ghi kết quả riêng.
- Chưa hoàn tất hồ sơ, CRUD địa chỉ hoặc đổi mật khẩu bằng phiên đăng nhập; các route này còn khung. Không dùng bộ schema hoặc test xác thực để báo toàn bộ nhiệm vụ tài khoản GĐ2 đã hoàn thành. Khôi phục qua email còn phụ thuộc dịch vụ email chung và cấu hình thật.

## Đồng bộ main và khai báo AI

- Giữ hợp đồng auth cùng hợp đồng thanh toán/vận chuyển của main; test route kết hợp chốt quyền 401, auth/VNPay thiếu cấu hình 503 và module chưa làm 501.
- Khai báo AI GĐ2 của phần này chuyển sang docs/ai-usage/pham-dinh-quang/gd2-authentication.md; lịch sử GĐ1 và các thành viên khác trong file chung được giữ theo main.
- Theo bản công bố mới của Huy trong migrations/README.md, baseline 46 bảng và dữ liệu nền đã được áp dụng lên Azure; chưa ghi SHA chính xác của SQL đã chạy, chưa nạp tài khoản thử hoặc nghiệm thu auth. Không tự chạy lại các script tạo bảng trên DB chung.
- Kiểm tra working tree sau ghép main 83de52b vào auth b32b08e: npm run check đạt; npm test có 192 test, 191 đạt, 1 bỏ qua symlink Windows, 0 lỗi. Đây là test Node local trên bản đang merge chưa commit, không phải nghiệm thu SQL/email/Azure sau ghép. Chi tiết tại docs/kiem-thu/ke-hoach-va-mau-kiem-thu.md.
