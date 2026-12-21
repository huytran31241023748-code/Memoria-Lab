# Triển khai Memoria Lab trên Vercel và Render

Để cài và chạy trên máy mới, dùng [Setup Guide](../SETUP_GUIDE.md). Tài liệu này hướng dẫn môi trường triển khai công khai.

| Dịch vụ | Vai trò |
| --- | --- |
| Vercel | Tạo bản giao diện qua `npm run build`. `vercel.json` chuyển tiếp `/api/*` tới Render. |
| Render | Chạy Node.js/Express qua `npm start` từ gốc repo. Cấu hình môi trường API tại Render. |
| Azure SQL | Lưu dữ liệu ứng dụng. Backend truy cập qua `mssql` theo quyền kết nối được cấp. |
| Cloudflare R2 | Lưu tệp riêng tư. API kiểm tra quyền trước khi cấp đường dẫn. CORS của bucket cho phép origin và thao tác tải tệp cần thiết. Tài nguyên giao diện công khai được đóng gói cùng frontend. |
| Brevo | Gửi email qua HTTPS API từ backend. |
| Google OAuth | Đăng ký, đăng nhập và liên kết Google cho Customer. Hai khóa Google đặt trên Render. URI chuyển hướng dùng tên miền Vercel đang phục vụ website theo [hướng dẫn xác thực](../api/account-otp-social.md). |
| VNPay Sandbox | Nhận thanh toán thử và trả kết quả theo cấu hình Return URL và IPN. |

## Trình tự cấu hình

1. Kiểm tra phiên bản mã và migration cần áp dụng. Chuẩn bị Azure SQL theo [sổ migration](../../backend/database/migrations/README.md).
2. Cấu hình Render theo [mẫu biến môi trường](../../backend/.env.example) và [hướng dẫn backend](../../backend/README.md). Thiết lập URL ứng dụng, phiên đăng nhập, quyền Azure SQL, R2, Brevo, Google OAuth và VNPay Sandbox tại dịch vụ tương ứng. Các biến xác thực dùng chung đã cấp được tái sử dụng cho OTP xóa tài khoản. Giữ khóa thật trong phần cấu hình dịch vụ.
3. Cấu hình Vercel theo [vercel.json](../../vercel.json) và đối chiếu đích chuyển tiếp API. Xác minh origin dùng khi truy cập tệp R2 và URL công khai dùng cho VNPay, QR.
4. Kiểm tra Render và Vercel theo đúng commit trước khi nghiệm thu. Trong Vercel, **Production** theo dõi `main`. Nếu commit đã merge chưa có trong **Deployments**, chọn **Create Deployment**, chọn `main` rồi đối chiếu commit trước khi bấm **Deploy to Production**. Chỉ xác nhận giao diện cập nhật khi bản Production ở trạng thái Ready và tên miền chính đã phục vụ bản đó.
5. Dùng `/api/health` để kiểm tra tiến trình, `/api/ready` để kiểm tra kết nối SQL. Sau khi triển khai thay đổi tài khoản, kiểm tra **Admin → Người dùng**, điều kiện xóa tài khoản và gửi OTP bằng tài khoản thử. Tra [hồ sơ kiểm thử](../kiem-thu/) để đối chiếu môi trường và bằng chứng.

Xem [nhật ký phiên bản](phien-ban.md) để tra mốc đã áp dụng và [hướng dẫn sao lưu, khôi phục](sao-luu-khoi-phuc.md) khi thay đổi dữ liệu. [Hướng dẫn Vercel cũ](https://github.com/huytran31241023748-code/Memoria-Lab/blob/60995bc/docs/trien-khai/vercel.md) được lưu trong lịch sử Git.
