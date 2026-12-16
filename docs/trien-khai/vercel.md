# Triển khai Memoria Lab trên Vercel và Render

Để cài và chạy trên máy mới, dùng [Setup Guide](../SETUP_GUIDE.md). Tài liệu này hướng dẫn môi trường triển khai công khai.

| Dịch vụ | Vai trò |
| --- | --- |
| Vercel | Tạo bản giao diện qua `npm run build`. `vercel.json` chuyển tiếp `/api/*` tới Render. |
| Render | Chạy Node.js/Express qua `npm start` từ gốc repo. Cấu hình môi trường API tại Render. |
| Azure SQL | Lưu dữ liệu ứng dụng. Backend truy cập qua `mssql` theo quyền kết nối được cấp. |
| Cloudflare R2 | Lưu tệp riêng tư. API kiểm tra quyền trước khi cấp đường dẫn. CORS của bucket cho phép origin và thao tác tải tệp cần thiết. Tài nguyên giao diện công khai được đóng gói cùng frontend. |
| Brevo | Gửi email qua HTTPS API từ backend. |
| VNPay Sandbox | Nhận thanh toán thử và trả kết quả theo cấu hình Return URL và IPN. |

## Trình tự cấu hình

1. Kiểm tra phiên bản mã và migration cần áp dụng. Chuẩn bị Azure SQL theo [sổ migration](../../backend/database/migrations/README.md).
2. Cấu hình Render theo [mẫu biến môi trường](../../backend/.env.example) và [hướng dẫn backend](../../backend/README.md). Thiết lập URL ứng dụng, phiên đăng nhập, quyền Azure SQL, R2, Brevo và VNPay Sandbox tại dịch vụ tương ứng. Giữ khóa thật trong phần cấu hình dịch vụ.
3. Cấu hình Vercel theo [vercel.json](../../vercel.json) và đối chiếu đích chuyển tiếp API. Xác minh origin dùng khi truy cập tệp R2 và URL công khai dùng cho VNPay, QR.
4. Kiểm tra trang chủ, `/api/health`, `/api/ready` và các luồng có phụ thuộc theo [hồ sơ kiểm thử](../kiem-thu/). Health xác nhận API đáp ứng. Kiểm tra nghiệp vụ cần đối chiếu dữ liệu, tệp, email hoặc giao dịch tương ứng.

Xem [nhật ký phiên bản](phien-ban.md) để tra mốc đã áp dụng và [hướng dẫn sao lưu, khôi phục](sao-luu-khoi-phuc.md) khi thay đổi dữ liệu. [Hướng dẫn Vercel cũ](https://github.com/huytran31241023748-code/Memoria-Lab/blob/60995bc/docs/trien-khai/vercel.md) được lưu trong lịch sử Git.
