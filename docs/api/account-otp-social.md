# Đăng ký qua email và đăng nhập bằng Google

## Bật trên máy phát triển

1. Sau khi có dbo.users và auth_sessions, chạy backend/database/migrations/auth-otp-social.sql trên SQL Server riêng bằng tài khoản có quyền tạo bảng. Script tạo registration_codes và social_identities nếu chưa có. Không có seed. Cấp quyền đọc, thêm và cập nhật mã cùng quyền đọc, thêm liên kết cho ứng dụng. Với Azure, người quản trị cơ sở dữ liệu áp dụng script trước khi bật tính năng.
2. Đặt cấu hình trong backend/.env hoặc biến môi trường backend. Dùng APP_BASE_URL là địa chỉ frontend mà trình duyệt truy cập, ví dụ http://localhost:3000. Khi triển khai qua Vercel, giữ chuyển tiếp /api tới backend. Dùng khóa riêng từng môi trường.
3. Để bật OTP, đặt REGISTRATION_OTP=true, SESSION_SECRET ngẫu nhiên ít nhất 32 ký tự, BREVO_API_KEY và BREVO_SENDER_EMAIL đã xác minh. Nếu tắt OTP hoặc chưa đặt biến, đăng ký email theo luồng cũ. Khi bật, lỗi gửi thư không tạo tài khoản.
4. Trong [Google Cloud](https://console.cloud.google.com/auth/clients), cấu hình màn hình đồng ý và người dùng thử, tạo OAuth client loại Web application. Thêm URI chuyển hướng http://localhost:3000/api/auth/social/google/callback và URI tương ứng với tên miền HTTPS khi triển khai. Điền GOOGLE_CLIENT_ID và GOOGLE_CLIENT_SECRET.
5. Khởi động lại bằng npm.cmd start tại gốc dự án. Kiểm tra GET /api/auth/social trả Google khi đã cấu hình OAuth và trả cờ otp. Khi dùng start:auth-local, đặt biến trong backend/.env.auth-local và áp dụng script trên đúng SQL thử.

Backend tạo sẵn email OTP dạng HTML và văn bản thuần. Không cần tạo mẫu trên Brevo. Khi APP_BASE_URL dùng HTTPS, thư lấy logo từ /images/logo-memoria-header.png trên cùng tên miền. Với HTTP local, thư dùng tên thương hiệu dạng chữ.

## Hợp đồng và phân quyền

POST /api/auth/register nhận thông tin đăng ký như trước. Khi bật OTP, lần đầu trả 202 với data.otp_required=true. Gửi lại cùng thông tin và otp dạng chuỗi 6 số để tạo tài khoản, trả 201. Bỏ otp để gửi lại sau 60 giây. Mã mới thay mã cũ. Sau 5 phút hoặc 5 lần thử, cần mã mới. SQL lưu HMAC gắn với email. Việc dùng mã và tạo tài khoản cùng giao dịch.

POST /api/auth/social/google/start nhận mode login, register hoặc link (cần phiên Customer). Backend trả data.url, đặt cookie tạm 5 phút và kiểm tra state khi nhận GET /api/auth/social/google/callback. GET /api/auth/social/linked cho Customer kiểm tra đã liên kết Google hay chưa. Không gửi khóa nhà cung cấp về trình duyệt.

Google tạo Customer với Gmail đã xác minh hoặc địa chỉ Google Workspace đã xác minh có hd. Nếu trùng email, đăng nhập bằng cách cũ rồi vào Thông tin tài khoản để liên kết. Admin dùng luồng mật khẩu hiện tại. Khách tạo bằng Google có thể dùng Quên mật khẩu để đặt mật khẩu lần đầu.

## Cửa sổ đăng nhập và ảnh đại diện

Trên máy tính, cửa sổ riêng trả mã kết quả qua BroadcastChannel cùng origin. Trang chính đọc lại phiên qua GET /api/auth/me. Điện thoại hoặc trình duyệt chặn popup dùng chuyển trang. UNLINKED hướng dẫn đăng ký bằng Google hoặc đăng nhập bằng email để liên kết Google trong hồ sơ.

DELETE /api/auth/avatar yêu cầu đúng origin và phiên đăng nhập. Chỉ gỡ avatar_file_id của chủ phiên đang hoạt động, trả avatarChanged bằng true và file_id bằng null. Không cần migration cho thao tác này. Tệp gốc vẫn trong kho R2.

## Nghiệm thu còn lại

Chạy migration nguyên bản hai lần trên database riêng có quyền DDL. Kiểm tra khóa ngoại và quyền ứng dụng. Thử nhận thư thật, gửi lại và hết hạn. Dùng tài khoản thử Google để đăng ký, liên kết, đăng xuất và đăng nhập lại, kiểm tra chuyển về giỏ hàng, hủy xác thực, tài khoản khóa và email trùng. Không lưu mã OTP, cookie hoặc khóa vào ảnh minh chứng.

Migration `auth-otp-social.sql` đã áp dụng từ phiên bản trước được giữ nguyên. Bản cập nhật gỡ Facebook Login không cần chạy thêm SQL; các liên kết Facebook cũ không còn được ứng dụng dùng để xác thực hoặc hiển thị.

Tham khảo [Google OAuth cho web server](https://developers.google.com/identity/protocols/oauth2/web-server).
