# Quang — Đầu vào giai đoạn 1

**Trạng thái:** đầu vào GĐ1 đã nộp ngày 07/12; rà phạm vi ngày 08/12 theo nhiệm vụ GĐ1 được giao và [QUY ƯỚC CHUNG](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit?tab=t.apc0p7agda47) của nhóm. Các bảng dưới đây là đặc tả bàn giao; middleware nền đã được rà bằng dữ liệu kiểm tra. Đăng nhập SQL hoàn chỉnh được thực hiện ở GĐ2.

Tài liệu này mô tả đầu vào GĐ1 cho tài khoản, quyền truy cập và các module phụ thuộc. Bảng dữ liệu ghi ý nghĩa, kiểu dự kiến, điều kiện bắt buộc, kiểm tra và ví dụ; các quyết định còn mở được đánh dấu tại mục tương ứng.

**Căn cứ bàn giao:** bốn nhiệm vụ gồm dữ liệu và quy tắc sử dụng; khung quyền và yêu cầu màn hình; rà middleware dùng chung; mẫu kiểm thử và yêu cầu seed. Mục 6 đối chiếu nơi bàn giao cho từng nhiệm vụ.

## 1. Dữ liệu tài khoản và địa chỉ

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Yến và các chủ module**

Tên logic trong đặc tả GĐ1 ánh xạ vào cấu trúc dùng chung mới: `account.id` → `users.user_id`, `address.id` → `addresses.address_id`, `address.account_id` → `addresses.user_id`, `reset_request.*` → `password_reset_requests.*`. Mọi FK tài khoản dùng `user_id`, riêng `memories.owner_user_id` giữ tên theo hợp đồng QR; chúng cùng trỏ một người dùng `INT`. Đây là hợp đồng dữ liệu để viết SQL GĐ2, chưa khẳng định script đã chạy.

### Tài khoản

| Trường logic | Ý nghĩa | Kiểu dự kiến | Bắt buộc | Kiểm tra và phạm vi trả về | Ví dụ thử |
| --- | --- | --- | --- | --- | --- |
| `account.id` → `users.user_id` | Khóa tài khoản | `INT` | Có | Server tạo; cùng định danh với `user_id`/`owner_user_id` ở module nhận | `25` |
| `account.email` | Email đăng nhập | chuỗi | Có | Duy nhất sau chuẩn hóa; chỉ trả cho chính chủ hoặc Admin có quyền | `khach.a@example.test` |
| `account.password_hash` | Bản băm mật khẩu | chuỗi | Có | Server ghi và so khớp; không trả qua API, không lưu mật khẩu rõ | không đưa vào tài liệu |
| `account.role` | Vai trò | `customer`/`admin` | Có | Server gán; đăng ký công khai chỉ tạo Customer | `customer` |
| `account.display_name` | Tên hiển thị | Unicode | Theo biểu mẫu tài khoản được duyệt | Chủ tài khoản sửa; kiểm tra dữ liệu rỗng/định dạng theo biểu mẫu, hiển thị an toàn dưới dạng văn bản | `Khách mẫu A` |
| `account.phone` | Số liên hệ | chuỗi | Theo biểu mẫu tài khoản được duyệt | Giữ số 0 đầu; chỉ trả cho chính chủ/Admin có quyền; số người nhận phải có khi giao hàng | `0900000000` |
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
| `address.is_default` | Địa chỉ mặc định | boolean | Có | Mỗi tài khoản tối đa một địa chỉ mặc định theo QUY ƯỚC CHUNG; bản thiết kế SQL chung thể hiện ràng buộc tương ứng | `true` minh họa |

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
| `reset_request.token_hash` → `password_reset_requests.token_hash` | Bản băm token dùng một lần | chuỗi băm | Có | Dùng định danh yêu cầu reset; khóa/ràng buộc vật lý thể hiện trong schema chung; không lưu token rõ hoặc trả token/hash qua API danh sách | không đưa vào tài liệu |
| `password_reset_requests.created_at` | Thời điểm tạo | `DATETIME2` UTC | Có | Server ghi; tính thời hạn từ thời điểm này | dữ liệu thử |
| `reset_request.expires_at` → `password_reset_requests.expires_at` | Thời điểm hết hạn | `DATETIME2` UTC | Có | Hết hạn sau 30 phút; chỉ dùng trước hạn | 30 phút |
| `reset_request.used_at` → `password_reset_requests.used_at` | Thời điểm đã dùng | `DATETIME2` UTC hoặc `NULL` | Có sau khi dùng | Từ chối dùng lại token; ghi thời điểm dùng | rỗng trước khi dùng |

`login_attempts` gồm `attempt_key`, `failure_count`, `window_started_at`, `blocked_until` theo QUY ƯỚC CHUNG. Dữ liệu kiểm soát thử sai dùng chung ở SQL Server, không phụ thuộc RAM của một instance. Cách tính khóa và ngưỡng cụ thể được xử lý trong thiết kế/triển khai GĐ2.

API hồ sơ trả `id` (từ `users.user_id`), `email`, `role`, `display_name` và `phone` cho chính chủ; không trả `password_hash`, token hoặc dữ liệu khách khác. Cập nhật hồ sơ chỉ nhận `display_name`/`phone` theo biểu mẫu đã duyệt; đổi email/mật khẩu đi qua luồng xác minh riêng. API địa chỉ luôn lọc theo `users.user_id` trong phiên, chỉ nhận trường địa chỉ được phép và bỏ qua hoặc từ chối `user_id` do client tự khai. Danh sách người dùng của Admin cũng không trả hash/token.

**Dữ liệu thử gửi Yến:** Customer A (`user_id=25`), Customer B (`user_id=26`) và Admin (`user_id=27`) dùng email `example.test`; mỗi Customer có địa chỉ, thiết kế và đơn riêng để thử truy cập chéo. Đây là yêu cầu seed, chưa khẳng định tài khoản/SQL đã được tạo; mật khẩu thử cấp qua môi trường riêng, không đưa vào GitHub.

| Bộ dữ liệu seed ban đầu yêu cầu | Tài khoản giả | Vai trò / trạng thái | Liên kết cần dựng khi module có dữ liệu |
| --- | --- | --- | --- |
| Customer A, ID minh họa 25 | `khach.a@example.test`, tên `Khách mẫu A` | `customer` / `active` | Địa chỉ A, thiết kế A, đơn A thuộc cùng tài khoản A |
| Customer B, ID minh họa 26 | `khach.b@example.test`, tên `Khách mẫu B` | `customer` / `active` | Địa chỉ B, thiết kế B, đơn B tách biệt với A |
| Admin, ID minh họa 27 | `admin.qa@example.test`, tên `Quản trị thử nghiệm` | `admin` / `active` | Dùng thử route Admin; không đăng ký Admin qua form công khai |

ID thực tế do script đã duyệt tạo/đối chiếu; không ghi đè tài khoản sẵn có chỉ để ép về ID ví dụ. Seed tài khoản có thể bàn trước khi các module thiết kế/đơn hoàn thành; liên kết tài nguyên bổ sung theo đợt. Mật khẩu được nạp và băm bằng cùng tiện ích auth trong môi trường riêng, không dùng hash giữ chỗ để tuyên bố đăng nhập đã hoạt động.

Khi đặt hàng, Quyên chụp địa chỉ vào đơn theo FR-ORD-01/FR-AUTH-03; sửa sổ địa chỉ sau đó không đổi đơn cũ. Không dùng ID/email ví dụ làm dữ liệu sản xuất. Thời hạn phiên và reset theo QUY ƯỚC CHUNG ngày 08/12; các lựa chọn triển khai chi tiết được theo dõi tại tài liệu GĐ2.

**Điểm nối dữ liệu:** đặc tả này bàn cho bên thiết kế SQL và các chủ module; sổ địa chỉ ánh xạ với checkout/vận chuyển qua `recipient_phone`, `address_detail`, `province_code` và `district`. Bản schema/script chung thể hiện tên cột, khóa và thứ tự áp dụng theo phân công của từng giai đoạn.

## 2. Quy tắc tài khoản và đánh giá

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Kim Anh, Yến, Cường**

Các quy tắc nghiệp vụ đã có căn cứ được tách khỏi thông số chưa chốt để Kim Anh, Cường và các chủ backend dùng cùng một điều kiện.

| Nghiệp vụ | Quy tắc đã có căn cứ | Điểm chờ xác nhận |
| --- | --- | --- |
| Đăng ký (FR-AUTH-01) | Email không trùng, đầu vào hợp lệ; tài khoản mới là Customer; băm mật khẩu phía server | Quy tắc chuẩn hóa email, độ dài/định dạng từng trường và xác minh email nếu nhóm yêu cầu |
| Đăng nhập/đăng xuất (FR-AUTH-01) | Xác thực bằng dữ liệu server; phiên máy chủ qua cookie lưu băm mã trong SQL; vai trò lấy từ tài khoản; hết hạn sau 30 phút không hoạt động hoặc 24 giờ tuyệt đối; đăng xuất làm phiên cũ mất hiệu lực | Giao tiếp CSRF, cách chuẩn hóa email, số lần sai và thời gian khóa theo dõi trong thiết kế triển khai GĐ2 |
| Hồ sơ/địa chỉ (FR-AUTH-03) | Chủ tài khoản xem/sửa dữ liệu của mình; Admin cũng chỉ sửa hồ sơ của chính mình qua luồng hồ sơ; địa chỉ đơn đã đặt là snapshot | Trường địa chỉ và định dạng do Yến, Quyên, Vũ Huy đối chiếu |
| Đổi/khôi phục mật khẩu (FR-AUTH-04, Should) | Xác minh chủ tài khoản; token khôi phục dùng một lần, hết hạn sau 30 phút; phản hồi không làm lộ mật khẩu; thu hồi phiên sau khi đổi/đặt lại mật khẩu | Cấu hình dịch vụ email Q02/Q13; cách triển khai luồng cần đối chiếu khi làm GĐ2 |
| Đánh giá (FR-PRD-09) | Customer được đánh giá từng dòng đơn đã hoàn thành mà mình đã mua; điểm 1–5 sao, tối đa một đánh giá cho mỗi khách trên mỗi dòng đơn; API kiểm tra quyền, Admin không đánh giá thay khách | Quyền sửa và kiểm duyệt review còn chờ Q14; Kim Anh và Cường đối chiếu |

Chưa dùng các giá trị minh họa trong bảng dữ liệu làm giới hạn đầu vào hay chính sách sản phẩm.

**Cần chốt với Kim Anh/Cường:** quyền sửa và kiểm duyệt review theo Q14. Thang 1–5 sao và một review trên mỗi dòng đơn đã hoàn thành lấy từ QUY ƯỚC CHUNG; FR-AUTH-04 vẫn ở mức Should.

## 3. Ma trận quyền

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Tất cả chủ module**

Ma trận ghi cả vai trò, chủ sở hữu và trạng thái tài nguyên. Thay ID của khách A bằng ID tài nguyên khách B là ca kiểm tra bắt buộc tại API.

Ký hiệu: **Của mình** yêu cầu ID chủ sở hữu từ server trùng tài khoản trong phiên. **Đúng trạng thái** yêu cầu kiểm tra trạng thái hiện lưu, không tin giá trị client gửi. Phiên Admin làm việc ở `admin.html` và `admin-account.html`. Tác vụ quản trị dùng API riêng, vẫn kiểm tra tài nguyên và điều kiện nghiệp vụ.

| Thao tác | Guest | Customer | Admin | Người xem QR | Điều kiện kiểm tra tại server |
| --- | --- | --- | --- | --- | --- |
| Xem sản phẩm ở cửa hàng, thử Photobooth/Studio | Có | Có | Dùng mục sản phẩm trong khung quản trị | Như Guest | Giao diện cửa hàng chuyển phiên Admin về khung quản trị. Nội dung công khai vẫn phục vụ khách/QR. Camera cần người dùng cho phép |
| Đăng ký/đăng nhập | Có | Đăng nhập lại theo phiên | Đăng nhập theo tài khoản đã cấp | Như Guest | Role không lấy từ biểu mẫu đăng ký |
| Xem/sửa hồ sơ, đổi avatar và đổi mật khẩu | Không | Của mình trong trang tài khoản khách | Của mình trong trang Tài khoản Admin | Không | API lấy tài khoản từ phiên và xác minh quyền sở hữu file avatar. Đổi mật khẩu kiểm tra mật khẩu hiện tại |
| Xem/thêm/sửa/xóa sổ địa chỉ | Không | Của mình | Không | Không | API yêu cầu vai trò Customer và kiểm tra quyền sở hữu |
| Lưu thiết kế, quản lý giỏ, đặt hàng và thanh toán như khách | Đăng nhập trước với thao tác cần phiên | Của mình | Không | Không | API yêu cầu vai trò Customer. Giỏ, ảnh, thiết kế thuộc cùng tài khoản. Đơn giữ phiên bản độc lập |
| Xem/sửa thiết kế đơn | Không | Của mình, chỉ sửa trong phạm vi yêu cầu sửa và gửi duyệt lại | Duyệt/yêu cầu sửa theo quyền vận hành | Không | Kiểm tra dòng đơn, phiên bản và trạng thái; không ghi đè bản duyệt |
| Xem đơn, trạng thái và ảnh nguồn | Không | Của mình | Qua chức năng vận hành trong khung quản trị | Không | API khách yêu cầu Customer. API quản trị yêu cầu Admin và kiểm tra quyền trên từng đơn/file |
| Chuyển trạng thái xử lý đơn | Không | Không; chỉ xem trạng thái đơn của mình | Chuyển lần lượt `approved` → `in_production` → `handed_over` → `completed` khi đủ điều kiện | Không | API kiểm tra phiên Admin, VNPay đã `paid`, không có yêu cầu hủy và điều kiện file in; `handed_over` yêu cầu vận chuyển `shipping` hoặc `delivered`, `completed` yêu cầu `delivered`. Ghi lịch sử; không tự đổi trạng thái thanh toán hoặc hoàn tiền. Chi tiết và giới hạn tại [API trạng thái đơn](../api/admin-order-status.md) |
| Hủy đơn chờ thanh toán; yêu cầu hủy đặt in | Không | Tự hủy đơn VNPay của mình khi chưa thanh toán; yêu cầu hủy đơn đã thanh toán trước sản xuất | Duyệt hoặc từ chối yêu cầu đang chờ trước sản xuất | Không | Máy chủ kiểm tra chủ đơn và trạng thái; lưu người xử lý và lý do. Từ chối gỡ cờ chờ. Callback VNPay đến sau hủy phải đối soát; hủy đơn đã trả không đồng nghĩa đã hoàn tiền |
| Tải PNG phục vụ in | Không | Chưa có quyền | Bản đã duyệt, đúng đơn và trạng thái | Không | Chỉ dùng phiên bản được duyệt theo FR-STU-10/FR-ADM-09 |
| Xem trang kỷ niệm SP7 | Chỉ khi có link, trang `active`, còn hạn và đơn chưa hủy | Chủ trang xem riêng; người khác chỉ xem phần được chia sẻ | Chỉ dữ liệu vận hành được cấp quyền | Như Guest, không cần tài khoản hoặc PIN | QR không mở đơn, thanh toán, thiết kế hoặc ảnh riêng tư; chủ bật sau duyệt và khi đơn đủ điều kiện sản xuất theo Q06–Q07 |
| Gửi đánh giá | Không | Mỗi dòng đơn đã hoàn thành của mình, tối đa một review 1–5 sao | Không thay khách | Không | Kiểm tra `user_id` và `order_item_id` ở API; quyền sửa/kiểm duyệt còn theo Q14 |
| Xem phản hồi của cửa hàng trên đánh giá | Có, tại sản phẩm | Có, tại sản phẩm | Xem trong quản trị | Như Guest khi xem sản phẩm | Chỉ công khai phản hồi gắn với đánh giá đang hiển thị; đánh giá bị ẩn không được trả qua API công khai |
| Gửi/sửa phản hồi của cửa hàng | Không | Không | Có, trong quản trị | Không | API kiểm tra phiên Admin và nguồn yêu cầu; mỗi đánh giá có một phản hồi, lần lưu sau cập nhật phản hồi hiện có |
| Xác nhận thu COD, xem dữ liệu đối soát | Không | Không; chỉ xem tình trạng thanh toán của đơn mình | Admin | Không | Kiểm tra vai trò tại API, đúng đơn COD và số phải thu từ server; chỉ xác nhận thu đủ có căn cứ mới chuyển `paid` + `collected`. Số thu lệch đưa `payment_status=needs_review`, không đổi `order_status`; giao thành công không tự ghi đã thu. Cách thu/giao lỗi chi tiết còn theo Q10–Q11 |
| Xóa tài khoản | Không | Chỉ tự xóa bằng OTP | Không | Không | Xác thực OTP của chủ phiên, ẩn danh hồ sơ và giữ lịch sử đơn |
| Quản lý sản phẩm, người dùng, voucher và đơn | Không | Không | Theo chức năng Admin | Không | Kiểm tra role và trạng thái tài nguyên cho từng thao tác |

Phân quyền COD ở đây là đầu vào cho [quy tắc C1–C8 và trường thu COD](vu-huy-thanh-toan-van-chuyen.md#2-cod-và-đối-soát), không thay quyết định cách thu/đối soát ở Q10–Q11. Màn hình Admin chi tiết đơn đã liệt kê thao tác xác nhận thu; backend vẫn phải kiểm tra vai trò và điều kiện nghiệp vụ, không dựa vào việc nút chỉ hiện cho Admin.

Hai dòng phản hồi đánh giá là cập nhật cho chức năng Admin về sau; không thay quyết định còn mở về khách sửa đánh giá trong Q14. API và phụ thuộc migration được ghi tại [quản lý đánh giá Admin](../api/admin-reviews.md).

Ca thay ID của Customer A thành tài nguyên Customer B phải bị từ chối với giỏ, hồ sơ, địa chỉ, thiết kế, đơn và ảnh. Tình huống chưa xác thực trả 401; đã xác thực nhưng thiếu quyền trả 403 hoặc phản hồi che giấu tài nguyên theo hợp đồng API được thống nhất. Quyền QR của SP7 đối chiếu theo Q06/Q07 đã chốt trong đặc tả QR; Q11 còn cần chốt trước khi nghiệm thu các mốc hủy/sửa sau đặt.

**Cần đối chiếu với Huy/Vanh/Quyên/Cường/Vũ Huy:** áp dụng [Q06/Q07 đã chốt cho QR SP7](huy-qr-trien-khai.md#13-quy-định-chia-sẻ-và-lưu-dữ-liệu-đã-chốt) ở các module; ghi quyền Admin xác nhận thu COD/đối soát vào hợp đồng route và màn hình; điều kiện thao tác trên đơn, cách xác nhận thu và xử lý sai lệch theo Q10–Q11 vẫn cần chốt.

## 4. Yêu cầu giao diện và tiếp tục thao tác sau đăng nhập

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Yến, Quyên, Vanh**

Bảng dưới đây là đầu vào thiết kế Figma tài khoản và điểm nối Studio/giỏ. Luồng khôi phục mật khẩu thuộc FR-AUTH-04 mức Should.

| Màn hình | Trường và thao tác chính | Lỗi cần hiển thị | Điểm đến khi thành công |
| --- | --- | --- | --- |
| Đăng ký | Email, mật khẩu, tên và các trường theo biểu mẫu được duyệt; gửi đăng ký | Thiếu/sai dữ liệu, email trùng; không giữ mật khẩu trong URL | Thông báo thành công và chuyển tiếp theo luồng tài khoản được triển khai ở GĐ2 |
| Đăng nhập | Email, mật khẩu, nút đăng nhập và khôi phục | Sai thông tin, hết phiên, lỗi mạng | Customer quay về thao tác đang chờ nếu hợp lệ. Admin vào khung quản trị hoặc trở lại trang Tài khoản Admin |
| Tài khoản Admin | Xem/sửa hồ sơ và đổi mật khẩu, có lối trở lại khung quản trị | Hết phiên, lỗi lưu hồ sơ, mật khẩu hiện tại sai | Giữ người dùng trong khu quản trị. Logo chỉ hiển thị nhận diện |
| Hồ sơ và địa chỉ | Xem/sửa trường được phép; danh sách, thêm/sửa địa chỉ | Địa chỉ không hợp lệ, tài nguyên không thuộc mình | Hồ sơ hoặc checkout với dữ liệu vừa lưu |
| Đổi/khôi phục mật khẩu | Yêu cầu email, mở link khôi phục, đặt mật khẩu mới theo FR-AUTH-04 | Link sai/hết hạn/đã dùng; thông báo yêu cầu email không tiết lộ tài khoản tồn tại | Đăng nhập lại theo cơ chế phiên được chốt |
| Phiên hết hạn | Hiển thị yêu cầu đăng nhập lại | Trạng thái lưu thiết kế/giỏ chưa hoàn tất | Quay lại hành động trước đó sau khi server kiểm tra lại quyền/dữ liệu |

### Phản hồi biểu mẫu đăng nhập

| Trường hợp | Backend xử lý | Giao diện phản hồi |
| --- | --- | --- |
| Bỏ trống email hoặc mật khẩu | Từ chối vì thiếu dữ liệu, không tạo phiên | Nhắc nhập trường còn thiếu |
| Email sai định dạng | Từ chối dữ liệu đầu vào trước xác thực | Nhắc nhập email đúng định dạng |
| Mật khẩu sai định dạng | Từ chối nếu dưới 8 hoặc trên 16 ký tự, thiếu chữ hoa, chữ thường, số hoặc ký tự đặc biệt; không trim/cắt mật khẩu | Báo tại ô mật khẩu: “Mật khẩu phải có 8–16 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt.” |
| Email chưa đăng ký | Xác thực thất bại, không tạo phiên | “Email hoặc mật khẩu không đúng.” |
| Email đã đăng ký, mật khẩu đúng định dạng nhưng không khớp | So khớp bản băm thất bại, không tạo phiên | “Email hoặc mật khẩu không đúng.” |
| Email và mật khẩu đều đúng | Tạo phiên từ dữ liệu SQL và trả thông tin hiển thị được phép | Chuyển sang trạng thái đã đăng nhập |
| Sai thông tin xác thực nhiều lần | Bộ đếm SQL: 5 lần trong 15 phút thì chặn 15 phút; đây là chính sách đã xác nhận khi triển khai GĐ2 | Báo thử lại sau; không ghi đã nghiệm thu SQL nếu chỉ mới thử local |
| Lỗi hệ thống hoặc không truy cập được SQL | Trả lỗi hệ thống, không xác nhận đăng nhập thành công | Báo không thể đăng nhập lúc này và cho thử lại |
| Phiên hết hạn hoặc đã đăng xuất | Từ chối chức năng yêu cầu đăng nhập, không cấp lại quyền từ danh tính client tự khai | Trở về trạng thái khách và xóa thông tin cá nhân đang hiển thị |

Trong bản 18h, đăng ký/đăng nhập dùng cùng quy tắc email và mật khẩu đã xác nhận; backend kiểm tra lại dữ liệu. Đúng định dạng không đồng nghĩa đã có tài khoản hoặc đã xác minh quyền sở hữu email. Hồ sơ/reset/email thuộc task sau, không triển khai từ bảng phản hồi này.

Khi Guest đang thiết kế rồi bấm lưu giỏ, giao diện giữ bản nháp trong phiên hợp lệ theo Q07, ghi nhớ hành động định thực hiện và mở đăng nhập. Đăng nhập thành công thì kiểm tra lại tài nguyên, gắn đúng Customer và chỉ tạo dòng giỏ sau khi server xác nhận. Đăng nhập lỗi không tạo dòng giỏ. Nếu đổi tài khoản, hết hạn phiên hoặc dữ liệu tạm không còn hợp lệ, yêu cầu người dùng chọn/kiểm tra lại trước khi lưu; không tự chuyển ảnh của người khác. Yến và Vanh cần thống nhất cách lưu nháp, Quyên cần xác nhận điểm quay lại giỏ/checkout.

**Cần nhận từ Yến/Vanh/Quyên:** Figma tài khoản, cách giữ bản nháp trong phiên Q07 và điểm quay lại giỏ/checkout để xác nhận màn hình thực tế.

## 5. Cách gắn kiểm tra đăng nhập và quyền

**Loại: GitHub** · **DL: 03/12** · **Bàn giao: Các thành viên backend**

Phần GĐ1 rà chốt quyền nền ở `backend/src/middlewares/` và cách các module gọi chung; phiên SQL và dịch vụ đăng nhập là đầu việc GĐ2. Không coi việc qua middleware là đã kiểm tra quyền sở hữu tài nguyên.

**Kết quả kiểm tra bản nền:**

Hiện `requireAuth` chỉ kiểm tra `req.user`, `requireRole("admin")` chỉ kiểm tra role. Chưa có đăng nhập SQL/session tạo `req.user`; các route nghiệp vụ vẫn trả 501 khi qua chốt quyền. Đây là điểm nối cho GĐ2, chưa được ghi là đã hoàn thành FR-AUTH-01.

Hợp đồng tích hợp đã xác định: sau khi xác thực email/mật khẩu bằng dữ liệu SQL, server tạo phiên, lưu băm mã phiên trong `auth_sessions` và gửi cookie phiên. Thành phần xác thực phía server phải tra phiên ở mỗi request, kiểm tra 30 phút không hoạt động, hạn tuyệt đối 24 giờ, trạng thái `users.status=active` rồi gắn `req.user` tối thiểu gồm `id` từ `users.user_id` kiểu `INT` và `role` lấy từ tài khoản. `requireAuth`/`requireRole` chặn trước controller; service kiểm tra tiếp quyền sở hữu và trạng thái. Đăng xuất phải làm mất hiệu lực phiên cũ. Không lấy ID/role từ body, query, header tự khai hoặc `localStorage`. Thuộc tính cookie và giao tiếp chống CSRF thuộc thiết kế triển khai GĐ2; các module sử dụng chung phải đối chiếu trước tích hợp.

Ví dụ hiện có: `GET /api/cart` dùng `requireAuth`; route Admin dùng `requireAuth` và `requireRole("admin")`. Ba ca chốt quyền tối thiểu là chưa đăng nhập → 401, Customer gọi Admin → 403, Admin qua middleware → controller nghiệp vụ (hiện trả 501). Ca thứ ba chỉ chứng minh chốt quyền, chưa chứng minh nghiệp vụ Admin chạy. Mọi route nhận ID tài nguyên còn phải kiểm tra sở hữu và trạng thái tại service/model, kể cả khi middleware cho qua.

| Đầu vào thử | Cách kiểm tra hiện có | Kết quả bản nền | Giới hạn |
| --- | --- | --- | --- |
| Chưa có `req.user` | `requireAuth` trong `backend/tests/config.test.js` | Middleware trả 401 | Chưa kiểm tra phiên SQL |
| Customer gọi quyền Admin | `requireRole("admin")` trong cùng test | Middleware trả 403 | Role trong test được gắn trực tiếp |
| Admin qua chốt quyền | `requireRole("admin")` trong cùng test | Middleware gọi tiếp | Controller nghiệp vụ còn 501 |

**Bàn giao GĐ1 cho các chủ backend:** dùng `requireAuth` và `requireRole` tại route, tham khảo ba ca trong `backend/tests/config.test.js`; service vẫn kiểm tra quyền sở hữu và trạng thái. Phiên SQL tạo `req.user`, API auth hoàn chỉnh và ca tích hợp thực tế được triển khai ở GĐ2 từ đặc tả này. Kết quả GĐ1 chứng minh chốt quyền nền bằng dữ liệu kiểm tra, chưa chứng minh đăng nhập SQL hay quyền sở hữu xuyên module.

## 6. Đối chiếu nhiệm vụ giai đoạn 1

| Nhiệm vụ | Đầu ra trong bàn giao | Người nhận và cách sử dụng |
| --- | --- | --- |
| Điền dữ liệu tài khoản, địa chỉ, yêu cầu khôi phục; trường được sửa, trả về và bảo vệ; điều kiện review | Mục 1–2: ba nhóm dữ liệu tách riêng, thông tin chủ sở hữu và dữ liệu riêng tư; điều kiện review tại mục 2–3 | Yến nhận đặc tả để thiết kế SQL; Kim Anh/Cường nhận quy tắc review; các chủ module nhận thông tin tài khoản chung |
| Lập khung quyền, chốt cơ chế phiên/danh tính, mô tả màn hình và tiếp tục giữa quá trình | Mục 3–4: vai trò, quyền sở hữu, trạng thái; mục 1 và 5: phiên máy chủ qua cookie, danh tính server, thời hạn theo QUY ƯỚC CHUNG | Yến nhận dữ liệu và yêu cầu màn hình; các chủ backend dùng cùng danh tính; Quyên/Vanh đối chiếu giỏ/thiết kế |
| Rà phần kiểm tra quyền đã có, hướng dẫn và ba ví dụ | Mục 5: cách gắn `requireAuth`/`requireRole`, ví dụ chưa đăng nhập/sai vai trò/đúng vai trò và giới hạn của test nền | Các thành viên backend sử dụng middleware; ví dụ gắn danh tính kiểm thử không thay đăng nhập SQL |
| Hoàn thiện mẫu kiểm thử chung và yêu cầu seed ban đầu | [Kế hoạch và mẫu kiểm thử](../kiem-thu/ke-hoach-va-mau-kiem-thu.md), yêu cầu hai Customer và một Admin tại mục 1 | Cả nhóm, đặc biệt Yến; nhu cầu phát sinh từ mẫu sau được bổ sung đợt dữ liệu sau, không chặn seed ban đầu |

**Giới hạn theo giai đoạn:** GĐ1 bàn đặc tả, khung quyền/middleware và mẫu/yêu cầu dữ liệu thử. Đăng nhập SQL hoàn chỉnh, script auth theo phân công GĐ2, hợp đồng HTTP chi tiết, cấu hình bảo mật triển khai và ca auth tích hợp được thực hiện ở GĐ2. Chưa chạy ca nghiệp vụ thì chưa ghi đạt. Các quyết định nghiệp vụ chung còn mở được theo dõi khi triển khai phần liên quan, không chuyển trách nhiệm triển khai của giai đoạn sau thành đầu việc GĐ1 chưa hoàn thành.

Phần nghiên cứu bổ sung để chuẩn bị GĐ2 nằm tại [thiết kế triển khai auth](../architecture/modules/auth.md#chuẩn-bị-triển-khai-gđ2). Tài liệu đó giữ riêng trạng thái thiết kế nội bộ và chính sách/giao tiếp cần phối hợp; không thay phạm vi bàn giao GĐ1 ở bảng trên.

## Nội dung báo cáo riêng

**Loại: Báo cáo** · **DL: 03/12**

Phần báo cáo GĐ1 đã được viết ở mục 1.3, 2.5.1–2.5.3, 2.5.5 và khung 4.2 của [tài liệu nhóm](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit). Các mục mô tả yêu cầu và thiết kế dự kiến, tách khỏi kết quả đã chạy. Đường dẫn đến từng tab nằm trong bảng bàn giao bên dưới.

**Trạng thái đối chiếu 07/12:** mục [1.3](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit?tab=t.r5vzm08j43si) đã được rà và bổ sung giới hạn Guest/QR; các mục [2.5.1–2.5.3 và 2.5.5](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit?tab=t.m1n5buvdz6h0) và [khung 4.2](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit?tab=t.8qien5xnywbb) đã được viết trong tab riêng của tài liệu nhóm. Nhóm cần rà quyết định Qxx và ma trận quyền trước khi chấp nhận bản báo cáo.

## Xác nhận bàn giao

| Sản phẩm | Link/commit | Người nhận | Dùng từ ngày | Trạng thái bàn giao và việc tiếp theo |
| --- | --- | --- | --- | --- |
| Mục 1 — Dữ liệu tài khoản/địa chỉ và yêu cầu seed | [Đặc tả trên main](https://github.com/huytran31241023748-code/Memoria-Lab/blob/main/docs/giai-doan-1/quang-tai-khoan-phan-quyen.md#1-dữ-liệu-tài-khoản-và-địa-chỉ) | Yến, Quyên, Vũ Huy | 07/12; đối chiếu 08/12 | Đã ghi dữ liệu và yêu cầu seed GĐ1; bên dữ liệu tiếp nhận để thiết kế SQL. Script/kiểm thử auth GĐ2 theo phân công hiện hành |
| Mục 2 — Quy tắc tài khoản và review | Cùng tệp, mục 2 | Kim Anh, Yến, Cường | 07/12; đối chiếu 08/12 | Đã ghi quy tắc tài khoản và quyền review; sửa/kiểm duyệt review Q14 còn theo quyết định chung, cấu hình bảo mật/email theo dõi ở GĐ2 |
| Mục 3 — Ma trận quyền | Cùng tệp, mục 3 | Các chủ module; Vũ Huy, Quyên, Cường đối chiếu COD | 07/12 | Đã ghi quyền Admin xác nhận thu COD; cách thu/đối soát Q10–Q11 và quyền Admin chi tiết khác cần chốt; Q06/Q07 đã chốt cho SP7 |
| Mục 4 — Màn hình và tiếp tục sau đăng nhập | Cùng tệp, mục 4 | Yến, Quyên, Vanh | 07/12 | Link Figma tài khoản, cách giữ nháp ngoài QR theo Q07 |
| Mục 5 — Rà chốt quyền middleware nền | [`auth.middleware.js`](https://github.com/huytran31241023748-code/Memoria-Lab/blob/main/backend/src/middlewares/auth.middleware.js), [`role.middleware.js`](https://github.com/huytran31241023748-code/Memoria-Lab/blob/main/backend/src/middlewares/role.middleware.js), [ba ca thử nền](https://github.com/huytran31241023748-code/Memoria-Lab/blob/main/backend/tests/config.test.js) và cách dùng ở mục 5 tệp này | Các chủ backend | 07/12 | Đã có middleware nền, hướng dẫn và ví dụ; đăng nhập SQL và kiểm tra sở hữu tích hợp thuộc giai đoạn triển khai |
| Mẫu và 12 ca QA-GD1 | [Kế hoạch trên main](https://github.com/huytran31241023748-code/Memoria-Lab/blob/main/docs/kiem-thu/ke-hoach-va-mau-kiem-thu.md) | Nhóm kiểm thử, bên chuẩn bị dữ liệu và chủ module | 07/12; rà phạm vi 08/12 | Đã có mẫu và yêu cầu dữ liệu; ca nghiệp vụ chưa chạy. Biến thể kỹ thuật auth chi tiết được chuyển sang tài liệu GĐ2 |
| Nội dung báo cáo GĐ1 | [Mục 1.3](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit?tab=t.r5vzm08j43si), [mục 2.5](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit?tab=t.m1n5buvdz6h0), [khung 4.2](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit?tab=t.8qien5xnywbb) | Nhóm biên tập báo cáo | 07/12 | Rà lại với quyết định Qxx và kết quả kiểm thử tích hợp |

## Nơi lập trình sau khi bàn giao đặc tả

Đọc [bản đồ file mới](../architecture/file-map.md). Các điểm nối đã ghi vẫn giữ; xử lý đặt ở tệp con theo trách nhiệm. Người nhận đặc tả không tự đổi cấu trúc dữ liệu/API khi tách file. Hạn và mục báo cáo giữ theo phân công.
