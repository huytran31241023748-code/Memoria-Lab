# Kiểm thử sửa PR #76 — 13/12/2026

Nền `main` tại `a4d9e3a`. Giữ các route Admin của cả hai phía và module thao tác chi tiết đơn của PR #75. Dữ liệu bên dưới đều là dữ liệu thử.

## Minh chứng giao diện

Trong Edge headless ở 1024 × 740, giữ yêu cầu hủy ở trạng thái chờ và phát sự kiện `cancel` tương ứng với Escape. Phiên bản cũ đóng popup và vẫn để nút hủy khóa trong lúc chờ. Phiên bản sửa giữ popup và thông báo **Đang gửi…**.

- [Ảnh trước sửa](bang-chung/pr76-popup-before-2026-12-13.png)
- [Ảnh sau sửa](bang-chung/pr76-popup-after-2026-12-13.png)

Ca DOM kiểm tra thêm việc nhấn gửi lặp, thất bại rồi thử lại, rời màn hình khi đang gửi và đọc lại chi tiết sau hủy. Các bài kiểm thử PR #75 kiểm tra đơn hết hạn, thanh toán đã xác nhận, file SP7 theo dòng đơn và hai file SP8.

## Minh chứng API

| Trước | Request | Response | Sau |
| --- | --- | --- | --- |
| Đơn 9 ở `approved`, yêu cầu 1 đang chờ | `POST /api/admin/orders/9/cancel/reject` với `{"request_id":999,"reason":"Đã chuẩn bị vật liệu"}` | `409 CANCEL_REQUEST_CHANGED` | Yêu cầu 1 vẫn đang chờ |
| Đơn 9 ở `approved`, yêu cầu 1 đang chờ | `POST /api/admin/orders/9/cancel/reject` với `{"request_id":1,"reason":"Đã chuẩn bị vật liệu"}` | `200`, `order_status: approved`, `cancel_request.status: rejected` | Bỏ cờ chờ, lưu lịch sử của khách và Admin |
| Yêu cầu 1 đã bị từ chối | Gửi lại cùng request | `409 CANCEL_UNAVAILABLE` | Chỉ có một quyết định từ chối |
| Đơn 9 ở `awaiting_payment`, chưa trả | `POST /api/orders/9/cancel-unpaid` với `{}` | `200`, `order_status: cancelled` | Trang chi tiết gọi lại `GET /api/orders/9` và hiện **Đã hủy** |

Ba dòng đầu chạy qua route HTTP Express với phiên và model giả lập. Dòng cuối đến từ kiểm thử DOM giả lập API. Service test kiểm tra tiếp việc từ chối xong có thể chuyển sang sản xuất, chặn gửi lúc đã sản xuất, duyệt đơn paid vẫn cần xử lý hoàn tiền và giao dịch đang chờ đối soát bị chặn.

## SQL Server riêng

`backend/tests/pr76-qr-print-local.integration.js` chạy truy vấn chuẩn của model trên bảng tạm trong transaction của database local `MemoriaLab_AddressTest`, sau đó rollback. Ca kiểm thử chấp nhận file QR đúng dòng, từ chối file thiết kế gốc, file sai chủ, file đã xóa và file của dòng khác. Ca service riêng kiểm tra đơn mua chung SP7 với sản phẩm khác và việc trang kỷ niệm chưa có nội dung.

~~~powershell
$env:SQL_DATABASE = 'MemoriaLab_AddressTest'
node --env-file=backend/.env.auth-local --test backend/tests/pr76-qr-print-local.integration.js
~~~

Database thử chưa áp migration 015 cho bảng nghiệp vụ. Phần này mới kiểm chứng truy vấn SP7 trên SQL Server bằng bảng tạm và luồng hủy bằng HTTP/service giả lập. Chưa nghiệm thu Azure, R2 hay giao dịch VNPay Sandbox đầu-cuối.
