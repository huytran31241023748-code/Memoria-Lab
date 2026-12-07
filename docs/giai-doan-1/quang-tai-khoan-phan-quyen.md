# Quang — Đầu vào giai đoạn 1

**Trạng thái:** đã điền đặc tả đề xuất mục 1–4 và ghi cách dùng, kết quả kiểm tra middleware nền tại mục 5. Bản tài liệu được nộp trực tiếp trên `main`; nhóm vẫn cần rà và xác nhận nội dung. Việc tạo phiên đăng nhập SQL thuộc GĐ2. Q06/Q07 đã chốt cho QR sản phẩm 7; thời hạn phiên, giỏ và dữ liệu ngoài QR còn mở. Q02, Q11, Q14 còn nội dung cần xác nhận.

Tài liệu này mô tả đầu vào GĐ1 cho tài khoản, quyền truy cập và các module phụ thuộc. Bảng dữ liệu ghi ý nghĩa, kiểu dự kiến, điều kiện bắt buộc, kiểm tra và ví dụ; các quyết định còn mở được đánh dấu tại mục tương ứng.

## 1. Dữ liệu tài khoản và địa chỉ

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Yến và các chủ module**

Tách bảng tài khoản, địa chỉ, yêu cầu khôi phục. Ghi email duy nhất, trường được sửa, trường trả về client, token dùng một lần và thời hạn cần chốt. Password chỉ lưu băm, không trả hash/token bí mật về các API danh sách.

**Kết quả đã chuẩn bị:**

### Bảng trường dữ liệu đề xuất

Tên trường và kiểu dưới đây là đầu vào phân tích để Yến đối chiếu trước khi tạo schema, chưa phải tên cột SQL đã duyệt.

| Thực thể.trường | Ý nghĩa | Kiểu dự kiến | Bắt buộc | Kiểm tra và phạm vi trả về | Ví dụ minh họa |
| --- | --- | --- | --- | --- | --- |
| account.id | Khóa tài khoản | định danh | Có | Duy nhất; server tạo; chỉ trả định danh cần thiết | `account-A` |
| account.email | Email đăng nhập | chuỗi Unicode | Có | Chuẩn hóa để so trùng; duy nhất theo quy tắc nhóm chốt; trả cho chính chủ/Admin có quyền | `khach@example.test` |
| account.password_hash | Giá trị băm mật khẩu | chuỗi | Có | Chỉ server đọc/ghi; tuyệt đối không trả qua API | giá trị băm minh họa |
| account.role | Vai trò | `customer`/`admin` | Có | Server gán và kiểm tra; đăng ký công khai không được tự nhận Admin | `customer` |
| account.display_name | Tên hiển thị | chuỗi Unicode | Có theo biểu mẫu được duyệt | Chỉ chủ tài khoản sửa; kiểm tra dữ liệu đầu vào | `Khách mẫu A` |
| account.phone | Số liên hệ | chuỗi | Theo biểu mẫu được duyệt | Không dùng kiểu số để tránh mất số 0 đầu; chỉ chủ tài khoản/Admin có quyền xem | `0900000000` |
| account.status | Trạng thái sử dụng | giá trị trạng thái | Có | Quy tắc khóa/mở và giá trị cần Cường, Quang chốt; không nhận từ đăng ký công khai | `active` minh họa |
| address.id, address.account_id | Định danh địa chỉ và chủ sở hữu | định danh, khóa ngoại | Có | `account_id` lấy từ phiên server; truy vấn/sửa theo cả ID địa chỉ và chủ sở hữu | `address-A`, `account-A` |
| address.recipient_name, address.phone | Người nhận, số liên hệ | chuỗi Unicode, chuỗi | Có khi dùng nhận hàng | Số điện thoại 10 chữ số bắt đầu bằng `0`; `address.phone` ánh xạ sang `recipient_phone` ở checkout; không trả cho người khác | `Người nhận mẫu` |
| address.province, address.district, address.ward, address.detail | Thành phần địa chỉ giao | chuỗi Unicode | `district` tùy chọn; trường khác theo hợp đồng địa chỉ | `district` dùng `NULL` khi không có cấp quận/huyện; `address.detail` ánh xạ sang `address_detail` ở checkout; snapshot đơn giữ bản lúc đặt | `Địa chỉ thử nghiệm` |
| address.is_default | Địa chỉ mặc định, nếu giao diện dùng | boolean | Chờ xác nhận | Nếu áp dụng, cần quy tắc xử lý khi đổi/xóa địa chỉ mặc định | `true` minh họa |
| reset_request.account_id, reset_request.token_hash | Tài khoản và bản băm token khôi phục | khóa ngoại, chuỗi | Có nếu làm FR-AUTH-04 | Không lưu token rõ; chỉ gửi link qua email; không trả token/hash trong API danh sách | `account-A` |
| reset_request.expires_at, reset_request.used_at | Hết hạn và thời điểm dùng | ngày giờ | Hết hạn có; đã dùng có thể rỗng | Một lần dùng; thời hạn thuộc Q14; không tiết lộ tài khoản có tồn tại qua phản hồi yêu cầu khôi phục | chưa chốt |

Email và mật khẩu chỉ được đổi qua luồng xác minh tương ứng. API hồ sơ chỉ cho phép sửa các trường hồ sơ đã duyệt, không nhận `id`, `role`, `status`, `password_hash` hay khóa sở hữu từ trình duyệt. Khi đặt hàng, địa chỉ được chụp vào đơn theo FR-ORD-01/FR-AUTH-03; sửa địa chỉ tài khoản không sửa đơn cũ. Cách chuẩn hóa email, giới hạn trường và thời hạn phiên/token cần Quang, Yến chốt trước khi tạo ràng buộc SQL.

**Cần đối chiếu với Yến/Quyên/Vũ Huy:** tên cột, khóa và ràng buộc SQL; ánh xạ sổ địa chỉ với checkout/vận chuyển theo quy tắc số điện thoại và `district` đã thống nhất; cách chuẩn hóa email và trạng thái tài khoản. Thời hạn token thuộc Q14.

## 2. Quy tắc tài khoản và đánh giá

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Kim Anh, Yến, Cường**

Ghi điều kiện đăng ký/đổi/khôi phục, điều kiện đã mua/đơn hoàn thành để đánh giá; thang điểm/số lần sửa còn cần chốt phải đánh dấu. Không tự đặt quy tắc số liệu khi chưa thống nhất.

**Kết quả đã chuẩn bị:**

### Quy tắc nghiệp vụ và điểm chờ quyết định

| Nghiệp vụ | Quy tắc đã có căn cứ | Điểm chờ xác nhận |
| --- | --- | --- |
| Đăng ký (FR-AUTH-01) | Email không trùng, đầu vào hợp lệ; tài khoản mới là Customer; băm mật khẩu phía server | Quy tắc chuẩn hóa email, độ dài/định dạng từng trường và xác minh email nếu nhóm yêu cầu |
| Đăng nhập/đăng xuất (FR-AUTH-01) | Xác thực bằng dữ liệu server; vai trò lấy từ tài khoản; đăng xuất làm phiên cũ mất hiệu lực | Cơ chế phiên, thời hạn và giới hạn thử sai phù hợp kiến trúc được Yến/Quang chốt |
| Hồ sơ/địa chỉ (FR-AUTH-03) | Chủ tài khoản xem/sửa dữ liệu của mình; Admin cũng chỉ sửa hồ sơ của chính mình qua luồng hồ sơ; địa chỉ đơn đã đặt là snapshot | Trường địa chỉ và định dạng do Yến, Quyên, Vũ Huy đối chiếu |
| Đổi/khôi phục mật khẩu (FR-AUTH-04, Should) | Xác minh chủ tài khoản; token khôi phục dùng một lần, hết hạn; phản hồi không làm lộ mật khẩu | Thời hạn token và cấu hình Q14; dịch vụ email Q02/Q13 |
| Đánh giá (FR-PRD-09) | Customer phải mua đúng sản phẩm trong đơn hoàn thành; API tự kiểm tra điều kiện; Admin không đánh giá thay khách | Thang điểm, số lượt/sửa, kiểm duyệt theo Q14; Kim Anh và Cường đối chiếu |

Chưa dùng các giá trị minh họa trong bảng dữ liệu làm giới hạn đầu vào hay chính sách sản phẩm.

**Cần chốt với Kim Anh/Cường:** thang điểm, số lượt, quyền sửa và kiểm duyệt review theo Q14. FR-AUTH-04 vẫn ở mức Should.

## 3. Ma trận quyền

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Tất cả chủ module**

Bảng thao tác × khách/khách đã đăng nhập/Admin/người quét QR. Với thiết kế, giỏ, đơn, file in ghi điều kiện sở hữu và trạng thái, không chỉ có/không. Thử thay ID để xem dữ liệu người khác phải bị từ chối ở server.

**Kết quả đã chuẩn bị:**

### Ma trận quyền theo thao tác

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
| Gửi đánh giá | Không | Đúng sản phẩm trong đơn hoàn thành | Không thay khách | Không | Điều kiện và Q14 kiểm tra ở API |
| Quản lý sản phẩm, người dùng, voucher và đơn | Không | Không | Theo chức năng Admin | Không | Kiểm tra role và trạng thái tài nguyên cho từng thao tác |

Ca thay ID của Customer A thành tài nguyên Customer B phải bị từ chối với giỏ, hồ sơ, địa chỉ, thiết kế, đơn và ảnh. Tình huống chưa xác thực trả 401; đã xác thực nhưng thiếu quyền trả 403 hoặc phản hồi che giấu tài nguyên theo hợp đồng API được thống nhất. Quyền QR của SP7 đối chiếu theo Q06/Q07 đã chốt trong đặc tả QR; Q11 còn cần chốt trước khi nghiệm thu các mốc hủy/sửa sau đặt.

**Cần đối chiếu với Huy/Vanh/Quyên/Cường:** áp dụng [Q06/Q07 đã chốt cho QR SP7](huy-qr-trien-khai.md#13-quy-định-chia-sẻ-và-lưu-dữ-liệu-đã-chốt) ở các module; điều kiện thao tác trên đơn theo Q11 và quyền vận hành chi tiết từng màn hình Admin vẫn cần chốt.

## 4. Yêu cầu giao diện và tiếp tục thao tác sau đăng nhập

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Yến, Quyên, Vanh**

Mỗi màn hình có trường, nút, lỗi và điểm đến. Ghi cách giữ thiết kế/giỏ khi phải đăng nhập; không bỏ mất ảnh đang làm. Ghi màn hình hết phiên và khôi phục mật khẩu.

**Kết quả đã chuẩn bị:**

### Màn hình và luồng tiếp tục thao tác

| Màn hình | Trường và thao tác chính | Lỗi cần hiển thị | Điểm đến khi thành công |
| --- | --- | --- | --- |
| Đăng ký | Email, mật khẩu, tên và trường đã duyệt; gửi đăng ký | Thiếu/sai dữ liệu, email trùng; không giữ mật khẩu trong URL | Đăng nhập hoặc phiên Customer theo cách nhóm chốt |
| Đăng nhập | Email, mật khẩu, nút đăng nhập và khôi phục | Sai thông tin, hết phiên, lỗi mạng | Quay về thao tác đang chờ nếu còn hợp lệ |
| Hồ sơ và địa chỉ | Xem/sửa trường được phép; danh sách, thêm/sửa địa chỉ | Địa chỉ không hợp lệ, tài nguyên không thuộc mình | Hồ sơ hoặc checkout với dữ liệu vừa lưu |
| Đổi/khôi phục mật khẩu | Yêu cầu email, mở link khôi phục, đặt mật khẩu mới theo FR-AUTH-04 | Link sai/hết hạn/đã dùng; thông báo yêu cầu email không tiết lộ tài khoản tồn tại | Đăng nhập lại theo cơ chế phiên được chốt |
| Phiên hết hạn | Hiển thị yêu cầu đăng nhập lại | Trạng thái lưu thiết kế/giỏ chưa hoàn tất | Quay lại hành động trước đó sau khi server kiểm tra lại quyền/dữ liệu |

Khi Guest đang thiết kế rồi bấm lưu giỏ, giao diện giữ bản nháp trong phiên hợp lệ theo Q07, ghi nhớ hành động định thực hiện và mở đăng nhập. Đăng nhập thành công thì kiểm tra lại tài nguyên, gắn đúng Customer và chỉ tạo dòng giỏ sau khi server xác nhận. Đăng nhập lỗi không tạo dòng giỏ. Nếu đổi tài khoản, hết hạn phiên hoặc dữ liệu tạm không còn hợp lệ, yêu cầu người dùng chọn/kiểm tra lại trước khi lưu; không tự chuyển ảnh của người khác. Yến và Vanh cần thống nhất cách lưu nháp, Quyên cần xác nhận điểm quay lại giỏ/checkout.

**Cần nhận từ Yến/Vanh/Quyên:** Figma tài khoản, cách giữ bản nháp trong phiên Q07 và điểm quay lại giỏ/checkout để xác nhận màn hình thực tế.

## 5. Cách gắn kiểm tra đăng nhập và quyền

**Loại: GitHub** · **DL: 03/12** · **Bàn giao: Các thành viên backend**

Hoàn thiện middleware chung trong backend/src/middlewares theo nền Yến. Ghi cách session/xác thực tạo req.user, ví dụ route dùng middleware và ba ca chưa đăng nhập/sai quyền/đúng quyền. Bộ khung hiện chỉ là chốt chặn, chưa phải đăng nhập SQL hoàn chỉnh.

**Kết quả kiểm tra bản nền:**

Hiện `requireAuth` chỉ kiểm tra `req.user`, `requireRole("admin")` chỉ kiểm tra role. Chưa có đăng nhập SQL/session tạo `req.user`; các route nghiệp vụ vẫn trả 501 khi qua chốt quyền. Đây là điểm nối cho GĐ2, chưa được ghi là đã hoàn thành FR-AUTH-01.

Luồng dự kiến: đăng nhập xác thực email/mật khẩu với bản băm trong SQL → server tạo phiên → middleware đọc và xác thực phiên ở mỗi request → gắn `req.user` gồm ID và role từ server → `requireAuth`/`requireRole` → service kiểm tra sở hữu và trạng thái tài nguyên. Không lấy ID/role từ body, query, header tự khai hoặc `localStorage`. Cơ chế phiên và chống CSRF cần chốt cùng Yến theo Q02 trước khi triển khai.

Ví dụ hiện có: `GET /api/cart` dùng `requireAuth`; route Admin dùng `requireAuth` và `requireRole("admin")`. Ba ca chốt quyền tối thiểu là chưa đăng nhập → 401, Customer gọi Admin → 403, Admin qua middleware → controller nghiệp vụ (hiện trả 501). Ca thứ ba chỉ chứng minh chốt quyền, chưa chứng minh nghiệp vụ Admin chạy. Mọi route nhận ID tài nguyên còn phải kiểm tra sở hữu và trạng thái tại service/model, kể cả khi middleware cho qua.

| Đầu vào thử | Cách kiểm tra hiện có | Kết quả bản nền | Giới hạn |
| --- | --- | --- | --- |
| Chưa có `req.user` | `requireAuth` trong `backend/tests/config.test.js` | Middleware trả 401 | Chưa kiểm tra phiên SQL |
| Customer gọi quyền Admin | `requireRole("admin")` trong cùng test | Middleware trả 403 | Role trong test được gắn trực tiếp |
| Admin qua chốt quyền | `requireRole("admin")` trong cùng test | Middleware gọi tiếp | Controller nghiệp vụ còn 501 |

**Bàn giao GĐ1 cho các chủ backend:** dùng `requireAuth` và `requireRole` tại route, tham khảo ba ca trong `backend/tests/config.test.js`; service vẫn phải kiểm tra quyền sở hữu và trạng thái. GĐ2 cần nhận cơ chế phiên, bảo vệ CSRF theo Q02 và schema tài khoản từ Yến để tạo `req.user` từ phiên thật. Kết quả GĐ1 chứng minh chốt quyền nền, chưa chứng minh đăng nhập SQL hay quyền sở hữu xuyên module.

## Nội dung báo cáo riêng

**Loại: Báo cáo** · **DL: 03/12**

Viết 1.3; 2.5.1–2.5.3; 2.5.5; khung 4.2 trong [tài liệu nhóm](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit). Không chỉ dán đường dẫn tệp GitHub.
Nêu yêu cầu/quy trình/căn cứ, có bảng/sơ đồ phù hợp; phân biệt thiết kế dự kiến và hiện trạng.
Ghi link tới đúng mục đã viết khi bàn giao. Các ảnh/bảng kỹ thuật cần cả sản phẩm GitHub lẫn diễn giải trong Word được xếp **Cả hai**.

**Trạng thái đối chiếu 07/12:** mục [1.3](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit?tab=t.r5vzm08j43si) đã được rà và bổ sung giới hạn Guest/QR; các mục [2.5.1–2.5.3 và 2.5.5](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit?tab=t.m1n5buvdz6h0) và [khung 4.2](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit?tab=t.8qien5xnywbb) đã được viết trong tab riêng của tài liệu nhóm. Quang cần rà nội dung và ma trận quyền trước khi nhóm chấp nhận bản báo cáo.

## Xác nhận bàn giao

| Sản phẩm | Link/commit | Người nhận | Dùng từ ngày | Phần còn thiếu |
| --- | --- | --- | --- | --- |
| Mục 1 — Dữ liệu tài khoản/địa chỉ | [Tài liệu trên main](https://github.com/huytran31241023748-code/Memoria-Lab/blob/main/docs/giai-doan-1/quang-tai-khoan-phan-quyen.md) | Yến, Quyên, Vũ Huy | Sau khi nhóm xác nhận đặc tả | Schema, cấu trúc địa chỉ, Q14 |
| Mục 2 — Quy tắc tài khoản/review | [Tài liệu trên main](https://github.com/huytran31241023748-code/Memoria-Lab/blob/main/docs/giai-doan-1/quang-tai-khoan-phan-quyen.md) | Kim Anh, Yến, Cường | Sau khi nhóm xác nhận đặc tả | Q14, cấu hình phiên/email |
| Mục 3 — Ma trận quyền | [Tài liệu trên main](https://github.com/huytran31241023748-code/Memoria-Lab/blob/main/docs/giai-doan-1/quang-tai-khoan-phan-quyen.md) | Các chủ module | Sau khi nhóm xác nhận đặc tả | Tích hợp Q06/Q07 cho SP7; Q11, quyền Admin chi tiết |
| Mục 4 — Màn hình/tiếp tục đăng nhập | [Tài liệu trên main](https://github.com/huytran31241023748-code/Memoria-Lab/blob/main/docs/giai-doan-1/quang-tai-khoan-phan-quyen.md) | Yến, Quyên, Vanh | Sau khi nhóm xác nhận đặc tả | Figma, Q07, luồng quay lại |
| Mục 5 — Kiểm tra đăng nhập/quyền dùng chung | Middleware nền và ba ca kiểm tra tại `backend/src/middlewares/`, `backend/tests/config.test.js`; cách dùng ghi trong [tài liệu trên main](https://github.com/huytran31241023748-code/Memoria-Lab/blob/main/docs/giai-doan-1/quang-tai-khoan-phan-quyen.md) | Các thành viên backend | Sau khi nhóm xác nhận đặc tả | GĐ2 gắn phiên SQL, CSRF và kiểm tra sở hữu |
| Mẫu kiểm thử GĐ1 | [Bộ ca trên main](https://github.com/huytran31241023748-code/Memoria-Lab/blob/main/docs/kiem-thu/ke-hoach-va-mau-kiem-thu.md) | Quang và nhóm kiểm thử | Sau khi nhóm xác nhận bộ ca | Tài khoản thử, bản tích hợp và bằng chứng thực chạy |
| Nội dung báo cáo GĐ1 | Đã viết trong [mục 1.3](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit?tab=t.r5vzm08j43si), [mục 2.5](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit?tab=t.m1n5buvdz6h0) và [khung 4.2](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit?tab=t.8qien5xnywbb); chờ Quang rà | Nhóm biên tập báo cáo | Sau khi nhóm chấp nhận | Qxx còn mở và kết quả kiểm thử tích hợp chưa có |

## Nơi lập trình sau khi bàn giao đặc tả

Đọc [bản đồ file mới](../architecture/file-map.md). Các điểm nối đã ghi vẫn giữ; xử lý đặt ở tệp con theo trách nhiệm. Người nhận đặc tả không tự đổi cấu trúc dữ liệu/API khi tách file. Hạn và mục báo cáo giữ theo phân công.
