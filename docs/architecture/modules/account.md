# account — Tìm đúng file để làm và sửa lỗi

**Trạng thái:** `implemented_refactored` là mã bản nền đã được tách; `adapter` là điểm nối; `not_implemented` là phần phải lập trình theo phân công, chưa phải chức năng hoàn thành. Các adapter frontend chưa gắn vào HTML cũng chưa hoạt động.

**Báo cáo liên quan:** 3.6; 4.3.3. Mã/tệp là phần GitHub; phần giải thích và bằng chứng viết đúng người trong [bảng báo cáo](../../bao-cao/phan-cong-muc-luc.csv). Người làm màn hình con có thể chỉ cung cấp đầu vào cho người viết chính.

**Đầu vào cần phối hợp:** auth. Đây là phụ thuộc nghiệp vụ cần bàn giao theo mốc, không phải xác nhận các module đã gọi nhau hoàn chỉnh.

| Tệp | Người phụ trách | Trách nhiệm | Trạng thái |
| --- | --- | --- | --- |
| [js/account/registration.js](../../../js/account/registration.js) | Quang | Gọi API đăng ký, chuyển đăng nhập khi server tạo tài khoản thành công | `implemented_frontend_unverified_sql` |
| [js/account/login.js](../../../js/account/login.js) | Quang | Gọi API đăng nhập, giữ đích nội bộ hợp lệ | `implemented_frontend_unverified_sql` |
| [js/account/password-reset.js](../../../js/account/password-reset.js) | Quang | Gửi yêu cầu và xác nhận token qua trang khôi phục | `implemented_local` |
| [js/account/profile.js](../../../js/account/profile.js) | Quang | xem/sửa hồ sơ và đổi mật khẩu của chủ phiên | `implemented_local` |
| [js/account/avatar.js](../../../js/account/avatar.js) | Quang | Popup chọn/kéo thả ảnh; tải qua R2 riêng và hoàn tất avatar chính chủ | `implemented_local_pending_r2` |
| [js/account/addresses.js](../../../js/account/addresses.js) | Quang | danh sách và thao tác địa chỉ thuộc tài khoản | `implemented_local` |
| [js/account/index.js](../../../js/account/index.js) | Quang | Xuất các phần account; trang account gắn hồ sơ và địa chỉ qua điểm vào riêng | `adapter_mounted` |
| [js/pages/auth.js](../../../js/pages/auth.js) | Quang | Điểm vào đăng nhập/đăng ký, nối trình điều khiển biểu mẫu | `adapter_mounted` |
| [js/pages/account.js](../../../js/pages/account.js) | Quang | Điểm vào trang account | `adapter_mounted` |

## Cách làm đúng phạm vi

1. Nhận đặc tả/dữ liệu từ giai đoạn trước; mở đúng tệp tại bảng trên.
2. Chỉ đặt xử lý thuộc trách nhiệm tệp; điểm nối chỉ import/export, không dồn nghiệp vụ trở lại.
3. Nếu đổi đầu vào/đầu ra, cập nhật người gọi, đặc tả và test cùng PR.
4. Ghi lỗi theo đường dẫn, hàm, dữ liệu và bước tái hiện; khi sửa kiểm tra phần này và điểm nối liên quan.
5. Đối chiếu báo cáo: nêu file/lớp, luồng dữ liệu, xử lý và kết quả thật; không chỉ chèn link repository.

HTML/CSS Quang phụ trách tại [bảng đường dẫn giao diện](../../website-refinement.md). Giữ các điểm vào JS hiện có; file chưa có được tạo khi triển khai chức năng tương ứng, không tạo bản rỗng hoặc đánh dấu Đạt.

## Phối hợp với backend auth ở GĐ2

Thiết kế phiên, cookie, hợp đồng auth và biến thể kiểm thử nằm tại [module auth](auth.md#chuẩn-bị-triển-khai-gđ2). Phần giao diện tài khoản dùng hợp đồng đã được xác nhận, đối chiếu biểu mẫu/đích sau đăng nhập và trạng thái phiên; không lưu danh tính tự khai để cấp quyền. Trạng thái các file trong bảng trên chỉ cập nhật sau khi triển khai và kiểm tra thực tế.

## Giao diện xác thực GĐ2 — mốc 18:00

HTML/CSS đăng nhập/đăng ký bám ảnh mẫu người phụ trách cung cấp trong nhiệm vụ; chưa khẳng định đã đối chiếu trực tiếp các frame Figma. Không sửa CSS toàn cục hoặc giao diện đã bàn giao của thành viên khác.

| Đường dẫn | Nội dung |
| --- | --- |
| [login.html](../../../login.html) | Đăng nhập, hiện/ẩn mật khẩu, lỗi, đang gửi và xác nhận thành công từ API |
| [register.html](../../../register.html) | Tên bắt buộc, email, điện thoại tùy chọn, mật khẩu 8–16 đủ bốn nhóm và xác nhận; thành công mới chuyển đăng nhập |
| [account.css](../../../css/account.css) | CSS riêng cho form, form lên trước trên mobile, focus và giảm chuyển động; header/footer dùng CSS chung |
| [auth-page.js](../../../js/account/auth-page.js) | Gắn biểu mẫu, thông báo, chống gửi lặp và chuyển trạng thái màn hình |
| [validation.js](../../../js/account/validation.js) | Validation phía giao diện; backend vẫn kiểm tra lại mọi đầu vào |
| [request.js](../../../js/account/request.js) | Dùng API client hiện có, cùng origin, timeout và thông báo lỗi theo mã |
| [navigation.js](../../../js/account/navigation.js) | Chỉ giữ đích `next` nội bộ thuộc danh sách trang đã có; không tự gán giỏ/thiết kế cho tài khoản |

Chạy `npm.cmd run start:auth-local` để thử với DB riêng hiện có, rồi mở `/login.html`, `/register.html`. `npm.cmd start` thông thường vẫn dùng backend/.env. Theo flow header đã chốt, khách thấy Đăng nhập | Đăng ký rồi tìm kiếm và giỏ hàng; người có phiên chỉ thấy icon người rồi tìm kiếm và giỏ hàng. [header.js](../../../js/account/header.js) đọc GET /api/auth/me cùng cookie server để đổi trạng thái, không lấy quyền từ localStorage. Icon là liên kết trực tiếp đến [account.html](../../../account.html), không mở menu. Trang account có hồ sơ, sổ địa chỉ và đổi mật khẩu chính chủ; avatar mặc định, chưa có tải avatar. Khách mở account được đưa đến login giữ next=/account.html. Mở lại login khi có phiên hiện trạng thái đã đăng nhập và có thể đăng xuất; 401 khi trở lại tab/bfcache trả header về hai liên kết khách. Bảy URL chi tiết cũ chuyển tiếp tới trang chi tiết dùng chung. CSS header tại [account-entry.css](../../../css/account-entry.css). Header/footer dùng markup và kiểu chung của trang chủ, giữ menu in đậm và điều hướng mobile theo trang cũ; khi hai liên kết chữ không vừa cùng hàng logo, nhóm tiện ích xuống hàng, giữ đúng thứ tự. Không dùng Live Server khác cổng để thử đăng nhập: frontend/API cần cùng origin và APP_BASE_URL phải đúng origin đang chạy.

Các biểu mẫu gọi API thật, không tạo tài khoản giả trên trình duyệt hoặc lưu mật khẩu/token vào localStorage. Màn hình thành công chỉ xuất hiện khi API xác nhận; tên được chèn bằng text. Đăng nhập kiểm tra định dạng 8–16 đủ bốn nhóm trước so khớp SQL; email chưa đăng ký hoặc mật khẩu không khớp đều báo “Email hoặc mật khẩu không đúng.” Yêu cầu khôi phục dùng phản hồi chung theo QUY ƯỚC CHUNG và xác nhận mới nhất của chủ module ngày 09/12. API xếp việc vào email_outbox, không chờ Brevo.

Link reset có token chuyển sang màn hình đặt lại và bỏ token khỏi thanh địa chỉ; token chỉ giữ trong bộ nhớ để gửi POST xác nhận. `mode=new` chỉ xem giao diện, không chứng minh quyền đổi mật khẩu; tải lại trang sau khi token bị bỏ khỏi URL cần mở lại email. Sau đổi mật khẩu, API trả thông báo email đang chờ gửi; worker xử lý hàng đợi qua Brevo dùng chung. Đã thử token và giao dịch trên SQL riêng với HTTP Brevo giả lập. Một thư thử thật được Brevo tiếp nhận ngày 10/12/2026; chưa xác nhận inbox hoặc luồng reset thật trên môi trường chung.
