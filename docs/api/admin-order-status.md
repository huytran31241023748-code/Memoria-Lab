# Chuyển trạng thái đơn bởi Admin

`PATCH /api/admin/orders/:orderId/status`, body `{ "status": "in_production" }` hoặc `handed_over` hoặc `completed`. Yêu cầu phiên Admin và Origin tin cậy. Chuyển lần lượt `approved` → `in_production` → `handed_over` → `completed`, kiểm tra VNPay đã `paid`, không có yêu cầu hủy; khóa đơn, kiểm tra và ghi lịch sử trong cùng giao dịch. Không thay đổi trạng thái thanh toán hoặc tự hủy/hoàn tiền.

Chi tiết đơn trong quản trị dùng `GET /api/admin/orders/:orderId`; route này chỉ dành cho Admin. API Customer `GET /api/orders/:orderId` vẫn dành riêng cho Customer.

Trước sản xuất kiểm tra file của từng phiên bản thiết kế, hai thành phần SP8; SP7 còn chặn vì bản in có QR chưa được xác nhận. Chuyển `handed_over` yêu cầu vận chuyển `shipping` hoặc `delivered`; chuyển `completed` yêu cầu `delivered`. Nếu sai điều kiện hoặc trạng thái đổi đồng thời, trả 409; thiếu quyền trả 401/403, không có đơn trả 404. Chưa nối giao diện Admin; Cường nhận API để tích hợp. Đơn và giao vận do Quyên và Vũ Huy review trước tích hợp.

API ghi `orders.order_status`, cùng nguồn mà `GET /api/orders` và `GET /api/orders/:orderId` trả về cho Customer. Trang tài khoản thấy trạng thái mới khi tải lại hoặc tải lại dữ liệu; không có cập nhật tự động khi tab đang mở. Các bảng `orders`, `order_status_history`, `shipments`, `order_items`, `order_item_components`, `design_versions` và `files` phải có sẵn theo schema nhóm; không thêm cột/bảng hay migration.

Đã thử trên SQL Server riêng `MemoriaLab_AddressTest`: dữ liệu đơn, thiết kế và vận chuyển giả nằm trong giao dịch được hoàn tác; giả lập đơn đã paid và các trạng thái vận chuyển rồi gọi service Admin qua ba bước, kiểm tra Customer đọc lại `completed` và ba dòng lịch sử Admin. Đã kiểm tra bị từ chối nếu vận chuyển chưa phù hợp. Đây là kiểm thử service/SQL, không chứng minh API HTTP, VNPay Sandbox, giao diện hoặc Azure hoạt động đầu-cuối. Bộ thử nền liên quan đạt 21/22 ca; một ca giỏ hàng chưa có ảnh lỗi CHECK vì database thử chưa có migration 009.
