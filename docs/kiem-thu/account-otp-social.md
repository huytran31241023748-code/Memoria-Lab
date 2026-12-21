# Xác thực tài khoản trên feature/account-otp-social-login

## Gỡ đăng nhập Facebook ngày 20/12/2026

- Node.js 24, 26/26 ca liên quan đến xác thực, giao diện tài khoản, email và hợp đồng API đạt. Hai đường dẫn Facebook cũ trả HTTP 404, API hồ sơ bỏ qua liên kết Facebook đã lưu và kiểm thử xác thực Google, OTP vẫn đạt với dịch vụ mô phỏng.
- 5/5 ca DOM mô phỏng đạt, gồm đăng nhập, đăng ký, liên kết Google, trạng thái đã liên kết và ẩn nút khi chỉ nhận cấu hình Facebook cũ.
- Toàn bộ tệp `backend/tests/*.test.js` đạt 1.043 ca, bỏ qua 3 ca, không có lỗi. `npm run check` đạt.
- Không kiểm thử với tài khoản Google thật hoặc gửi OTP qua Brevo trên môi trường trực tuyến trong lượt này. Không cần chạy thêm SQL.

## Kiểm thử phiên bản xác thực ban đầu

- 22 ca trong auth-frontend, auth-http và route-contracts đạt trên Node local.
- Một ca DOM bổ sung đạt với phản hồi 202 mô phỏng, mã thiếu chữ số bị chặn và mã bắt đầu bằng 0 được giữ nguyên.
- 3 ca account-access.test.js đạt với dịch vụ mô phỏng. Kiểm tra OTP sai và đúng, ràng buộc callback, email trùng và Facebook chưa liên kết.
- MemoriaLab_AuthTest thiếu quyền CREATE TABLE. Bản thay tên bảng bằng bảng tạm chạy hai lần, kiểm tra mã sai, đúng, dùng lại và ghi đọc liên kết, sau đó rollback. Chưa xác nhận khóa ngoại trên bảng thật.
- Chrome local 1440 và 390 px dùng API mô phỏng. Kiểm tra Google và Facebook chưa liên kết, đăng ký Google quay về tài khoản, đóng cửa sổ desktop rồi thử lại, xác nhận xóa avatar và mở lại hộp thoại. Tài nguyên ngoài máy bị chặn trong lượt thử.
- 20 ca Node trong auth-avatar, account-access, auth-frontend và admin-account-access đạt. Có kiểm tra xóa lỗi rồi thử lại và lấy chủ ảnh từ phiên.
- Chưa thử Azure, xóa avatar trên SQL thật, gửi thư Brevo thật hay xác thực Google và Facebook thật. Xem [hướng dẫn nghiệm thu](../api/account-otp-social.md).
- Email OTP được xem trước trên Chrome ở 320, 390 và 640 px với logo local, không tràn ngang. 5/5 ca email-service và account-access đạt khi mô phỏng API, gồm mã có số 0 đầu trong cả hai định dạng. Chưa gửi thư thật hoặc kiểm tra trên Gmail và Outlook.

## Kiểm tra hồi quy Dashboard ngày 18/12/2026

GitHub Actions và local cùng lỗi tại ca chọn tám KPI vì ngày có doanh thu 10/12 nằm ngoài bộ lọc bảy ngày. Cố định ngày giả lập 11/12/2026 riêng cho ca này. Local đạt 15/15 ca Dashboard và npm run check. npm test đạt 981 ca, bỏ qua 3, không có lỗi. Chưa chạy lại GitHub Actions với bản sửa.

## Hủy liên kết và xóa tài khoản · 20/12/2026

Lượt kiểm tra bổ sung có cả email-service đạt 30/30 ca local. Dùng Brevo mô phỏng để đối chiếu mã có số 0 đầu, thời hạn, cảnh báo không thể hoàn tác và tiêu đề không chứa OTP. Chưa xác minh thư đến hộp thư thật.

Chạy 27 ca trong account-access, account-removal, admin-users-list và auth-frontend trên Node.js local, đạt 27. Popup dùng jsdom, mail và kho dữ liệu mô phỏng. Kiểm tra nút Hủy, gửi lặp, sai mã, thử lại, ràng buộc phiên và mật khẩu.

Trên SQL Express riêng, tạo cơ sở dữ liệu tạm từ baseline và các migration liên quan, chạy migration xóa hai lần. Thử trực tiếp các câu SQL của model với hồ sơ và đơn đã thanh toán giả lập. Gỡ Google, giới hạn gửi lại, mã sai, mã đúng, ẩn danh, thu hồi phiên và giữ đơn đã thanh toán đều đạt. Hoàn tác và dọn cơ sở dữ liệu thử. Chưa thử toàn luồng HTTP với SQL thật, Azure, Google hoặc Brevo thật.

Sau khi bỏ API xóa dành cho Admin, 35/35 ca local đạt trong account-removal, admin-users-list, admin-users-ui và email-service. Kiểm tra bằng jsdom và API giả việc cập nhật tổng số, dọn thẻ khách, ẩn phân trang khi danh sách trống và tạm dừng khi mở hộp thoại, không thao tác hoặc ẩn trang.

Sau khi rà chú thích và mẫu thư, 55/55 ca local đạt trong account-access, account-removal, admin-users-list, admin-users-ui, admin-users-reviews-ui, email-service và auth-frontend. Dùng cùng OTP giả và URL HTTPS mẫu, đối chiếu tiêu đề, HTML và văn bản đăng ký với bản trong Git trước khi tách mẫu. Cả ba trùng khớp. Kiểm thử tự động so sánh thẻ HTML và kiểu trình bày giữa hai thư. Chưa gửi qua Brevo thật.


## Điều kiện xóa tài khoản trong PR #113

- 71 ca local đạt ở nhóm xác thực, tài khoản, checkout, QR và giao diện. Kiểm tra từ chối gửi và dùng OTP khi còn vướng đơn hoặc chia sẻ, giữ phiên khi bị chặn, tiếp tục nhập mã khi đã qua một phút và mở ô gửi mã mới sau năm phút.
- 12 ca dữ liệu trên SQL Server local với truy vấn điều kiện của model. Các ca gồm đơn chờ thanh toán, đang xử lý, đối soát, hoàn tiền, đơn đã đóng, QR đã tắt hoặc hết hạn, đơn QR đã hủy và thư xác nhận mới, cũ hoặc đã gửi.
- Trên SQL Server local riêng, script migration chạy hai lần và giữ nguyên dữ liệu người dùng thử. Bộ hồi quy ở commit `249f243` có 1.059 ca đạt, 0 lỗi và 3 bỏ qua. Build và kiểm tra cấu trúc repo đạt. [GitHub Actions](https://github.com/huytran31241023748-code/Memoria-Lab/actions/runs/50651130105/job/156292712513).
- Sau lượt thử local, Huy áp dụng migration trên `MemoriaLab_Dev`. Azure Query editor xác nhận `deleted_at_bytes = 8`, bảng `account_deletion_codes` tồn tại và `lock_constraint_ok = 1`. Vercel và Render đã có nút Xóa tài khoản. Lượt kiểm tra triển khai dùng truy cập chỉ đọc, chưa gửi OTP thật hay xóa tài khoản thật. [Nhật ký triển khai](../trien-khai/phien-ban.md).
