# API nền tảng và hợp đồng cần hoàn thiện

Đọc [điểm nối và trách nhiệm](../quyet-dinh-ky-thuat.md). Danh mục bên dưới mô tả route hiện có; không tự thêm endpoint chỉ vì một ví dụ trong đặc tả thành viên khác dùng tên khác. Chủ module chốt hợp đồng API với người sử dụng; Huy kiểm soát tên bảng/cột/quan hệ, Yến chuẩn bị mã lớp kết nối mssql, Huy cấu hình kết nối thực tế. Chủ module tự cập nhật đúng phần của mình trong tài liệu này; Huy điều phối merge khi nhiều PR đụng cùng đoạn, không ghi đè hợp đồng của nhau. Các kết quả/endpoint đã chạy phải được giữ nguyên khi cập nhật tài liệu.

Thành công `{success:true,data:...}`; lỗi `{success:false,error:{code,message},requestId}`.
Tiền VND là số nguyên, không nhận tổng tiền client làm giá chuẩn. Tên trường cuối phải khớp đặc tả và từ điển SQL.
`401` chưa xác thực, `403` sai quyền, `400` đầu vào sai, `404` không tồn tại, `501` chưa triển khai, `503` dịch vụ chưa sẵn sàng.

`GET /api/health`: chỉ server. `GET /api/ready`: truy vấn SQL thật, không kiểm chứng schema nghiệp vụ.
Không có tài khoản đăng nhập hoạt động trong bộ khung. Đường riêng tư chặn trước service; đường công khai chưa làm trả 501.
Callback VNPay không yêu cầu đăng nhập nhưng khi triển khai **bắt buộc** xác minh chữ ký/số tiền/mã đơn và chống lặp.

| Phương thức | Đường dẫn | Chủ module | Trạng thái |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Quang | Chưa triển khai; công khai/callback |
| POST | `/api/auth/login` | Quang | Chưa triển khai; công khai/callback |
| POST | `/api/auth/logout` | Quang | Chưa triển khai; cần xác thực |
| POST | `/api/auth/password-reset` | Quang | Chưa triển khai; công khai/callback |
| GET | `/api/auth/me` | Quang | Chưa triển khai; cần xác thực |
| PATCH | `/api/auth/me` | Quang | Chưa triển khai; cần xác thực |
| GET | `/api/auth/addresses` | Quang | Chưa triển khai; cần xác thực |
| POST | `/api/auth/addresses` | Quang | Chưa triển khai; cần xác thực |
| GET | `/api/products` | Kim Anh | Chưa triển khai; công khai/callback |
| GET | `/api/products/:productId` | Kim Anh | Chưa triển khai; công khai/callback |
| POST | `/api/designs` | Vanh | Chưa triển khai; cần xác thực |
| GET | `/api/designs/:designId` | Vanh | Chưa triển khai; cần xác thực |
| PUT | `/api/designs/:designId` | Vanh | Chưa triển khai; cần xác thực |
| POST | `/api/designs/:designId/versions` | Vanh | Chưa triển khai; cần xác thực |
| POST | `/api/designs/:designId/export` | Vanh | Chưa triển khai; cần xác thực |
| GET | `/api/cart` | Quyên | Chưa triển khai; cần xác thực |
| POST | `/api/cart/items` | Quyên | Chưa triển khai; cần xác thực |
| PATCH | `/api/cart/items/:itemId` | Quyên | Chưa triển khai; cần xác thực |
| DELETE | `/api/cart/items/:itemId` | Quyên | Chưa triển khai; cần xác thực |
| GET | `/api/orders` | Quyên | Chưa triển khai; cần xác thực |
| POST | `/api/orders` | Quyên | Chưa triển khai; cần xác thực |
| GET | `/api/orders/:orderId` | Quyên | Chưa triển khai; cần xác thực |
| POST | `/api/orders/:orderId/cancel` | Quyên | Chưa triển khai; cần xác thực |
| POST | `/api/orders/:orderId/revisions` | Quyên | Chưa triển khai; cần xác thực |
| POST | `/api/memories` | Huy | Chưa triển khai; cần xác thực |
| GET | `/api/memories/shared/:shareCode` | Huy | Chưa triển khai; công khai/callback |
| PATCH | `/api/memories/:memoryId` | Huy | Chưa triển khai; cần xác thực |
| POST | `/api/memories/:memoryId/disable` | Huy | Chưa triển khai; cần xác thực |
| POST | `/api/payments/vnpay/create` | Vũ Huy | Chưa triển khai; cần xác thực |
| GET | `/api/payments/vnpay/return` | Vũ Huy | Chưa triển khai; công khai/callback |
| GET | `/api/payments/vnpay/ipn` | Vũ Huy | Chưa triển khai; công khai/callback |
| POST | `/api/payments/cod` | Vũ Huy | Chưa triển khai; cần xác thực |
| POST | `/api/shipping/quote` | Vũ Huy | Chưa triển khai; cần xác thực |
| GET | `/api/shipping/:orderId` | Vũ Huy | Chưa triển khai; cần xác thực |
| POST | `/api/vouchers/quote` | Cường | Chưa triển khai; cần xác thực |
| POST | `/api/uploads` | Yến | Chưa triển khai; cần xác thực |
| GET | `/api/uploads/:fileId` | Yến | Chưa triển khai; cần xác thực |
| GET | `/api/assets` | Cường | Chưa triển khai; công khai/callback |
| GET | `/api/reviews/products/:productId` | Kim Anh | Chưa triển khai; công khai/callback |
| POST | `/api/reviews/products/:productId` | Kim Anh | Chưa triển khai; cần xác thực |
| GET | `/api/admin/dashboard` | Cường | Chưa triển khai; cần xác thực |
| GET | `/api/admin/orders` | Cường | Chưa triển khai; cần xác thực |
| POST | `/api/admin/orders/:orderId/approve` | Cường | Chưa triển khai; cần xác thực |
| POST | `/api/admin/orders/:orderId/request-revision` | Cường | Chưa triển khai; cần xác thực |
| GET | `/api/admin/orders/:orderId/print` | Cường | Chưa triển khai; cần xác thực |

Trước khi bật một endpoint, chủ phần việc bổ sung bảng: yêu cầu đầu vào, phản hồi, dữ liệu cần lưu,
quyền sở hữu, điều kiện trạng thái, lỗi và ví dụ. Admin gọi service nghiệp vụ của chủ module;
không viết công thức tiền/trạng thái đơn thứ hai trong `admin.service.js`.
