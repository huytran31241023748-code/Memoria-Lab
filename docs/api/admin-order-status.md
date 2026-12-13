# Chuyển trạng thái đơn bởi Admin

`PATCH /api/admin/orders/:orderId/status`, body `{ "status": "in_production" }` hoặc `handed_over` hoặc `completed`. Yêu cầu phiên Admin và Origin tin cậy. Chuyển lần lượt `approved` → `in_production` → `handed_over` → `completed`, kiểm tra VNPay đã `paid`, không có yêu cầu hủy; khóa đơn, kiểm tra và ghi lịch sử trong cùng giao dịch. Không thay đổi trạng thái thanh toán hoặc tự hủy/hoàn tiền.

Chi tiết đơn trong quản trị dùng `GET /api/admin/orders/:orderId`; route này chỉ dành cho Admin. API Customer `GET /api/orders/:orderId` vẫn dành riêng cho Customer.

Trước sản xuất, SP1–SP6 cần file in hợp lệ của phiên bản đã đặt và SP8 cần đủ hai thành phần. SP7 cần file PNG đã ghép QR được gắn vào đúng `order_item_id`, đúng chủ đơn, có mục đích `print`, chưa xóa và có trạng thái `ready` ở cả dòng đơn và file. File in thiết kế gốc không thay thế được bản đã ghép QR. Nếu bản in chưa hợp lệ, API trả `409 DESIGN_QR_PRINT_NOT_READY`. Việc khách đã tạo nội dung trang kỷ niệm hay chưa không ảnh hưởng điều kiện này.

Chuyển `handed_over` yêu cầu vận chuyển `shipping` hoặc `delivered`; chuyển `completed` yêu cầu `delivered`. Yêu cầu hủy đang chờ chặn chuyển trạng thái. Admin từ chối yêu cầu hủy sẽ gỡ điều kiện chặn đó. API trả 409 khi điều kiện không đạt hoặc trạng thái đổi đồng thời, 401/403 khi thiếu quyền, và 404 nếu không có đơn. Cường còn cần nối thao tác vào giao diện Admin.

API ghi `orders.order_status`, cùng nguồn mà `GET /api/orders` và `GET /api/orders/:orderId` trả về cho Customer. Trang tài khoản thấy trạng thái mới khi tải lại hoặc tải lại dữ liệu; không có cập nhật tự động khi tab đang mở. Các bảng `orders`, `order_status_history`, `shipments`, `order_items`, `order_item_components`, `design_versions` và `files` phải có sẵn theo schema nhóm; không thêm cột/bảng hay migration.

Đã thử trên SQL Server riêng `MemoriaLab_AddressTest`: dữ liệu đơn, thiết kế và vận chuyển giả nằm trong giao dịch được hoàn tác; giả lập đơn đã paid và các trạng thái vận chuyển rồi gọi service Admin qua ba bước, kiểm tra Customer đọc lại `completed` và ba dòng lịch sử Admin. Đã kiểm tra bị từ chối nếu vận chuyển chưa phù hợp. Đây là kiểm thử service/SQL, không chứng minh API HTTP, VNPay Sandbox, giao diện hoặc Azure hoạt động đầu-cuối. Bộ thử nền liên quan đạt 21/22 ca; một ca giỏ hàng chưa có ảnh lỗi CHECK vì database thử chưa có migration 009.
