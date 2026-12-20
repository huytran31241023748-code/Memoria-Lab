# Xác thực tài khoản trên feature/account-otp-social-login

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
