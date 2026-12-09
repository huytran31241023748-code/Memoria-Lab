# Kế hoạch và mẫu kiểm thử — Quang

**Trạng thái:** đã lập mẫu và 12 ca QA-GD1; đối chiếu lại mong đợi ngày 08/12 theo nhiệm vụ mẫu kiểm thử GĐ1 và bảng QUY ƯỚC CHUNG. Ca nghiệp vụ chưa chạy trên SQL/bản tích hợp. Mốc kế hoạch: kiểm thử tích hợp 10/12, kiểm tra lại 12/12, nghiệm thu 13/12. Kết quả chỉ được ghi sau lượt chạy thật.


## Cách dùng mẫu chung

Mỗi ca có mã, mã yêu cầu, module, điều kiện, dữ liệu, bước thử và kết quả mong đợi trước khi chạy. Khi thực hiện, ghi thêm kết quả thực tế, trạng thái, người chạy, commit hoặc URL, môi trường và bằng chứng vào [sổ kết quả](ket-qua.csv). Một biến thể dữ liệu hoặc một lần kiểm tra lại là một dòng riêng; giữ nguyên mã ca để truy vết. Mật khẩu thử, token, chuỗi kết nối và dữ liệu cá nhân thật không đưa vào repository.

| Thời điểm | Cột cần điền trong `ket-qua.csv` | Cách ghi |
| --- | --- | --- |
| Lập ca | `ma_ca`, `ma_yeu_cau`, `module`, `dieu_kien`, `du_lieu`, `cac_buoc`, `mong_doi` | Ghi tài khoản A/B/Admin, chủ sở hữu tài nguyên, trạng thái đơn/thanh toán và từng biến thể đầu vào; ngưỡng Qxx chưa chốt giữ nhãn phụ thuộc. |
| Trước khi chạy | `commit`, `url` | Xác định bản mã và môi trường. Ca giao diện ghi thêm thiết bị, hệ điều hành, trình duyệt/phiên bản và kích thước 1366/768/390 trong `dieu_kien` hoặc `bang_chung`. |
| Sau khi chạy | `thuc_te`, `trang_thai`, `nguoi_chay`, `bang_chung` | Chỉ ghi **Đạt** khi thực tế khớp mong đợi và có bằng chứng; lệch là **Không đạt**; chưa có bản chạy hoặc đầu vào là **Chưa chạy** cùng lý do. |
| Khi có lỗi | `ma_loi` | Ghi cùng mã lỗi tại [sổ lỗi và kiểm tra lại](loi-va-kiem-tra-lai.csv), nêu bước tái hiện, commit lỗi/sửa, người kiểm tra lại và bằng chứng. |

Ví dụ lập QA-GD1-03: Customer A và B có địa chỉ riêng; A sửa địa chỉ của mình rồi gửi yêu cầu với ID địa chỉ của B. Mong đợi API từ chối yêu cầu thứ hai và dữ liệu B không đổi. Khi chưa có API/SQL, để `thuc_te` và `bang_chung` trống, `trang_thai` là **Chưa chạy**, ghi phụ thuộc trong `dieu_kien`; không dùng kết quả test middleware nền để điền **Đạt** cho ca này.

Bộ ca tích hợp của cả nhóm sẽ mở rộng tới camera bị từ chối, lưu/mở/PNG/combo, hai thiết kế thành hai dòng giỏ, COD cá nhân hóa, các trạng thái VNPay, duyệt lại đúng file, quyền file/đơn/QR, voucher đồng thời, email lỗi và sao lưu/khôi phục. Các ca đó cần chủ module bổ sung điều kiện và bằng chứng riêng trước khi nghiệm thu.

## Bộ ca GĐ1 của Quang

Bộ ca dưới đây là mẫu để bàn giao và dùng khi module tương ứng có bản chạy. Dữ liệu dùng hai Customer A/B và một Admin thử nghiệm, mỗi tài khoản có hồ sơ, địa chỉ và tài nguyên riêng. Mật khẩu chỉ cấp trong môi trường thử. Với ca chưa có chức năng, ghi **Chưa chạy** cùng phụ thuộc, không suy diễn đạt từ kiểm tra middleware hoặc từ giao diện tĩnh.

| Mã ca | Yêu cầu | Điều kiện và dữ liệu | Các bước | Mong đợi | Phụ thuộc |
| --- | --- | --- | --- | --- | --- |
| QA-GD1-01 | FR-AUTH-01 | Email mới, email đã tồn tại và biến thể trùng sau chuẩn hóa, dữ liệu sai | Gửi đăng ký từng bộ dữ liệu; thử tự khai vai trò Admin | Email hợp lệ tạo Customer; trùng/sai bị từ chối; client không chọn được Admin | Auth, SQL; dùng chính sách chuẩn hóa/đầu vào được áp dụng khi triển khai |
| QA-GD1-02 | FR-AUTH-01, NFR-SEC-01 | Customer A, Admin, tài khoản locked, mật khẩu sai; phiên ở các mốc 30 phút không hoạt động và 24 giờ từ lúc tạo | Đăng nhập từng tài khoản; dùng lại phiên sau đăng xuất, khi hết hạn và khi tài khoản bị khóa | Đúng tài khoản/role; sai mật khẩu và tài khoản locked bị từ chối; phiên hết quyền sau logout, ngay khi chạm hạn 30 phút không hoạt động hoặc 24 giờ tuyệt đối; mã phiên không lưu rõ trong SQL | Auth, session, SQL; thông số thử sai theo bản triển khai được xác nhận |
| QA-GD1-03 | FR-AUTH-03, NFR-SEC-01 | Customer A/B có hồ sơ, địa chỉ khác nhau; A có địa chỉ mặc định | A đọc/sửa của A; thay ID thành địa chỉ B; thử đặt hai địa chỉ mặc định cho A | A lưu/đọc lại được; dữ liệu B không bị lộ/sửa; A có tối đa một địa chỉ mặc định | Auth, address, SQL; thao tác mặc định theo hợp đồng địa chỉ khi triển khai |
| QA-GD1-04 | FR-AUTH-03, FR-ORD-01 | A đã đặt đơn dùng địa chỉ cũ | Sửa địa chỉ hồ sơ rồi đọc đơn cũ | Địa chỉ snapshot của đơn giữ giá trị lúc đặt | Auth, orders, SQL |
| QA-GD1-05 | FR-AUTH-04 (Should) | Link khôi phục mới/đã dùng/hết hạn 30 phút | Yêu cầu link, đặt mật khẩu rồi thử dùng lại, thử sau 30 phút và dùng lại phiên cũ | Token một lần, chỉ dùng trước hạn 30 phút; link sai/hết hạn/đã dùng bị từ chối; phản hồi yêu cầu không tiết lộ email tồn tại; phiên cũ mất hiệu lực sau đặt lại mật khẩu | Auth, email, session, SQL |
| QA-GD1-06 | FR-STU-11, FR-CART-01, Q07 | Guest có thiết kế tạm | Bấm lưu giỏ, đăng nhập A thành công và mở giỏ | Thiết kế giữ đúng ảnh/chữ; một dòng giỏ thuộc A; lỗi đăng nhập không tạo dòng | Studio, auth, cart, Q07 |
| QA-GD1-07 | FR-CART-01, FR-STU-08, NFR-SEC-01 | Giỏ/thiết kế của A và B | Dùng phiên A thay ID dòng giỏ/thiết kế bằng của B | API từ chối; dữ liệu B không đổi và không lộ | Cart, designs, auth |
| QA-GD1-08 | FR-ORD-05, NFR-SEC-01 | Đơn và ảnh riêng của B | Dùng phiên A thay ID đơn/file bằng của B | API từ chối ở server; không lộ đơn hay ảnh nguồn | Orders, uploads, auth |
| QA-GD1-09 | FR-ADM-06, FR-PAY-01, NFR-SEC-01 | Phiên Customer A và Admin; đơn COD chưa thu, có số phải thu từ server | Gọi route Admin khi chưa đăng nhập, bằng Customer và bằng Admin; thử thu đủ có căn cứ, thiếu căn cứ, số thu lệch và giao thành công chưa thu | Chưa đăng nhập 401, Customer 403; chỉ Admin qua chốt quyền. Thu đủ có căn cứ mới ghi `payment_status=paid` và `collection_status=collected`; số thu lệch ghi `payment_status=needs_review`, giữ nguyên `order_status`; giao thành công không tự ghi đã thu | Admin, auth, COD, đơn, SQL; chi tiết bằng chứng/xử lý giao lỗi còn theo Q10–Q11 |
| QA-GD1-10 | FR-PRD-09 | A có dòng đơn đã hoàn thành; B chưa mua; điểm 0, 1, 5, 6 | A gửi review 1–5 sao cho dòng đơn, thử gửi lần hai; B gửi review; thử điểm ngoài 1–5 | Chỉ A được tạo một review trên dòng đơn đã hoàn thành; lần hai, B và điểm 0/6 bị từ chối | Reviews, orders, SQL; sửa/kiểm duyệt review còn theo Q14 |
| QA-GD1-11 | FR-MEM-03/04, NFR-SEC-10, Q06–Q07 | QR SP7 của A ở các trạng thái nháp/bật/tắt/hết hạn/hủy; ảnh nguồn riêng | Mở link khi còn hiệu lực, thử link ở từng trạng thái và thử dùng link đọc đơn/ảnh nguồn B | Chỉ trang `active`, còn hạn và đơn chưa hủy cho xem phần đã chia sẻ; trạng thái khác báo không khả dụng; link không cấp quyền đọc đơn/ảnh riêng | Memories, bản tích hợp theo Q06–Q07 đã chốt cho SP7 |
| QA-GD1-12 | NFR-SEC-02 | Chuỗi HTML/script và ID bất thường | Gửi vào trường hồ sơ, địa chỉ, lời nhắn; mở lại trang hiển thị | Không thực thi script, không thay đổi truy vấn hoặc lộ lỗi SQL | Auth, memories, SQL |

Khi chạy, chép một dòng cho mỗi bộ dữ liệu/biến thể vào `ket-qua.csv`. Ghi `thuc_te`, `trang_thai`, người chạy, commit hoặc URL bản triển khai và bằng chứng. Trường hợp thất bại ghi mã lỗi đối chiếu `loi-va-kiem-tra-lai.csv`; chạy lại trên cùng điều kiện và ghi bản sửa. Ca phụ thuộc quyết định Qxx chỉ chốt mong đợi chi tiết sau khi nhóm phê duyệt chính sách tương ứng.

**Phạm vi GĐ1:** bàn mẫu, 12 mã ca và yêu cầu seed hai Customer/một Admin. Nhu cầu dữ liệu phát sinh từ mẫu sau được bổ sung theo đợt, không chặn seed ban đầu. Các biến thể kỹ thuật auth nghiên cứu thêm nằm tại [thiết kế GĐ2](../architecture/modules/auth.md#biến-thể-kiểm-thử-kỹ-thuật-và-chính-sách-auth); chúng không phải điều kiện bổ sung để nghiệm thu mẫu GĐ1.

## Kết quả nền xác thực GĐ2 — 08/12/2026

**Phiên bản thử:** working tree nhánh `feature/auth-session`, dựa trên `04151a4`, chưa commit. Kiểm tra Node.js local bằng `node --test`, storage phiên giả lập, hai Customer và một Admin giả. SQL thật trên Azure chưa kiểm tra được: hai lượt đọc metadata bị `ETIMEOUT`, không thay đổi database.

| Nhóm đã chạy | Dữ liệu / cách thử | Kết quả thực tế | Bằng chứng và giới hạn |
| --- | --- | --- | --- |
| Crypto mật khẩu | Cùng mật khẩu sinh hai hash; Unicode/khoảng trắng; sai mật khẩu; record sai/chi phí tùy ý; quá số phép băm đồng thời | Salt cho hash khác nhau; so khớp đúng/sai đúng kết quả; không trim mật khẩu; quá tài nguyên trả AUTH_BUSY | [auth-crypto.test.js](../../backend/tests/auth-crypto.test.js); chưa phải đăng nhập HTTP hoặc đo tải Vercel |
| Mã và vòng đời phiên | Mã sai không gọi storage; chỉ truyền hash; phiên hết hạn/thu hồi/locked/role lạ; sát hạn tuyệt đối | Từ chối dữ liệu không hợp lệ; danh tính lấy từ dữ liệu server; không chấp nhận hạn vượt 24 giờ | [auth-session.test.js](../../backend/tests/auth-session.test.js); store giả lập, chưa chứng minh câu SQL gia hạn/khóa chạy đúng trên Azure |
| Cookie và lỗi | HTTPS/localhost HTTP, cấu hình sai, cookie trùng; lỗi storage chứa chuỗi nhạy cảm giả | Cookie đúng thuộc tính, từ chối cấu hình/giá trị nhập nhằng; lỗi 503 không lộ SQL/secret | Test local; không dùng token thật hoặc mật khẩu DB trong bằng chứng |
| HTTP danh tính, quyền và logout | Hai Customer/một Admin; ID/role tự khai; Customer gọi Admin; logout khác nguồn/nguồn hợp lệ; dùng lại cookie cũ | `/me` trả đúng chủ phiên, không lộ hash/token; Customer nhận 403; Admin qua chốt quyền tới nghiệp vụ còn 501; logout sai nguồn 403, hợp lệ 200 rồi phiên cũ 401 | Test qua Express với storage giả; không đồng nghĩa toàn bộ ca QA-GD1-02/03/09 đã đạt trên bản tích hợp |

Lượt `npm test` đã chạy: **46 test, 45 đạt, 1 bỏ qua, 0 lỗi**. Ca bỏ qua là kiểm tra symlink của build vì Windows chưa cấp quyền tạo symlink; không liên quan tới việc bỏ qua bảo mật auth. Cả **12 test nền auth ở lượt đó đều đạt**. Đây là kết quả trước khi nối đăng ký/login; SQL thật và bản tích hợp giữ **Chưa chạy**. Kết quả SQL/integration sẽ ghi riêng sau khi có schema được duyệt và môi trường truy cập được.

### Cập nhật chính sách và luồng đăng ký/login

Chủ module xác nhận email ASCII trim/chữ thường, tên bắt buộc/điện thoại tùy chọn, 5 lượt sai trong 15 phút/chặn 15 phút và đăng ký chuyển đăng nhập. Quy tắc mật khẩu được sửa thành **8–16 code point, có tối thiểu một chữ hoa, chữ thường, số ASCII và dấu câu/ký hiệu**; khoảng trắng không thay nhóm đặc biệt. Validator không trim/cắt mật khẩu.

- [auth-validation.test.js](../../backend/tests/auth-validation.test.js): 8 test đã chạy đạt, gồm đúng biên 8/16, sai biên 7/17, thiếu từng nhóm, xác nhận không khớp, Unicode/space, email/trường cấm và bảo vệ cấu hình seed trước SQL.
- [auth-http.test.js](../../backend/tests/auth-http.test.js): 11 test đã chạy đạt với storage giả lập: đăng ký Customer/không tự login, email trùng/race, login hai Customer và Admin, chốt quyền, thay cookie/logout, lỗi chung, cửa sổ/thời gian chặn và lượt sai đồng thời, idle/absolute, nguồn request và thiếu cấu hình.
- Hai bộ nền crypto/phiên đã có 12 test đạt; toàn bộ test auth hiện tại gồm **31 test local đạt**. Lượt `npm test` toàn dự án sau bổ sung: **65 test, 64 đạt, 1 bỏ qua vì quyền symlink Windows, 0 lỗi**. Các kết quả này không xác nhận khóa/transaction T-SQL hay dữ liệu Azure đã đúng. Các ca SQL thật và giao diện vẫn chưa chạy.

### Bổ sung giao diện tài khoản — 09/12/2026

Phiên bản kiểm tra: working tree `feature/auth-session`, chưa commit. Ba tệp HTML cho bốn màn hình: đăng nhập, đăng ký, yêu cầu khôi phục và đặt lại mật khẩu (`password-reset.html?mode=new`). Tất cả có header/footer, gồm màn hình đặt lại. Bố cục theo ảnh mẫu người phụ trách cung cấp; chưa kiểm tra trực tiếp các frame Figma.

| Phần đã chạy | Kết quả thực tế và giới hạn |
| --- | --- |
| [auth-frontend.test.js](../../backend/tests/auth-frontend.test.js) | 8/8 test DOM/API giả lập đạt: validation, email trùng, lỗi SQL, giữ mật khẩu gốc, đăng ký chuyển đăng nhập, không đưa danh tính vào localStorage, không chèn HTML từ tên, đích nội bộ, hiện mật khẩu, menu, chống gửi lặp và trạng thái reset chưa có backend |
| Render Edge headless tại localhost | 16 lượt: bốn màn hình × 1366/768/390/320 px; form được gắn sự kiện, không tràn ngang hoặc lỗi JS chưa bắt; đã xem ảnh desktop đăng nhập và mobile đăng ký/đặt lại. Ảnh tạm nằm ngoài repo, chưa phải bằng chứng nghiệm thu tích hợp |
| `npm.cmd run check` | Đạt sau bổ sung HTML/CSS/JS và bản đồ file |
| `npm.cmd test` | 73 test: 72 đạt, 1 bỏ qua vì quyền symlink Windows, 0 lỗi; có 39 test auth gồm 8 test giao diện mới |
| Kết nối DB | Lượt `npm.cmd run db:check` cuối ngày 08/12 đã kết nối thành công sau các lượt timeout; kết quả kết nối không thay kiểm thử schema/auth |
| Luồng thật trên Azure | Chưa chạy đăng ký/login từ trình duyệt với SQL thật; cần schema được áp dụng và cấu hình auth đầy đủ |
| Khôi phục/đặt lại mật khẩu | UI có validation và thông báo lỗi; backend yêu cầu khôi phục hiện trả 501, chưa có route xác nhận reset được tích hợp. Không ghi đã gửi email/đổi mật khẩu hoặc đã xác minh chủ email |

Kết quả phân biệt kiểm thử DOM dùng phản hồi API giả lập với render trình duyệt thật; cả hai không thay kiểm thử email/token/SQL và môi trường triển khai. Chi tiết trạng thái file và đường dẫn xem tại [module account](../architecture/modules/account.md#giao-diện-tài-khoản-gđ2).

Sau phản hồi đồng nhất giao diện ngày 09/12: header/footer của ba trang auth đã dùng lại markup và CSS chung của trang chủ; bỏ menu thu gọn riêng. Icon tài khoản hiện trên sáu trang chính cũ; các URL chi tiết cũ chuyển tiếp về trang chi tiết dùng chung. Có hai kiểm tra bổ sung tại `backend/tests/frontend.test.js`: icon trên mọi trang có header, và markup header/footer auth khớp trang chủ ngoài trạng thái trang đang chọn. `npm.cmd run check` đạt; `npm.cmd test` mới nhất: **75 test, 74 đạt, 1 bỏ qua symlink Windows, 0 lỗi**. Edge headless kiểm tra thêm 40 lượt (sáu trang cũ + bốn màn hình auth × bốn chiều rộng): icon không bị khuất; font/độ đậm/cỡ chữ menu, chiều cao header và kiểu footer trang auth khớp trang chủ. Render lại 16 màn hình auth không tràn ngang/lỗi JS; chưa thay kết quả SQL/email thật.

Cấu hình local được bổ sung sau lỗi 503 AUTH_CONFIG_REQUIRED: APP_BASE_URL cho localhost và khóa SESSION_SECRET ngẫu nhiên lưu riêng ngoài Git. Sau restart, POST login/register body rỗng từ origin đúng trả 400 VALIDATION_ERROR, xác nhận đã qua kiểm tra cấu hình; không xác nhận đăng nhập thành công. Lượt đọc metadata Azure ngày 09/12 với timeout 15 giây nhận ETIMEOUT; chưa xác minh schema và luồng tài khoản trên SQL thật.

Lượt chẩn đoán ngay sau đó: DNS phân giải được, TCP 1433 mở (khoảng 165 ms), kết nối SQL và `SELECT 1` thành công. Truy vấn metadata dưới tài khoản ứng dụng không trả về bảng nào trong `dbo.users`, `dbo.auth_sessions`, `dbo.login_attempts`; chưa khẳng định toàn bộ DB trống hoặc loại trừ giới hạn quyền xem metadata. Kết nối đã trở lại, nhưng vẫn chưa nghiệm thu schema/auth thật; không chạy DDL hoặc seed.

### Định dạng đăng nhập và luồng khôi phục — cập nhật 09/12

Theo bảng phản hồi mới nhất: thiếu trường/sai định dạng có lỗi riêng; khi email và mật khẩu đúng định dạng nhưng dữ liệu không khớp SQL, trả chung “Email hoặc mật khẩu không đúng.” Mật khẩu login nay áp dụng cùng quy tắc 8–16 đủ bốn nhóm như đăng ký/đặt lại; email chuẩn hóa trim/chữ thường. Đặc tả GĐ1 bổ sung dòng mật khẩu sai định dạng và hợp đồng nội dung email; code/SQL/email tích hợp vẫn là GĐ2.

- `auth-http.test.js`: thêm ca mật khẩu login sai định dạng bị từ chối trước tra tài khoản; ca email chưa đăng ký/mật khẩu sai/locked xác nhận cùng mã và thông báo chung.
- `auth-frontend.test.js`: 11 ca, gồm lỗi thiếu trường/email sai định dạng/mật khẩu sai định dạng, gọi route xác nhận reset, không có token thì không gửi, email chưa tồn tại và chỉ báo nhận gửi sau xác nhận API.
- `auth-reset.test.js` (bản task sau đã tách): 10 ca dùng storage/email giả lập. Bao phủ nguồn request, email chuẩn hóa/không tồn tại, chỉ lưu hash, không trả token qua JSON, email lỗi/từ chối người nhận, token hết hạn/đã dùng, đổi mật khẩu/thu hồi phiên chính chủ, hai xác nhận đồng thời, xác nhận lệch và outbox gửi lại khi email lỗi sau commit.
- Lượt `npm.cmd run check` đạt; `npm.cmd test`: **89 test, 88 đạt, 1 bỏ qua symlink Windows, 0 lỗi**. Auth gồm 53 test local. Kết quả giả lập không xác nhận khóa/transaction/index trên Azure hoặc thư tới hộp thư thật.

Script reset/outbox đã đặt đúng folder migrations, chưa áp dụng lên DB chung; không chạy seed hoặc gửi email thật. Dịch vụ email chung hiện vẫn là khung, chưa thêm thư viện SMTP. Chưa kiểm thử SQL/email thật, kiểm soát lưu lượng gửi hoặc worker gửi lại trên Vercel. API mới chưa được nghiệm thu triển khai công khai.

### Đối chiếu quyền và schema SQL — 09/12

Kết nối SQL từ dự án thành công, database thực tế khớp cấu hình. Quyền tài khoản app: SELECT database=1, CREATE TABLE=0, ALTER schema dbo=0, VIEW DEFINITION=0. Script [auth-verify.sql](../../backend/database/migrations/auth-verify.sql) đã chạy thật ở chế độ chỉ đọc; đối chiếu 29 cột của năm bảng auth đều trả MISSING_TABLE_OR_METADATA_PERMISSION, không thấy index/CHECK/FK tương ứng. Không thực hiện tạo bảng, nâng quyền hoặc ghi dữ liệu. Schema chưa được xác nhận tồn tại; cần tài khoản triển khai chạy bộ migration theo thứ tự đã duyệt rồi kiểm tra lại. SSMS đang có process nhưng chưa kiểm tra trực tiếp trạng thái kết nối trong cửa sổ; không lấy kết nối từ backend để báo SSMS đã kết nối.

### Sửa bộ bàn giao theo bổ sung GĐ2 — kết quả mới nhất 09/12

Bộ mới tại [phiếu bàn giao](../../backend/database/migrations/auth-handoff.md) và [nội dung PR](../../backend/database/migrations/auth-pr-description.md) gồm schema tài khoản/phiên/token/địa chỉ/email_outbox, SQL dữ liệu thử hai Customer/một Admin và hai địa chỉ A/B, wrapper cùng phụ thuộc trong PR của module. Chưa áp dụng cấu trúc hoặc chạy seed vào Azure. Script verify phiên bản mới đối chiếu 43 cột của sáu bảng; core_only=1 chỉ 19 cột xác thực. Phiên bản mới chưa được chạy trên SQL thật trong lượt này, không dùng kết quả verify 29 cột trước đó để ghi đã tạo schema mới.

Theo xác nhận mới nhất, yêu cầu quên mật khẩu trả chung 202/data.requested=true cho email chưa đăng ký, active hoặc locked. Công việc phù hợp lưu trong email_outbox; worker mới sinh token/gửi thư. Không khẳng định thư đã gửi từ phản hồi tiếp nhận. Bảng auth_email_notifications riêng đã bỏ khỏi schema/code; gửi lại cùng event_key. Cập nhật dịch vụ 09/12: email chung dùng Brevo Transactional Email API qua HTTPS; provider, worker triển khai và kiểm soát lưu lượng còn chờ bàn giao/tích hợp. Kết quả 11 test ở bảng dưới là bản trước lượt đổi hợp đồng mock sang Brevo; lượt mới được ghi riêng ở cuối tài liệu.

| Kiểm tra đã chạy trên clone | Kết quả thực tế |
| --- | --- |
| `auth-reset.test.js` (bản task sau đã tách) | 11 test storage/email giả lập: phản hồi chung, email chuẩn hóa, queue/retry cùng event_key, token một lần/hết hạn, đổi mật khẩu/thu hồi phiên, lỗi SMTP, đồng thời và token B không đổi A |
| [auth-seed.test.js](../../backend/tests/auth-seed.test.js) | 5 test pool giả lập: mật khẩu băm đúng, trả ID SQL giả lập cấp, không công bố hash/PW, sai DB/mật khẩu thì dừng, cần mã tỉnh được cấp, lỗi SQL không giả thành công |
| `npm.cmd run check` | Đạt; kiểm tra cú pháp/liên kết/bản đồ file, không thay chạy DDL |
| `npm.cmd test` mới nhất | 95 test: 94 đạt, 1 bỏ qua symlink Windows, 0 lỗi; 59 test auth local |
| Lượt test toàn bộ trước sửa runner | Gặp ERR_OSSL_CRYPTO_MALLOC_FAILURE khi các file test cùng cấp phát scrypt. Đã cho runner chạy từng file bằng test-concurrency=1; giữ nguyên tham số băm và các ca request đồng thời, không bỏ test hoặc hạ bảo mật |

Schema SQL, dữ liệu thật, gửi thư thật và bản tích hợp vẫn Chưa chạy. Theo cập nhật thẻ QUAN TRỌNG GĐ2, chủ module tự tạo bảng/seed và kiểm thử đọc/ghi trên SQL Server riêng trước khi bàn giao bản đã chốt. Huy/người được giao quyền chỉ áp dụng/công bố bảng và fixture trên Azure chung; chủ module kiểm thử tích hợp lại sau công bố. Không chờ Huy tạo bảng Azure để bắt đầu thử SQL riêng.

### Tách kết quả SQL Server riêng và Azure — cập nhật 09/12

Mỗi lượt phải ghi môi trường (SQL Server riêng hoặc Azure/Vercel), database thử, phiên bản/commit, ca thử, kết quả thực tế và bằng chứng trong [sổ kết quả](ket-qua.csv); lỗi tại [sổ lỗi](loi-va-kiem-tra-lai.csv). Working tree chưa commit ghi rõ trạng thái, không đặt mã commit giả. ID tự sinh phải tra riêng ở mỗi môi trường. Chạy code trên clone với backend/.env trỏ Azure vẫn đọc/ghi DB chung.

Máy có dịch vụ SQL Server cục bộ đang chạy. Lượt thử đọc metadata bằng sqlcmd tới .\\SQLEXPRESS gặp lỗi ODBC/SSL, chưa xác nhận DB/tài khoản/cổng local hoặc chạy DDL/seed. backend/.env hiện vẫn trỏ Azure, chưa đổi cấu hình và không ghi dữ liệu trong lượt đối chiếu này. Kết quả 95 test ở trên thuộc storage/email giả lập; SQL Server riêng và Azure vẫn Chưa chạy kiểm thử nghiệp vụ. Hồ sơ/CRUD địa chỉ/đổi mật khẩu bằng phiên còn khung, chưa có kết quả nghiệm thu.

### Kiểm thử SQL Server riêng — kết quả tiếp nối 09/12

Sau lượt đối chiếu trên, đã kết nối bằng Windows vào instance SQLEXPRESS02 và tạo DB mới MemoriaLab_AuthTest. Theo phép của người dùng, bật TCP chỉ ở 127.0.0.1:14333/SQL Authentication và khởi động lại riêng instance này; không sửa instance khác hoặc Azure. backend/.env giữ nguyên, cấu hình/mật khẩu thử riêng ở backend/.env.auth-local bị Git bỏ qua. Tài khoản app local có đọc/ghi và xem metadata, không CREATE TABLE/ALTER dbo.

- Chạy thành công auth-accounts-and-attempts.draft.sql, auth-sessions.draft.sql, auth-password-reset.draft.sql rồi thử chạy lại cả ba trên DB đã có fixture, không ghi đè dữ liệu. auth-verify.sql xác nhận 19 cột auth và 5 cột token khớp; CHECK/FK hiện có được bật và trusted. Chưa áp dụng addresses/email_outbox.
- Seed thật ban đầu lỗi SQL 468 vì email bảng tạm và users.email khác collation. Đã đặt collation BIN2 cho email bảng tạm; seed lại thành công A=1, B=2, Admin=3 trên local. Ghi lỗi AUTH-SQL-SEED-001 và kết quả kiểm tra lại trong [sổ lỗi](loi-va-kiem-tra-lai.csv). Không dùng ID này thay ID Azure.
- [Bộ SQL integration](../../backend/tests/auth-sql.integration.js) chạy qua HTTP/mssql thật bằng npm.cmd run test:auth-sql: **15 test, 15 đạt, 0 lỗi, 0 bỏ qua**, thời gian 15,57 giây. Từng ca SQL-01 đến SQL-15 được ghi riêng trong [sổ kết quả](ket-qua.csv). Gồm lưu đăng ký/hash, email chuẩn hóa/trùng, đăng ký đồng thời, ba vai trò thử, chống danh tính tự khai, Origin, khóa tài khoản, vòng đời phiên và bộ đếm 5/15/15 với sáu request sai đồng thời; seed chạy lặp rollback và giữ dữ liệu.
- Lượt đầu của bộ integration mới có 12/15 đạt: ba assertion viết sai dạng JSON /me (data.id) và cách clear cookie (Expires về quá khứ). Đã sửa test theo hợp đồng hiện hành rồi chạy lại 15/15 đạt; không đổi API hoặc bỏ ca. Admin nhận 501 ở dashboard sau qua middleware chỉ nghiệm thu lớp quyền, không nghiệm thu dashboard.

[Bằng chứng schema và tổng hợp local](bang-chung/auth-sql-local-2026-12-09.json) không chứa mật khẩu/hash tài khoản/token. Phiên bản là working tree feature/auth-session dựa trên 04151a4, chưa commit. Lệnh npm test thường vẫn chỉ kiểm tra nền/giả lập; SQL integration tách riêng để không tự ghi DB khi chạy bộ test thường.

Giới hạn hiện tại: chưa kiểm thử Azure/Vercel; chưa chạy schema/seed địa chỉ hoặc email_outbox. Script vận chuyển trên main 984de46 có provinces nhưng yêu cầu orders trước; chưa có bộ phụ thuộc orders dùng được trong lượt này, không tạo bảng cha giả hoặc bỏ FK. Email chung/SMTP chưa chạy thật. Sửa hồ sơ/CRUD địa chỉ/đổi mật khẩu bằng phiên còn khung. Metadata bảng token không chứng minh luồng reset/email thật đã đạt.

Sau cập nhật code/script/hướng dẫn, npm.cmd run check đạt: 398 tệp JS, 885 liên kết và 354 tệp có trách nhiệm. npm.cmd test chạy lại: 95 test, 94 đạt, 1 bỏ qua symlink Windows, 0 lỗi; thời gian 30,03 giây. git diff --check không có lỗi khoảng trắng. Website chạy bằng start:auth-local tại localhost:3000; readiness, login/register/password-reset trả 200; yêu cầu đọc backend/.env.auth-local trả 404.

### Phiên đăng nhập trên header khi chuyển trang — 09/12

Sửa icon chỉ trỏ tĩnh login bằng kiểm tra /me qua cookie server ở sáu trang chính và ba trang auth. Có phiên mở menu tên/email/vai trò/đăng xuất; login có phiên không hiện lại form. Hết phiên xóa danh tính cũ và về login giữ đích nội bộ; lỗi kiểm tra không giả là khách. Bảo vệ phản hồi cũ ghi đè trạng thái mới; tên/email dùng textContent, không lưu danh tính/token vào localStorage.

[auth-header.test.js](../../backend/tests/auth-header.test.js) có 8 ca DOM đạt: trạng thái ở sáu trang, tên chứa HTML, hết phiên, lỗi SQL, logout thành công/thất bại, login có phiên, bfcache, phản hồi /me cũ và thông báo sau đăng ký. Ba bộ frontend liên quan chạy 37/37 đạt. Edge headless thử form login qua SQL local thật, chuyển bảy trang và mở lại icon, quay lại login, menu ở 1366/768/390/320 px, logout rồi /me=401: 13 lượt đạt, không lỗi JS hoặc tràn ngang. Đã xem ảnh menu desktop/320 px; màu và font theo CSS chung. Xem [bằng chứng trình duyệt](bang-chung/auth-header-session-2026-12-09.json). Không thay nghiệm thu Azure/Vercel hoặc thiết bị mobile thật.

Kiểm tra cuối lượt sửa header: npm.cmd run check đạt 400 tệp JS/889 liên kết/355 trách nhiệm; npm.cmd test có 103 test, 102 đạt, 1 bỏ qua symlink Windows, 0 lỗi (44,23 giây). Sổ kết quả ghi riêng 8 ca DOM và 13 lượt trình duyệt; lỗi AUTH-UI-SESSION-001 đã sửa/kiểm tra lại. Không có thay đổi schema/quyền của tài khoản thật hoặc Azure trong lượt này.

### Header Đăng nhập/Đăng ký và liên kết trang tài khoản — flow mới 09/12

Theo xác nhận tiếp theo, thay menu xổ xuống bằng đúng thứ tự: khách có Đăng nhập | Đăng ký | tìm kiếm | giỏ hàng; có phiên chỉ có icon người | tìm kiếm | giỏ hàng. Icon là liên kết thường đến account.html. Khung account dùng header/footer chung, kiểm tra phiên và có đăng xuất để giữ chức năng hiện có; chưa triển khai hồ sơ/địa chỉ/đổi mật khẩu. Khách mở account trở về login với next nội bộ. Nhóm tiện ích xuống hàng khi màn hình nhỏ không đủ chỗ, giữ thứ tự và font/nút của trang cũ.

- Bộ auth-header có 9 ca DOM đạt theo flow mới; các ca menu trước đó là bằng chứng lịch sử. Giữ kiểm tra 401, lỗi /me, phản hồi cũ, bfcache, login có phiên và logout thành công/thất bại. Thêm ca khung account cho khách và cập nhật danh sách đích nội bộ. Không bỏ kiểm tra bảo mật để đổi giao diện.
- [Bằng chứng Edge/SQL local](bang-chung/auth-header-links-2026-12-09.json): 72 lượt kiểm tra thứ tự/ẩn hiện trên chín trang × bốn chiều rộng 1366/768/390/320 × hai trạng thái; ba lượt bổ sung cho icon mở account, logout thật (/me=401) và khách mở account về login giữ next. Tổng **75/75 đạt**, không lỗi JS hoặc tràn ngang. Đã xem ảnh header guest/user ở 320 px và guest desktop. Không thay nghiệm thu Azure/Vercel hoặc thiết bị mobile thật.
- npm.cmd run check đạt: 400 JS, 890 liên kết, 356 trách nhiệm. npm.cmd test: **104 test, 103 đạt, 1 bỏ qua symlink Windows, 0 lỗi** (39,45 giây). Sổ kết quả có 75 ca trình duyệt và 9 ca DOM mới. git diff --check không có lỗi khoảng trắng. Không đổi schema/API hoặc dữ liệu Azure.

### Ghép main 83de52b vào nhánh auth — 09/12

Phiên bản thử: working tree feature/auth-session, HEAD auth b32b08e, MERGE_HEAD 83de52b, merge chưa commit. Nội dung conflict ở AI_USAGE_LOG.md, migrations/README.md, route-contracts.test.js và docs/api/README.md đã được ghép; chỉ người dùng đánh dấu resolved/commit/push sau kiểm tra. Log GĐ2 auth chuyển sang [khai báo cá nhân](../ai-usage/pham-dinh-quang/gd2-authentication.md); GĐ1 và phần các thành viên khác giữ theo main.

Test route giữ 401 cho endpoint cần phiên; auth và callback VNPay thiếu cấu hình trả 503, phần chưa triển khai trả 501. Giữ ví dụ cookie/middleware auth, hợp đồng thanh toán/vận chuyển và bản công bố Huy đã áp dụng baseline 46 bảng. Không lấy bản công bố schema làm kết quả nghiệm thu auth Azure; không chạy DDL/seed hoặc gửi email trong lượt ghép này.

- npm.cmd run check đạt: 412 tệp JS, 918 liên kết, 356 trách nhiệm, 48 dòng phân công, 230 mục báo cáo (trước khi thêm bản ghi lượt này).
- npm.cmd test: **192 test, 191 đạt, 1 bỏ qua symlink Windows, 0 lỗi**, thời gian 107,62 giây. Gồm các test auth và các bộ thanh toán/vận chuyển, health/schema và Studio có trên main. Không bỏ test hoặc hạ chốt bảo mật để giải quyết conflict.
- Kết quả SQL riêng 15 ca và header/trình duyệt 75 lượt trước đó vẫn gắn với bản auth trước merge, không đổi thành kết quả SQL/bản triển khai sau ghép. Cần thử lại chức năng trên môi trường tích hợp khi được công bố sẵn sàng.

### Thu hẹp bản bàn giao về task 18:00 — 09/12

Phạm vi hiện tại: đăng ký/login/logout, băm mật khẩu, phiên, danh tính server và quyền Customer/Admin. GET /me và header kiểm tra phiên được giữ; account.html chỉ là khung với logout. Hồ sơ, địa chỉ, đổi/reset mật khẩu, mail/Brevo và các script/test tương ứng không thuộc bản nộp 18h. Khung chưa triển khai đã có trên main được giữ; không bỏ test bảo mật của auth.

Các mục kết quả phía trên là lịch sử bản trước khi tách, có cả đầu việc task sau; không dùng số test/lượt thử cũ để nghiệm thu bản 18h mới. Kết quả mới phải ghi riêng working tree HEAD a74945e đang merge c7120d7, môi trường và giới hạn. Không chạy SQL chung hoặc gửi email trong lượt tách.

- npm.cmd run check đạt trước khi thêm bản ghi này: 407 JS, 902 liên kết, 351 tệp trách nhiệm, 48 dòng phân công, 230 mục báo cáo. npm.cmd test: **177 test, 176 đạt, 1 bỏ qua symlink Windows, 0 lỗi**, 39,37 giây. Ca mới kiểm tra reset còn khung 501, route xác nhận và trang khôi phục chưa công bố trả 404, không tra tài khoản.
- npm.cmd run test:auth-sql: **15/15 đạt**, 0 bỏ qua, 34,69 giây, trên 127.0.0.1:14333/MemoriaLab_AuthTest. Kiểm tra đủ 19 cột của users/login_attempts/auth_sessions, app không có DDL; hai Customer/một Admin, đăng ký/email trùng/race, sai dữ liệu/nguồn, login/khóa, danh tính server, hết/gia hạn/thu hồi phiên, quyền, seed lặp an toàn. Ca SQL không yêu cầu bảng reset/token của task sau. Dữ liệu phát sinh của lượt thử được dọn riêng, ba fixture giữ nguyên.
- Chạy script auth-verify.sql ở chế độ chỉ đọc trên DB local: 19/19 cột khớp, CHECK/FK đang bật và trusted. npm.cmd run build đạt: 172 file công khai. [Bằng chứng bản 18h](bang-chung/auth-18h-scope-2026-12-09.json). Chưa nghiệm thu Azure/Render/Vercel hoặc gửi mail thật.
