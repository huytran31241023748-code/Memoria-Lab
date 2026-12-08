# Quang — Đầu vào giai đoạn 1

**Trạng thái:** đầu vào GĐ1 đã nộp ngày 07/12; cập nhật đối chiếu ngày 08/12 theo [Tab 32](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit?tab=t.mgha787qj4d8) và [QUY ƯỚC CHUNG](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit?tab=t.apc0p7agda47) của nhóm. Các giá trị mới dưới đây là quy ước để triển khai GĐ2, không phải kết quả SQL/API đã chạy ở GĐ1. Middleware nền đã được rà; phiên đăng nhập SQL vẫn chưa có.

Tài liệu này mô tả đầu vào GĐ1 cho tài khoản, quyền truy cập và các module phụ thuộc. Bảng dữ liệu ghi ý nghĩa, kiểu dự kiến, điều kiện bắt buộc, kiểm tra và ví dụ; các quyết định còn mở được đánh dấu tại mục tương ứng.

**Bổ sung thiết kế 08/12:** mục 6 ghi đặc tả kỹ thuật auth và các điểm cần phối hợp. Băm mật khẩu, sinh/kiểm tra mã phiên và bảo vệ cookie là thiết kế nội bộ của module auth, không cần phê duyệt lại từng chi tiết. Chính sách đầu vào/đăng nhập sai, SQL chung, giao tiếp CSRF/API và luồng liên quan module khác giữ trạng thái chờ xác nhận tại đúng mục. Nội dung là đặc tả để triển khai, chưa phải kết quả SQL/API đã chạy.

## 1. Dữ liệu tài khoản và địa chỉ

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Yến và các chủ module**

Tên logic trong đặc tả GĐ1 ánh xạ vào cấu trúc dùng chung mới: `account.id` → `users.user_id`, `address.id` → `addresses.address_id`, `address.account_id` → `addresses.user_id`, `reset_request.*` → `password_reset_requests.*`. Mọi FK tài khoản dùng `user_id`, riêng `memories.owner_user_id` giữ tên theo hợp đồng QR; chúng cùng trỏ một người dùng `INT`. Đây là hợp đồng dữ liệu để viết SQL GĐ2, chưa khẳng định script đã chạy.

### Tài khoản

| Trường logic | Ý nghĩa | Kiểu dự kiến | Bắt buộc | Kiểm tra và phạm vi trả về | Ví dụ thử |
| --- | --- | --- | --- | --- | --- |
| `account.id` → `users.user_id` | Khóa tài khoản | `INT` | Có | Server tạo; cùng định danh với `user_id`/`owner_user_id` ở module nhận | `25` |
| `account.email` | Email đăng nhập | chuỗi | Có | Duy nhất sau chuẩn hóa; chỉ trả cho chính chủ hoặc Admin có quyền; phương án so sánh và độ dài tại mục 6.1 | `khach.a@example.test` |
| `account.password_hash` | Bản băm mật khẩu | chuỗi | Có | Server ghi và so khớp; không trả qua API, không lưu mật khẩu rõ | không đưa vào tài liệu |
| `account.role` | Vai trò | `customer`/`admin` | Có | Server gán; đăng ký công khai chỉ tạo Customer | `customer` |
| `account.display_name` | Tên hiển thị | Unicode | Đề xuất bắt buộc khi đăng ký, mục 6.1 | Chủ tài khoản sửa; đề xuất 1–100 ký tự sau trim | `Khách mẫu A` |
| `account.phone` | Số liên hệ | chuỗi | Đề xuất không bắt buộc khi đăng ký, mục 6.1 | Giữ số 0 đầu; chỉ trả cho chính chủ/Admin có quyền; khác với SĐT người nhận bắt buộc khi giao hàng | `0900000000` |
| `account.status` | Trạng thái sử dụng | `active`/`locked` | Có | Server/Admin có quyền quản lý; tài khoản `locked` không được tạo phiên mới; không nhận từ form công khai | `active` |
| `account.created_at`, `account.updated_at` | Ngày tạo/cập nhật tài khoản | `DATETIME2` UTC | Có | Server ghi; dùng ngày tạo để đối chiếu thống kê khách mới, không nhận từ form | dữ liệu thử |

### Sổ địa chỉ

| Trường logic | Ý nghĩa | Kiểu dự kiến | Bắt buộc | Kiểm tra và phạm vi trả về | Ví dụ thử |
| --- | --- | --- | --- | --- | --- |
| `address.id` → `addresses.address_id` | Khóa địa chỉ | `INT` | Có | Server tạo; chỉ truy cập kèm chủ sở hữu | `51` |
| `address.account_id` → `addresses.user_id` | Chủ sở hữu | `INT` | Có | Lấy từ danh tính đã xác thực, không lấy từ body/query | `25` |
| `address.recipient_name` | Người nhận | Unicode | Có khi dùng giao hàng | Kiểm tra rỗng; chỉ chủ tài khoản xem/sửa | `Người nhận mẫu` |
| `address.phone` | Số người nhận | chuỗi | Có khi dùng giao hàng | Đúng 10 chữ số bắt đầu bằng `0`; ánh xạ sang `recipient_phone` ở checkout | `0900000000` |
| `address.province_code`, `address.ward`, `address.detail` | Mã tỉnh/thành, phường/xã, địa chỉ chi tiết | mã tỉnh, Unicode | Theo hợp đồng địa chỉ | Mã tỉnh phải tồn tại trong danh mục đã duyệt; `address.detail` ánh xạ sang `address_detail`; đơn giữ bản chụp tại lúc đặt | `Địa chỉ thử nghiệm` |
| `address.district` | Quận/huyện | Unicode hoặc `NULL` | Không | Dùng `NULL` nếu địa danh không có cấp quận/huyện | `NULL` |
| `address.is_default` | Địa chỉ mặc định | boolean | Có | Mỗi tài khoản tối đa một địa chỉ mặc định; đề xuất unique có lọc để Huy duyệt khi viết SQL. Cách chuyển/xóa địa chỉ mặc định cần xác nhận trong hợp đồng API | `true` minh họa |

### Phiên đăng nhập, khôi phục mật khẩu và lần đăng nhập sai

Phiên máy chủ qua cookie: trình duyệt giữ mã phiên ngẫu nhiên; SQL chỉ lưu băm của mã. Backend tra phiên ở mỗi request, kiểm tra hạn không hoạt động **30 phút** và hạn tuyệt đối **24 giờ**, rồi mới tạo `req.user = { id, role }` từ tài khoản. Đăng xuất thu hồi phiên; khóa tài khoản hoặc đổi/đặt lại mật khẩu phải làm mất hiệu lực các phiên liên quan. Thuộc tính cookie và cơ chế CSRF cần ghi trong hợp đồng triển khai GĐ2.

| Bảng, trường | Ý nghĩa và kiểu dự kiến | Quy tắc |
| --- | --- | --- |
| `auth_sessions.session_token_hash` | Khóa chính `BINARY(32)` | Băm SHA-256 mã phiên; không lưu hoặc trả mã phiên rõ qua API/log |
| `auth_sessions.user_id` | FK `INT` → `users.user_id` | Một tài khoản có thể có nhiều phiên; chỉ dùng phiên của tài khoản `active` |
| `auth_sessions.created_at`, `expires_at`, `absolute_expires_at` | `DATETIME2` UTC | Server ghi; hạn không hoạt động 30 phút, hạn tối đa 24 giờ; kiểm tra cả hai hạn |
| `auth_sessions.revoked_at` | `DATETIME2` UTC hoặc `NULL` | Thu hồi khi đăng xuất hoặc sự kiện bảo mật liên quan |

### Yêu cầu khôi phục mật khẩu (FR-AUTH-04, Should)

| Trường logic | Ý nghĩa | Kiểu dự kiến | Bắt buộc khi triển khai | Kiểm tra và phạm vi trả về | Ví dụ thử |
| --- | --- | --- | --- | --- | --- |
| `reset_request.account_id` → `password_reset_requests.user_id` | Tài khoản yêu cầu | `INT` | Có | FK → `users.user_id`; không tiết lộ email tồn tại qua phản hồi công khai | `25` |
| `reset_request.token_hash` → `password_reset_requests.token_hash` | Bản băm token dùng một lần | chuỗi băm | Có | Đề xuất khóa chính để Huy duyệt; không lưu token rõ hoặc trả token/hash trong API danh sách | không đưa vào tài liệu |
| `password_reset_requests.created_at` | Thời điểm tạo | `DATETIME2` UTC | Có | Server ghi; tính thời hạn từ thời điểm này | dữ liệu thử |
| `reset_request.expires_at` → `password_reset_requests.expires_at` | Thời điểm hết hạn | `DATETIME2` UTC | Có | Hết hạn sau 30 phút; chỉ dùng trước hạn | 30 phút |
| `reset_request.used_at` → `password_reset_requests.used_at` | Thời điểm đã dùng | `DATETIME2` UTC hoặc `NULL` | Có sau khi dùng | Từ chối dùng lại token; ghi thời điểm dùng | rỗng trước khi dùng |

`login_attempts` lưu `attempt_key`, `failure_count`, `window_started_at` và `blocked_until` trong SQL Server để nhiều phiên chạy trên Vercel dùng chung kết quả. Bảng QUY ƯỚC CHUNG chưa ấn định cách lập `attempt_key`, số lần sai và khoảng thời gian khóa. Mục 6.2 đề xuất cách tính và ngưỡng để nhóm duyệt; các con số đó chưa phải quy ước đã chốt.

API hồ sơ trả `id` (từ `users.user_id`), `email`, `role`, `display_name` và `phone` cho chính chủ; không trả `password_hash`, token hoặc dữ liệu khách khác. Cập nhật hồ sơ chỉ nhận `display_name`/`phone` theo biểu mẫu đã duyệt; đổi email/mật khẩu đi qua luồng xác minh riêng. API địa chỉ luôn lọc theo `users.user_id` trong phiên, chỉ nhận trường địa chỉ được phép và bỏ qua hoặc từ chối `user_id` do client tự khai. Danh sách người dùng của Admin cũng không trả hash/token.

**Dữ liệu thử gửi Yến:** Customer A (`user_id=25`), Customer B (`user_id=26`) và Admin (`user_id=27`) dùng email `example.test`; mỗi Customer có địa chỉ, thiết kế và đơn riêng để thử truy cập chéo. Đây là yêu cầu seed, chưa khẳng định tài khoản/SQL đã được tạo; mật khẩu thử cấp qua môi trường riêng, không đưa vào GitHub.

| Bộ dữ liệu seed ban đầu yêu cầu | Tài khoản giả | Vai trò / trạng thái | Liên kết cần dựng khi module có dữ liệu |
| --- | --- | --- | --- |
| Customer A, ID minh họa 25 | `khach.a@example.test`, tên `Khách mẫu A` | `customer` / `active` | Địa chỉ A, thiết kế A, đơn A thuộc cùng tài khoản A |
| Customer B, ID minh họa 26 | `khach.b@example.test`, tên `Khách mẫu B` | `customer` / `active` | Địa chỉ B, thiết kế B, đơn B tách biệt với A |
| Admin, ID minh họa 27 | `admin.qa@example.test`, tên `Quản trị thử nghiệm` | `admin` / `active` | Dùng thử route Admin; không đăng ký Admin qua form công khai |

ID thực tế do script đã duyệt tạo/đối chiếu; không ghi đè tài khoản sẵn có chỉ để ép về ID ví dụ. Seed tài khoản có thể bàn trước khi các module thiết kế/đơn hoàn thành; liên kết tài nguyên bổ sung theo đợt. Mật khẩu được nạp và băm bằng cùng tiện ích auth trong môi trường riêng, không dùng hash giữ chỗ để tuyên bố đăng nhập đã hoạt động.

Khi đặt hàng, Quyên chụp địa chỉ vào đơn theo FR-ORD-01/FR-AUTH-03; sửa sổ địa chỉ sau đó không đổi đơn cũ. Không dùng các ID/email ví dụ trong bảng làm dữ liệu sản xuất. Thời hạn phiên và token khôi phục đã có trong bảng mới ngày 08/12; cách chuẩn hóa email, ngưỡng trường và giới hạn đăng nhập sai vẫn cần xác nhận trước khi tạo ràng buộc/chính sách tương ứng.

**Cần đối chiếu với Huy/Yến/Quyên/Vũ Huy:** tên cột/quan hệ cuối và thứ tự script SQL; ánh xạ sổ địa chỉ với checkout/vận chuyển theo quy tắc số điện thoại, `province_code` và `district`; cách chuẩn hóa email, chuyển/xóa địa chỉ mặc định và giới hạn đăng nhập sai. Thời hạn phiên/reset lấy theo bảng QUY ƯỚC CHUNG đã xác nhận.

## 2. Quy tắc tài khoản và đánh giá

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Kim Anh, Yến, Cường**

Các quy tắc nghiệp vụ đã có căn cứ được tách khỏi thông số chưa chốt để Kim Anh, Cường và các chủ backend dùng cùng một điều kiện.

| Nghiệp vụ | Quy tắc đã có căn cứ | Điểm chờ xác nhận |
| --- | --- | --- |
| Đăng ký (FR-AUTH-01) | Email không trùng, đầu vào hợp lệ; tài khoản mới là Customer; băm mật khẩu phía server | Quy tắc chuẩn hóa email, độ dài/định dạng từng trường và xác minh email nếu nhóm yêu cầu |
| Đăng nhập/đăng xuất (FR-AUTH-01) | Xác thực bằng dữ liệu server; phiên máy chủ qua cookie lưu băm mã trong SQL; vai trò lấy từ tài khoản; hết hạn sau 30 phút không hoạt động hoặc 24 giờ tuyệt đối; đăng xuất làm phiên cũ mất hiệu lực; đặc tả cookie tại 6.4 | Giao tiếp CSRF, cách chuẩn hóa email, số lần sai và thời gian khóa cần xác nhận trước khi tích hợp GĐ2 |
| Hồ sơ/địa chỉ (FR-AUTH-03) | Chủ tài khoản xem/sửa dữ liệu của mình; Admin cũng chỉ sửa hồ sơ của chính mình qua luồng hồ sơ; địa chỉ đơn đã đặt là snapshot | Trường địa chỉ và định dạng do Yến, Quyên, Vũ Huy đối chiếu |
| Đổi/khôi phục mật khẩu (FR-AUTH-04, Should) | Xác minh chủ tài khoản; token khôi phục dùng một lần, hết hạn sau 30 phút; phản hồi không làm lộ mật khẩu; thu hồi phiên sau khi đổi/đặt lại mật khẩu | Cấu hình dịch vụ email Q02/Q13; cách triển khai luồng cần đối chiếu khi làm GĐ2 |
| Đánh giá (FR-PRD-09) | Customer được đánh giá từng dòng đơn đã hoàn thành mà mình đã mua; điểm 1–5 sao, tối đa một đánh giá cho mỗi khách trên mỗi dòng đơn; API kiểm tra quyền, Admin không đánh giá thay khách | Quyền sửa và kiểm duyệt review còn chờ Q14; Kim Anh và Cường đối chiếu |

Chưa dùng các giá trị minh họa trong bảng dữ liệu làm giới hạn đầu vào hay chính sách sản phẩm.

**Cần chốt với Kim Anh/Cường:** quyền sửa và kiểm duyệt review theo Q14. Thang 1–5 sao và một review trên mỗi dòng đơn đã hoàn thành lấy từ QUY ƯỚC CHUNG; FR-AUTH-04 vẫn ở mức Should.

## 3. Ma trận quyền

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Tất cả chủ module**

Ma trận ghi cả vai trò, chủ sở hữu và trạng thái tài nguyên. Thay ID của khách A bằng ID tài nguyên khách B là ca kiểm tra bắt buộc tại API.

Ký hiệu: **Của mình** yêu cầu ID chủ sở hữu từ server trùng tài khoản trong phiên. **Đúng trạng thái** yêu cầu kiểm tra trạng thái hiện lưu, không tin giá trị client gửi. Quyền Admin chỉ áp dụng cho tác vụ vận hành được giao, vẫn kiểm tra tài nguyên và điều kiện nghiệp vụ.

| Thao tác | Guest | Customer | Admin | Người xem QR | Điều kiện kiểm tra tại server |
| --- | --- | --- | --- | --- | --- |
| Xem sản phẩm công khai, thử Photobooth/Studio | Có | Có | Có | Như Guest | Camera cần người dùng cho phép; thử thiết kế không cấp quyền lưu giỏ |
| Đăng ký/đăng nhập | Có | Đăng nhập lại theo phiên | Đăng nhập theo tài khoản đã cấp | Như Guest | Role không lấy từ biểu mẫu đăng ký |
| Xem/sửa hồ sơ, địa chỉ | Không | Của mình | Hồ sơ của mình; quản lý người dùng qua tác vụ Admin riêng | Không | Đối chiếu chủ sở hữu cả khi thay ID đường dẫn |
| Lưu thiết kế/giỏ, đặt hàng | Đăng nhập trước | Của mình | Không thuộc tác vụ Admin | Không | Giỏ, ảnh, thiết kế thuộc cùng tài khoản; snapshot đơn khi đặt |
| Xem/sửa thiết kế đơn | Không | Của mình, chỉ sửa trong phạm vi yêu cầu sửa và gửi duyệt lại | Duyệt/yêu cầu sửa theo quyền vận hành | Không | Kiểm tra dòng đơn, phiên bản và trạng thái; không ghi đè bản duyệt |
| Xem đơn, trạng thái và ảnh nguồn | Không | Của mình | Theo quyền vận hành | Không | Kiểm tra quyền trên từng đơn/file, không dựa tên file khó đoán |
| Tải PNG phục vụ in | Không | Chưa có quyền | Bản đã duyệt, đúng đơn và trạng thái | Không | Chỉ dùng phiên bản được duyệt theo FR-STU-10/FR-ADM-09 |
| Xem trang kỷ niệm SP7 | Chỉ khi có link, trang `active`, còn hạn và đơn chưa hủy | Chủ trang xem riêng; người khác chỉ xem phần được chia sẻ | Chỉ dữ liệu vận hành được cấp quyền | Như Guest, không cần tài khoản hoặc PIN | QR không mở đơn, thanh toán, thiết kế hoặc ảnh riêng tư; chủ bật sau duyệt và khi đơn đủ điều kiện sản xuất theo Q06–Q07 |
| Gửi đánh giá | Không | Mỗi dòng đơn đã hoàn thành của mình, tối đa một review 1–5 sao | Không thay khách | Không | Kiểm tra `user_id` và `order_item_id` ở API; quyền sửa/kiểm duyệt còn theo Q14 |
| Xác nhận thu COD, xem dữ liệu đối soát | Không | Không; chỉ xem tình trạng thanh toán của đơn mình | Admin | Không | Kiểm tra vai trò tại API, đúng đơn COD và số phải thu từ server; chỉ xác nhận thu đủ có căn cứ mới chuyển `paid` + `collected`. Số thu lệch đưa `payment_status=needs_review`, không đổi `order_status`; giao thành công không tự ghi đã thu. Cách thu/giao lỗi chi tiết còn theo Q10–Q11 |
| Quản lý sản phẩm, người dùng, voucher và đơn | Không | Không | Theo chức năng Admin | Không | Kiểm tra role và trạng thái tài nguyên cho từng thao tác |

Phân quyền COD ở đây là đầu vào cho [quy tắc C1–C8 và trường thu COD](vu-huy-thanh-toan-van-chuyen.md#2-cod-và-đối-soát), không thay quyết định cách thu/đối soát ở Q10–Q11. Màn hình Admin chi tiết đơn đã liệt kê thao tác xác nhận thu; backend vẫn phải kiểm tra vai trò và điều kiện nghiệp vụ, không dựa vào việc nút chỉ hiện cho Admin.

Ca thay ID của Customer A thành tài nguyên Customer B phải bị từ chối với giỏ, hồ sơ, địa chỉ, thiết kế, đơn và ảnh. Tình huống chưa xác thực trả 401; đã xác thực nhưng thiếu quyền trả 403 hoặc phản hồi che giấu tài nguyên theo hợp đồng API được thống nhất. Quyền QR của SP7 đối chiếu theo Q06/Q07 đã chốt trong đặc tả QR; Q11 còn cần chốt trước khi nghiệm thu các mốc hủy/sửa sau đặt.

**Cần đối chiếu với Huy/Vanh/Quyên/Cường/Vũ Huy:** áp dụng [Q06/Q07 đã chốt cho QR SP7](huy-qr-trien-khai.md#13-quy-định-chia-sẻ-và-lưu-dữ-liệu-đã-chốt) ở các module; ghi quyền Admin xác nhận thu COD/đối soát vào hợp đồng route và màn hình; điều kiện thao tác trên đơn, cách xác nhận thu và xử lý sai lệch theo Q10–Q11 vẫn cần chốt.

## 4. Yêu cầu giao diện và tiếp tục thao tác sau đăng nhập

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Yến, Quyên, Vanh**

Bảng dưới đây là đầu vào thiết kế Figma tài khoản và điểm nối Studio/giỏ. Luồng khôi phục mật khẩu thuộc FR-AUTH-04 mức Should.

| Màn hình | Trường và thao tác chính | Lỗi cần hiển thị | Điểm đến khi thành công |
| --- | --- | --- | --- |
| Đăng ký | Email, mật khẩu, xác nhận mật khẩu, tên; điện thoại tùy chọn theo đề xuất mục 6.1 | Thiếu/sai dữ liệu, email trùng; không giữ mật khẩu trong URL | Đề xuất chuyển sang đăng nhập, chưa cấp phiên; chờ duyệt mục 6.5 |
| Đăng nhập | Email, mật khẩu, nút đăng nhập và khôi phục | Sai thông tin, hết phiên, lỗi mạng | Quay về thao tác đang chờ nếu còn hợp lệ |
| Hồ sơ và địa chỉ | Xem/sửa trường được phép; danh sách, thêm/sửa địa chỉ | Địa chỉ không hợp lệ, tài nguyên không thuộc mình | Hồ sơ hoặc checkout với dữ liệu vừa lưu |
| Đổi/khôi phục mật khẩu | Yêu cầu email, mở link khôi phục, đặt mật khẩu mới theo FR-AUTH-04 | Link sai/hết hạn/đã dùng; thông báo yêu cầu email không tiết lộ tài khoản tồn tại | Đăng nhập lại theo cơ chế phiên được chốt |
| Phiên hết hạn | Hiển thị yêu cầu đăng nhập lại | Trạng thái lưu thiết kế/giỏ chưa hoàn tất | Quay lại hành động trước đó sau khi server kiểm tra lại quyền/dữ liệu |

Khi Guest đang thiết kế rồi bấm lưu giỏ, giao diện giữ bản nháp trong phiên hợp lệ theo Q07, ghi nhớ hành động định thực hiện và mở đăng nhập. Đăng nhập thành công thì kiểm tra lại tài nguyên, gắn đúng Customer và chỉ tạo dòng giỏ sau khi server xác nhận. Đăng nhập lỗi không tạo dòng giỏ. Nếu đổi tài khoản, hết hạn phiên hoặc dữ liệu tạm không còn hợp lệ, yêu cầu người dùng chọn/kiểm tra lại trước khi lưu; không tự chuyển ảnh của người khác. Yến và Vanh cần thống nhất cách lưu nháp, Quyên cần xác nhận điểm quay lại giỏ/checkout.

**Cần nhận từ Yến/Vanh/Quyên:** Figma tài khoản, cách giữ bản nháp trong phiên Q07 và điểm quay lại giỏ/checkout để xác nhận màn hình thực tế.

## 5. Cách gắn kiểm tra đăng nhập và quyền

**Loại: GitHub** · **DL: 03/12** · **Bàn giao: Các thành viên backend**

Phần GĐ1 rà chốt quyền nền ở `backend/src/middlewares/` và cách các module gọi chung; phiên SQL và dịch vụ đăng nhập là đầu việc GĐ2. Không coi việc qua middleware là đã kiểm tra quyền sở hữu tài nguyên.

**Kết quả kiểm tra bản nền:**

Hiện `requireAuth` chỉ kiểm tra `req.user`, `requireRole("admin")` chỉ kiểm tra role. Chưa có đăng nhập SQL/session tạo `req.user`; các route nghiệp vụ vẫn trả 501 khi qua chốt quyền. Đây là điểm nối cho GĐ2, chưa được ghi là đã hoàn thành FR-AUTH-01.

Hợp đồng tích hợp đã xác định: sau khi xác thực email/mật khẩu bằng dữ liệu SQL, server tạo phiên, lưu băm mã phiên trong `auth_sessions` và gửi cookie phiên. Thành phần xác thực phía server phải tra phiên ở mỗi request, kiểm tra 30 phút không hoạt động, hạn tuyệt đối 24 giờ, trạng thái `users.status=active` rồi gắn `req.user` tối thiểu gồm `id` từ `users.user_id` kiểu `INT` và `role` lấy từ tài khoản. `requireAuth`/`requireRole` chặn trước controller; service kiểm tra tiếp quyền sở hữu và trạng thái. Đăng xuất phải làm mất hiệu lực phiên cũ. Không lấy ID/role từ body, query, header tự khai hoặc `localStorage`. Thuộc tính cookie đã đặc tả tại 6.4; giao tiếp chống CSRF cần đối chiếu với các chủ module trước tích hợp. Q02 chỉ quyết định các dịch vụ/công nghệ liên quan.

Ví dụ hiện có: `GET /api/cart` dùng `requireAuth`; route Admin dùng `requireAuth` và `requireRole("admin")`. Ba ca chốt quyền tối thiểu là chưa đăng nhập → 401, Customer gọi Admin → 403, Admin qua middleware → controller nghiệp vụ (hiện trả 501). Ca thứ ba chỉ chứng minh chốt quyền, chưa chứng minh nghiệp vụ Admin chạy. Mọi route nhận ID tài nguyên còn phải kiểm tra sở hữu và trạng thái tại service/model, kể cả khi middleware cho qua.

| Đầu vào thử | Cách kiểm tra hiện có | Kết quả bản nền | Giới hạn |
| --- | --- | --- | --- |
| Chưa có `req.user` | `requireAuth` trong `backend/tests/config.test.js` | Middleware trả 401 | Chưa kiểm tra phiên SQL |
| Customer gọi quyền Admin | `requireRole("admin")` trong cùng test | Middleware trả 403 | Role trong test được gắn trực tiếp |
| Admin qua chốt quyền | `requireRole("admin")` trong cùng test | Middleware gọi tiếp | Controller nghiệp vụ còn 501 |

**Bàn giao GĐ1 cho các chủ backend:** dùng `requireAuth` và `requireRole` tại route, tham khảo ba ca trong `backend/tests/config.test.js`; service vẫn phải kiểm tra quyền sở hữu và trạng thái. GĐ2 cần triển khai phiên máy chủ qua cookie và schema tài khoản theo bảng QUY ƯỚC CHUNG để tạo `req.user` từ phiên thật; chủ API cần bổ sung hợp đồng route đổi mật khẩu, xác nhận token khôi phục, sửa/xóa địa chỉ và xác nhận thu COD theo mục B13 của Tab 32. Kết quả GĐ1 chứng minh chốt quyền nền, chưa chứng minh đăng nhập SQL hay quyền sở hữu xuyên module.

## 6. Đặc tả kỹ thuật auth và điểm cần phối hợp

**Loại: GitHub. Ngày bổ sung: 08/12. Trạng thái: đã xác định thiết kế nội bộ; các điểm cần xác nhận ghi riêng; chưa triển khai.**

| Phần | Trạng thái và trách nhiệm |
| --- | --- |
| Băm mật khẩu, sinh/kiểm tra phiên, thuộc tính bảo vệ cookie | Đặc tả kỹ thuật module auth tại 6.3 và bảng cookie 6.4; chủ module thực hiện và kiểm thử. Hiệu năng còn phải đo khi triển khai. |
| Chính sách email, trường nhập, ngưỡng thử sai, đăng ký và địa chỉ mặc định | Phương án tại 6.1, 6.2, 6.5 còn cần xác nhận vì ảnh hưởng định danh, điều kiện sử dụng, biểu mẫu và checkout. |
| Kiểu/khóa SQL, biến môi trường, header CSRF và hợp đồng API dùng chung | Cần Huy/bên nhận đối chiếu trước tích hợp; không tự công bố đã áp dụng lên DB hoặc các module khác. |

Phạm vi là FR-AUTH-01/03/04, NFR-SEC-01/02. Giữ HTML/CSS/JavaScript, Express, `mssql`, SQL Server, vai trò `customer`/`admin`, trạng thái `active`/`locked`, phiên 30 phút không hoạt động/24 giờ tuyệt đối và reset 30 phút dùng một lần. Không nâng FR-AUTH-04 từ Should thành Must. Các ngưỡng mới dưới đây là lựa chọn đề xuất cho dự án, không phải con số bắt buộc do OWASP quy định.

### 6.1. Đầu vào, email và dữ liệu trả về

| Trường | Phương án đề xuất | Dữ liệu SQL dự kiến để duyệt |
| --- | --- | --- |
| `email` | Bắt buộc; trim hai đầu, giới hạn 254 ký tự ASCII, local-part tối đa 64; kiểm tra định dạng hộp thư thông dụng, không khoảng trắng bên trong/ký tự điều khiển. Email quốc tế cần phương án riêng trước khi mở hỗ trợ. | `VARCHAR(254) NOT NULL`, duy nhất theo quy tắc bên dưới |
| `password` | Bắt buộc; 15–128 Unicode code point vì bản đầu chưa có MFA; cho phép khoảng trắng, Unicode và paste, không ép tổ hợp hoa/thường/số/ký hiệu. Không trim, không đổi hoa/thường, không cắt ngắn; từ chối chuỗi vượt ngưỡng trước khi băm. Bổ sung kiểm tra mật khẩu phổ biến bằng danh sách cục bộ được rà nguồn khi triển khai. | Chỉ lưu `password_hash VARCHAR(255) NOT NULL`; không lưu trường mật khẩu rõ |
| `confirm_password` | Form đăng ký bắt buộc nhập và phải trùng mật khẩu; nếu gửi qua API thì backend cũng đối chiếu. | Không có cột SQL |
| `display_name` | Bắt buộc khi đăng ký; trim, 1–100 code point, từ chối ký tự điều khiển. Hiển thị dưới dạng văn bản, không diễn giải HTML. | `NVARCHAR(200) NOT NULL` để chứa tối đa 100 code point kể cả ký tự cần hai đơn vị UTF-16 |
| `phone` | Không bắt buộc khi đăng ký; thiếu hoặc chuỗi rỗng thành `NULL`. Khi có phải đúng 10 chữ số ASCII bắt đầu bằng `0`. | `VARCHAR(10) NULL` |
| `role`, `status`, ID và thời điểm | Server gán `customer`, `active`, ID và UTC khi tạo. Từ chối trường do client tự khai ngoài danh sách cho phép; không âm thầm nhận role/status. | Giữ tên/miền giá trị của bảng chung |

Độ dài và cách nhập mật khẩu tham khảo [OWASP Authentication — Password Strength Controls](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html#implement-proper-password-strength-controls); ngưỡng tối đa 128 là đề xuất riêng của dự án. Với email bản đầu, đề xuất nhận local-part dạng dot-atom ASCII: chữ/số và ký tự đặc biệt hợp lệ của dot-atom, dấu chấm không ở đầu/cuối hoặc liền nhau; domain gồm ít nhất hai nhãn, mỗi nhãn 1–63 chữ/số/dấu gạch ngang và không có gạch ngang ở đầu/cuối. Không nhận tên hiển thị kèm địa chỉ, local-part có dấu nháy kép hoặc domain literal trong bản đầu; cần kiểm tra parser bằng ca hợp lệ/không hợp lệ trước khi tích hợp, không coi kiểm tra định dạng là xác minh quyền sở hữu hộp thư.

**Chính sách so sánh email đề xuất:** coi email đăng nhập là định danh không phân biệt hoa/thường cho cả địa chỉ; lưu giá trị ASCII đã trim và chuyển chữ thường vào cột `users.email` hiện có. Ví dụ ` Khach.A@Example.TEST ` và `khach.a@example.test` là cùng định danh. Giữ dấu chấm và phần `+tag`: `khach.a+in@example.test` là định danh khác `khach.a@example.test`. Dùng cùng một hàm chuẩn hóa cho đăng ký, đăng nhập và reset. Ràng buộc UNIQUE ở SQL phải đồng nhất với phép so sánh này; kiểm tra trùng trong code không thay được UNIQUE khi hai request đồng thời.

OWASP lưu ý local-part có thể phân biệt hoa/thường theo SMTP; việc gộp hoa/thường ở đây là **lựa chọn của ứng dụng cần nhóm duyệt**, có thể gộp hai hộp thư trên nhà cung cấp phân biệt local-part. Phương án này dùng một cột theo schema chung và không giữ bản gốc để hiển thị. Nếu nhóm cần hỗ trợ nhà cung cấp đó hoặc giữ email gốc, phải duyệt chính sách/cột so sánh riêng trước khi nhập dữ liệu; không tự gộp tài khoản cũ. [Nguồn về email](https://cheatsheetseries.owasp.org/cheatsheets/Email_Validation_and_Verification_Cheat_Sheet.html).

`GET /api/auth/me` chỉ trả `{id,email,role,display_name,phone}` cho chủ phiên. `PATCH /api/auth/me` chỉ nhận `display_name`, `phone`; đổi email không nằm trong cập nhật hồ sơ thông thường. API địa chỉ trả trường địa chỉ và `id` của địa chỉ thuộc chủ phiên; không trả dữ liệu của tài khoản khác. Hash mật khẩu, hash/token phiên, thông tin reset và khóa giới hạn đăng nhập không được đưa vào response hoặc log công khai.

**Địa chỉ đề xuất để đối chiếu checkout:** khi tạo, bắt buộc `recipient_name` 1–100 code point, `phone` theo quy tắc 10 số đã có, `province_code` thuộc danh mục nhóm duyệt, `ward` 1–100 và `detail` 1–255 code point sau trim. `district` tùy chọn, tối đa 100, thiếu thành `NULL`; `is_default` là boolean, thiếu thành `false`. SQL dự kiến dùng `NVARCHAR(200)` cho tên/ward/district và `NVARCHAR(510)` cho detail; kiểu/độ dài mã tỉnh theo danh mục chung, không tự đặt mã. Mỗi tài khoản có thể chưa có địa chỉ mặc định nhưng không có hai mặc định. Đề xuất đổi mặc định bằng transaction bỏ cờ cũ rồi đặt cờ mới; xóa địa chỉ mặc định để tài khoản không có mặc định, không tự chọn địa chỉ khác. Duyệt quy trình này cùng bên checkout trước khi viết SQL/API; snapshot đơn cũ không thay đổi.

### 6.2. Giới hạn đăng nhập sai

Đề xuất ngưỡng khởi đầu **5 lần sai trong cửa sổ 15 phút, tạm chặn 15 phút kể từ lần sai thứ 5**. Đây là phương án cân bằng ban đầu để nhóm thử, không phải ngưỡng đã được đo trên môi trường triển khai. OWASP yêu cầu cân nhắc số lần, cửa sổ và thời gian chặn, đồng thời lưu ý nguy cơ kẻ xấu cố tình làm người khác bị chặn. [Nguồn về login throttling](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html#login-throttling).

| Tình huống | Xử lý đề xuất |
| --- | --- |
| Khóa đếm | `attempt_key` là HMAC-SHA-256 của email đã chuẩn hóa, xuất 64 ký tự hex; đề xuất `CHAR(64)` làm PK. Khóa bí mật `AUTH_ATTEMPT_KEY_SECRET` dùng chung giữa các instance, chỉ cấp qua môi trường; cần người quản lý triển khai tiếp nhận. Không đưa email rõ vào khóa/log. |
| Sai mật khẩu/email không tồn tại | Đếm cùng quy tắc; lần đầu bắt đầu cửa sổ, tăng bộ đếm trong SQL bằng thao tác nguyên tử/transaction. Không chỉ đếm trong RAM của một instance. Trả cùng lỗi `401 INVALID_CREDENTIALS`, thông báo chung; dùng phép so sánh hash giả phù hợp để hạn chế lệch thời gian khi email không tồn tại. |
| Chạm ngưỡng | Ghi `blocked_until=now+15 phút`; lần thứ 5 và yêu cầu trong thời gian chặn trả `429 LOGIN_THROTTLED`, `Retry-After` theo thời gian còn lại. Không kéo dài chặn chỉ vì tiếp tục có request. |
| Hết cửa sổ/hết chặn | Nếu chưa bị chặn và `now >= window_started_at+15 phút`, lượt sai mới mở cửa sổ với bộ đếm 1. Khi `now >= blocked_until`, xóa trạng thái chặn/bộ đếm cũ trước khi xử lý lượt mới. Thời gian lấy từ server theo UTC. |
| Đăng nhập thành công | Chỉ cho phép khi không đang bị chặn và `users.status=active`; xóa bộ đếm của định danh đó, cấp mã phiên mới. |
| Admin khóa tài khoản | `users.status=locked` là khóa quản trị, khác thời gian chặn thử sai. Hết 15 phút không tự mở khóa quản trị; kiểm tra trạng thái ở mọi request cần xác thực. |

Huy duyệt kiểu/ràng buộc và thứ tự SQL; chủ auth viết truy vấn và thử request đồng thời. Cơ chế theo định danh vẫn có rủi ro cố tình chặn người khác và tạo nhiều khóa cho email giả; cần phối hợp giới hạn lưu lượng tại môi trường triển khai và dọn bản ghi hết hạn. Ngưỡng lưu lượng/thời hạn dọn chưa được chốt, không coi bảng này là toàn bộ biện pháp chống lạm dụng.

### 6.3. Băm mật khẩu và phiên

Sử dụng `node:crypto.scrypt` bất đồng bộ: `N=131072`, `r=8`, `p=1`, salt ngẫu nhiên 16 byte, kết quả 64 byte; lưu dạng `scrypt$v1$131072$8$1$<salt_base64>$<hash_base64>` trong `password_hash`. Parser chỉ nhận định dạng/tham số được hỗ trợ, không chạy tham số tùy ý từ dữ liệu sai. So khớp hai buffer cùng độ dài bằng `timingSafeEqual`. Đặt `maxmem=256 MiB` cho mỗi phép băm; mặc định Node.js 32 MiB không đủ cho cấu hình này. Phải đo thời gian/bộ nhớ và số phép băm đồng thời trên môi trường Vercel trước khi nghiệm thu triển khai, không tự hạ tham số để qua kiểm thử.

OWASP ưu tiên Argon2id, có scrypt làm phương án thay thế. Module auth chọn scrypt vì Node.js của repo đã cung cấp API ổn định, không cần thêm package; đây chưa phải kết quả so sánh hiệu năng. [OWASP Password Storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html), [Node.js crypto.scrypt](https://nodejs.org/docs/latest-v24.x/api/crypto.html#cryptoscryptpassword-salt-keylen-options-callback).

Mã phiên sinh bằng 32 byte ngẫu nhiên, truyền qua cookie; SQL chỉ giữ SHA-256 theo schema đã có. SHA-256 của mã phiên ngẫu nhiên không được dùng thay hàm băm mật khẩu. Điều kiện hiệu lực là `now < expires_at` **và** `now < absolute_expires_at` và chưa thu hồi, tài khoản còn active. Sau hoạt động hợp lệ, cập nhật `expires_at=min(now+30 phút, absolute_expires_at)`; không cập nhật lại hạn tuyệt đối. Request đồng thời không được làm sống lại phiên đã thu hồi.

### 6.4. Cookie, nguồn request và CSRF

Thiết kế cookie dưới đây áp dụng với frontend và API phục vụ **cùng origin** như `backend/src/app.js` hiện tại; các trang gọi `/api/...`. URL triển khai cụ thể do Huy bàn giao. Không mở CORS có credentials cho mọi domain hoặc tự coi mọi tên miền Preview là tin cậy.

| Môi trường | Đặc tả cookie phiên |
| --- | --- |
| Preview/Production HTTPS | `__Host-memoria_session`; `HttpOnly; Secure; SameSite=Lax; Path=/`; không có `Domain`; `Max-Age` tối đa số giây còn lại đến hạn tuyệt đối 24 giờ |
| Máy phát triển HTTP | `memoria_session_dev`; `HttpOnly; SameSite=Lax; Path=/`, không `Secure`; chỉ dùng localhost trong môi trường development. Không áp dụng ngoại lệ này cho URL công khai. |
| Đăng xuất/hết phiên | Thu hồi trong SQL trước khi xác nhận logout; xóa cookie cùng tên/Path/Domain như khi cấp với `Max-Age=0`. Phiên cũ phải bị từ chối dù trình duyệt vẫn giữ bản sao cookie. |

Sử dụng Lax để hỗ trợ điều hướng GET về website từ VNPay/link ngoài; callback thanh toán vẫn kiểm chữ ký/số tiền ở backend và không phụ thuộc cookie để xác nhận giao dịch. Cookie không chứa ID/role/mật khẩu. [OWASP Session Management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html), [MDN Set-Cookie](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie).

**CSRF cho API JavaScript đề xuất:** mọi POST/PATCH/PUT/DELETE từ trình duyệt, gồm đăng ký/đăng nhập/logout/reset, phải gửi header `X-Memoria-Request: 1`. Backend bắt buộc header này và kiểm tra `Origin` trùng chính xác origin cấu hình tin cậy (`APP_ORIGIN`, gồm scheme/host/port); nếu thiếu Origin thì đối chiếu origin của Referer, thiếu cả hai hoặc `Origin: null` thì từ chối. JSON endpoint chỉ nhận `application/json`; logout gửi `{}`. Upload multipart vẫn phải gửi header/kiểm tra nguồn, không ép multipart thành JSON. Lỗi CSRF trả `403 CSRF_REJECTED` trước thay đổi dữ liệu, không trả thông tin nguồn/secret nội bộ.

Đây là phương án custom header kết hợp kiểm tra nguồn, không dùng header làm danh tính hoặc token bí mật. SameSite chỉ bổ trợ. CORS không được cho origin không tin cậy gửi header kèm credentials. GET/HEAD/OPTIONS không thực hiện thao tác nghiệp vụ thay đổi dữ liệu. Chỉ loại trừ chính xác endpoint VNPay do nhà cung cấp gọi; endpoint đó phải có kiểm tra chữ ký riêng, không miễn toàn bộ `/api/payments`. Nếu chuyển sang form HTML gửi trực tiếp hoặc khác origin, phải rà lại và duyệt cơ chế token CSRF trước khi tích hợp. [OWASP CSRF Prevention — custom headers và kiểm tra Origin](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html).

### 6.5. Luồng tài khoản và hợp đồng để backend dùng chung

Các phản hồi dưới đây là **hợp đồng đề xuất**, dùng envelope chung tại [danh mục API](../api/README.md), chưa mô tả hành vi đang hoạt động.

| Route hiện có | Đầu vào được phép | Thành công đề xuất | Lỗi dự kiến |
| --- | --- | --- | --- |
| `POST /api/auth/register` | `email`, `password`, `display_name`, tùy chọn `phone`, `confirm_password` theo mục 6.1 | `201`, `data.user={id,email,role,display_name,phone}`; tạo Customer active, chưa cấp phiên; giao diện chuyển đăng nhập và giữ đích đang chờ | `400 VALIDATION_ERROR`, `409 EMAIL_IN_USE`; không trả lỗi/constraint SQL thô |
| `POST /api/auth/login` | `email`, `password` | `200`, `data.user` cùng tập trường trên; cookie mới, không tái sử dụng mã phiên Guest; thu hồi phiên hiện tại nếu đổi tài khoản | `400 VALIDATION_ERROR`, `401 INVALID_CREDENTIALS` cho sai thông tin/tài khoản locked, `429 LOGIN_THROTTLED` |
| `POST /api/auth/logout` | `{}` và cookie | `200`, `data=null`; thu hồi phiên hiện tại, xóa cookie; không tự đăng xuất mọi thiết bị | `401 AUTH_REQUIRED` nếu phiên không hợp lệ; trình duyệt vẫn xóa trạng thái hiển thị và cookie được server xóa |
| `GET /api/auth/me` | Cookie; không nhận ID người dùng để chọn hồ sơ | `200`, `data={id,email,role,display_name,phone}` của chủ phiên | `401 AUTH_REQUIRED` nếu không hợp lệ/hết hạn/locked |
| `PATCH /api/auth/me` | Cookie, `display_name` và/hoặc `phone` | `200`, dữ liệu hồ sơ vừa lưu; trường hệ thống không thay đổi | `400 VALIDATION_ERROR` cho trường cấm, đầu vào sai hoặc body không có trường được sửa |
| `GET /api/auth/addresses` | Cookie; không nhận user_id để chọn chủ sở hữu | `200`, `data` là mảng địa chỉ của chủ phiên, mỗi phần tử `{id,recipient_name,phone,province_code,ward,detail,district,is_default}`; có thể rỗng | `401 AUTH_REQUIRED` nếu phiên không hợp lệ |
| `POST /api/auth/addresses` | Cookie và trường địa chỉ mục 6.1; không nhận `id`/`user_id` | `201`, `data` là địa chỉ vừa tạo theo cùng tập trường; server gắn chủ phiên, đặt mặc định trong transaction nếu có yêu cầu | `400 VALIDATION_ERROR`; `401 AUTH_REQUIRED` |
| `POST /api/auth/password-reset` | `email` | Đề xuất `202`, thông báo chung cho email tồn tại/không tồn tại; không trả token qua JSON | `400 VALIDATION_ERROR` cho định dạng sai, lỗi dịch vụ xử lý theo hợp đồng email cần nhận |

Mọi route còn chịu kiểm tra CSRF thích hợp và lỗi SQL tạm thời trả `503` theo quy ước chung. Việc đăng ký báo email trùng có nguy cơ dò email; đây là lựa chọn UX đề xuất cần nhóm duyệt, không áp dụng thông báo này cho đăng nhập/reset. Bản đầu chưa có yêu cầu bắt buộc xác minh email lúc đăng ký: đề xuất không thêm luồng đó vào GĐ1; phải ghi giới hạn email chưa được chứng minh thuộc người đăng ký, không dùng đăng ký làm bằng chứng sở hữu email. Đổi email/xác minh email cần quyết định riêng trước khi triển khai.

Khôi phục khi được triển khai: email chứa link token một lần 30 phút; trang mở link chưa tiêu thụ token, chỉ thao tác xác nhận đặt mật khẩu mới mới tiêu thụ. Ghi mật khẩu mới, đánh dấu token đã dùng và thu hồi toàn bộ phiên trong transaction; hai yêu cầu dùng cùng token chỉ một yêu cầu được thành công. Giao diện trở lại đăng nhập. Đổi mật khẩu yêu cầu phiên hợp lệ và mật khẩu hiện tại, sau thành công thu hồi các phiên và yêu cầu đăng nhập lại. Route xác nhận reset/đổi mật khẩu và sửa/xóa địa chỉ còn phải được duyệt, không tự thêm vào danh mục route đang hoạt động.

Thiết kế/giỏ giữa quá trình: sau đăng nhập chỉ giữ con trỏ đích nội bộ được cho phép; không nhận redirect URL ngoài. Backend xác thực lại chủ sở hữu và phiên bản thiết kế trước khi tạo giỏ; việc gửi lại request phải tránh tạo dòng trùng theo hợp đồng giỏ. Đổi tài khoản không tự gán nháp/giỏ của tài khoản cũ sang tài khoản mới. Thời hạn lưu nháp thực hiện theo Q07 đã được nhóm xác nhận.

### 6.6. Đối chiếu bốn đầu ra GĐ1 và việc cần tiếp nhận

| Đầu ra theo nhiệm vụ | Nơi bàn giao hiện có/bổ sung | Trạng thái và bước tiếp theo |
| --- | --- | --- |
| Tài khoản, địa chỉ, yêu cầu reset; trường được sửa/trả/bảo vệ; điều kiện review | Mục 1–2 và 6.1–6.2; review tại ma trận mục 3 | Có đặc tả, có phương án bổ sung; nhóm duyệt chính sách mới, bên dữ liệu duyệt kiểu/ràng buộc. Sửa/kiểm duyệt review vẫn theo Q14. |
| Khung quyền, phiên/danh tính và yêu cầu màn hình | Mục 3–4, 6.3–6.5 | Cơ chế phiên, danh tính server, ma trận và đặc tả cookie đã có; giao tiếp CSRF/luồng đăng ký còn cần xác nhận; còn nhận frame Figma và đối chiếu giữ nháp với Studio/giỏ. |
| Rà middleware, hướng dẫn và ba ví dụ quyền | Mục 5, `auth.middleware.js`, `role.middleware.js`, `backend/tests/config.test.js` | Có chốt quyền nền và ví dụ dữ liệu kiểm tra; chưa chứng minh đăng nhập SQL. Không cần viết lại middleware để coi đặc tả đã xong. |
| Mẫu kiểm thử chung và yêu cầu seed theo vai trò | [Kế hoạch kiểm thử](../kiem-thu/ke-hoach-va-mau-kiem-thu.md), hai Customer và một Admin tại mục 1 | Có mẫu/12 mã ca; biến thể bổ sung tách tại kế hoạch, không chặn seed ban đầu. Chưa có seed auth chạy được hoặc kết quả ca nghiệp vụ. |

**Bên nhận:** đặc tả GĐ1 gửi bên thiết kế dữ liệu và các chủ backend; quy tắc review cho bên sản phẩm/Admin; màn hình cho bên Figma/Studio/giỏ. Theo phân công cập nhật 07/12, sang GĐ2 chủ auth tự viết/kiểm thử script, Huy kiểm tra cấu trúc/quan hệ/thứ tự và áp dụng lên DB chung; Yến cung cấp pool/email/Figma. Việc gửi đặc tả GĐ1 cho Yến không có nghĩa chờ Yến viết toàn bộ SQL GĐ2.

**Cần xác nhận trước tích hợp:** chính sách email/đầu vào, đăng ký chuyển đăng nhập và chưa xác minh email, ngưỡng thử sai, giao tiếp CSRF và origin triển khai, chuyển/xóa địa chỉ mặc định, kiểu/ràng buộc SQL và các route còn thiếu. Đây là các điểm ảnh hưởng dữ liệu/chính sách hoặc giao tiếp chung theo quy trình repo; không yêu cầu nhóm duyệt lại từng chi tiết băm mật khẩu/sinh phiên/bảo vệ cookie. Hiệu năng scrypt là việc chủ auth phải đo và báo kết quả khi triển khai. `AUTH_ATTEMPT_KEY_SECRET` và `APP_ORIGIN` còn cần người quản lý triển khai tiếp nhận, chưa được thêm vào config hoặc môi trường. Không cần gửi riêng nhiều bản xác thực trùng nhau: công bố một phiên bản đặc tả/API dùng chung và ghi commit khi bàn giao. Nguồn nghiên cứu ở trên là căn cứ kỹ thuật, không thay quyết định nhóm hoặc bằng chứng chạy thực tế.

## Nội dung báo cáo riêng

**Loại: Báo cáo** · **DL: 03/12**

Phần báo cáo GĐ1 đã được viết ở mục 1.3, 2.5.1–2.5.3, 2.5.5 và khung 4.2 của [tài liệu nhóm](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit). Các mục mô tả yêu cầu và thiết kế dự kiến, tách khỏi kết quả đã chạy. Đường dẫn đến từng tab nằm trong bảng bàn giao bên dưới.

**Trạng thái đối chiếu 07/12:** mục [1.3](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit?tab=t.r5vzm08j43si) đã được rà và bổ sung giới hạn Guest/QR; các mục [2.5.1–2.5.3 và 2.5.5](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit?tab=t.m1n5buvdz6h0) và [khung 4.2](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit?tab=t.8qien5xnywbb) đã được viết trong tab riêng của tài liệu nhóm. Nhóm cần rà quyết định Qxx và ma trận quyền trước khi chấp nhận bản báo cáo.

## Xác nhận bàn giao

| Sản phẩm | Link/commit | Người nhận | Dùng từ ngày | Phần còn thiếu |
| --- | --- | --- | --- | --- |
| Mục 1 — Dữ liệu tài khoản/địa chỉ và yêu cầu seed | [Đặc tả trên main](https://github.com/huytran31241023748-code/Memoria-Lab/blob/main/docs/giai-doan-1/quang-tai-khoan-phan-quyen.md#1-dữ-liệu-tài-khoản-và-địa-chỉ) | Yến, Quyên, Vũ Huy | 07/12; đối chiếu 08/12 | Mục 6.1 đã bổ sung phương án chuẩn hóa/đầu vào/mặc định để duyệt; SQL và seed auth chưa chạy |
| Mục 2 — Quy tắc tài khoản và review | Cùng tệp, mục 2 và 6 | Kim Anh, Yến, Cường | 07/12; đối chiếu 08/12 | Đã có đặc tả băm mật khẩu/cookie; giao tiếp CSRF, chính sách thử sai, sửa/kiểm duyệt review Q14 và dịch vụ email còn cần phối hợp |
| Mục 3 — Ma trận quyền | Cùng tệp, mục 3 | Các chủ module; Vũ Huy, Quyên, Cường đối chiếu COD | 07/12 | Đã ghi quyền Admin xác nhận thu COD; cách thu/đối soát Q10–Q11 và quyền Admin chi tiết khác cần chốt; Q06/Q07 đã chốt cho SP7 |
| Mục 4 — Màn hình và tiếp tục sau đăng nhập | Cùng tệp, mục 4 | Yến, Quyên, Vanh | 07/12 | Link Figma tài khoản, cách giữ nháp ngoài QR theo Q07 |
| Mục 5 — Rà chốt quyền middleware nền | [`auth.middleware.js`](https://github.com/huytran31241023748-code/Memoria-Lab/blob/main/backend/src/middlewares/auth.middleware.js), [`role.middleware.js`](https://github.com/huytran31241023748-code/Memoria-Lab/blob/main/backend/src/middlewares/role.middleware.js), [ba ca thử nền](https://github.com/huytran31241023748-code/Memoria-Lab/blob/main/backend/tests/config.test.js) và cách dùng ở mục 5 tệp này | Các chủ backend | 07/12 | Chưa triển khai phiên máy chủ qua cookie và kiểm tra sở hữu tại service |
| Mẫu và 12 ca QA-GD1 | [Kế hoạch trên main](https://github.com/huytran31241023748-code/Memoria-Lab/blob/main/docs/kiem-thu/ke-hoach-va-mau-kiem-thu.md) | Nhóm kiểm thử, bên chuẩn bị dữ liệu và chủ module | 07/12; bổ sung biến thể 08/12 | Ca nghiệp vụ chưa chạy; chỉ biến thể phụ thuộc chính sách/giao tiếp còn mở mới cần xác nhận trước khi dùng làm tiêu chí chính thức |
| Nội dung báo cáo GĐ1 | [Mục 1.3](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit?tab=t.r5vzm08j43si), [mục 2.5](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit?tab=t.m1n5buvdz6h0), [khung 4.2](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit?tab=t.8qien5xnywbb) | Nhóm biên tập báo cáo | 07/12 | Rà lại với quyết định Qxx và kết quả kiểm thử tích hợp |

## Nơi lập trình sau khi bàn giao đặc tả

Đọc [bản đồ file mới](../architecture/file-map.md). Các điểm nối đã ghi vẫn giữ; xử lý đặt ở tệp con theo trách nhiệm. Người nhận đặc tả không tự đổi cấu trúc dữ liệu/API khi tách file. Hạn và mục báo cáo giữ theo phân công.
