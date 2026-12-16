# Memoria Lab

Website thương mại điện tử sản phẩm lưu niệm cá nhân hóa. Khách chọn sản phẩm, chụp hoặc tải ảnh, chỉnh thiết kế, đặt in và thanh toán qua VNPay Sandbox. SP7 có trang kỷ niệm truy cập qua QR. Khu vực Admin hỗ trợ quản lý cửa hàng và xử lý đơn.

[Website](https://memorialab.vercel.app/) · [Yêu cầu hiện hành](REQUIREMENTS.md) · [Nhật ký thay đổi phạm vi](CHANGELOG.md)

## Chạy và kiểm tra

Cần Node.js 24. Chạy từ thư mục gốc:

```sh
npm ci
npm start
```

Mở http://localhost:3000. Với chức năng cần SQL, cấu hình theo [hướng dẫn backend](backend/README.md) và [mẫu biến môi trường](backend/.env.example). Xem [sổ migration](backend/database/migrations/README.md) trước khi chuẩn bị hoặc nâng cấp cơ sở dữ liệu.

Dùng `npm run check` để kiểm tra cấu trúc và cú pháp, `npm test` để chạy bộ test và `npm run db:check` để kiểm tra kết nối SQL đã cấu hình.

## Cấu trúc và triển khai

| Phần | Công nghệ hoặc thư mục |
| --- | --- |
| Giao diện | HTML/CSS/JavaScript, Konva.js. Mã nguồn ở các tệp HTML gốc, `css/`, `js/`, `images/` và `assets/`. |
| Backend | Node.js/Express ở `backend/src/`. |
| Cơ sở dữ liệu | SQL Server qua `mssql`. Baseline, seed và migration ở `backend/database/`. |
| Môi trường triển khai | Vercel cho giao diện, Render cho API, Azure SQL, Cloudflare R2 và Brevo. Xem [hướng dẫn triển khai](docs/trien-khai/vercel.md). |

## Tài liệu nhóm

- [Mục lục tài liệu](docs/README.md), [quy ước dự án](docs/QUY_UOC_DU_AN.md) và [cách đóng góp](CONTRIBUTING.md).
- [Hướng dẫn dành cho AI Agent](AGENTS.md) và [nhật ký sử dụng AI](AI_USAGE_LOG.md).
- [Kế hoạch dự án](PROJECT_PLAN.md), [nhật ký tích hợp](INTEGRATION_LOG.md) và [báo cáo nhóm](docs/bao-cao/README.md).
