# Review và sửa PR #75 — 13/12/2026

Huy yêu cầu review PR Quyên, tự sửa nếu lỗi ít. Nền 6e25a07; ghép thử với main 9f9e830 không xung đột. Giữ phạm vi nối hành động phía khách, không thay backend/SQL/hủy đơn.

## Các điểm đã đối chiếu

- Thanh toán lại gọi API tạo yêu cầu VNPay cho đúng order_id; backend tiếp tục quyết định quyền/trạng thái/thời hạn.
- SP7 tải /api/orders/:orderId/items/:orderItemId/print để dùng thành phẩm QR theo dòng đơn; SP8 giữ hai file thành phần.
- Link memory-edit.html?order_item_id và memory.html?order_item_id khớp module trang kỷ niệm hiện có. Chỉ hiện khối sau mua khi paid và đơn không cancelled.

## Lỗi nhỏ đã sửa

1. HEAD 401/403/500 bị coi là đang chuẩn bị ảnh: phân biệt hết phiên/thiếu quyền/file đang xử lý/lỗi máy chủ; chỉ cho tải khi response image thành công. Thêm Kiểm tra lại ảnh cho lỗi có thể thử lại và trạng thái xử lý, chặn gửi trùng HEAD khi đang chờ; HEAD có timeout 10 giây.
2. Thanh toán lại bị backend từ chối vì paid/hết hạn/không còn payable/đang đối soát/mất quyền nhưng nút vẫn bật: giữ nút khóa và yêu cầu tải lại chi tiết đơn. Lỗi mạng tạm thời vẫn được thử lại; giữ chống bấm lặp.

Regression HEAD 500 thất bại trước sửa, sau sửa bộ order-flow/payment-result/download HTTP đạt 33/33. Ca mới thử tương tác bằng jsdom, API/probe giả lập; bộ HTTP dùng Express route thật với phiên/service giả lập. Chưa nghiệm thu Azure, R2, giao dịch VNPay Sandbox, khóa liên trình hoặc hiển thị trên thiết bị thật. Không coi CI xanh hoặc test mock là nghiệm thu tích hợp.
