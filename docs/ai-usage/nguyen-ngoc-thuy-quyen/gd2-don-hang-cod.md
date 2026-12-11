# Nhật ký sử dụng AI — Tạo và đọc đơn COD

Người phụ trách: Nguyễn Ngọc Thuý Quyên. Giai đoạn: 2. Ngày thực hiện: 09/12/2026.

## Lần 1 — Viết giao dịch tạo đơn, đọc đơn, xem trước tổng tiền và kiểm thử

- Công cụ AI: Claude (Anthropic)
- Yêu cầu: viết tạo đơn COD/VNPay trong một transaction theo quy định đã đăng ở docs/api/README.md; đọc danh sách/chi tiết đơn theo quyền; tính lại tiền tại server; chuẩn bị thư xác nhận. Không sửa route/controller, không viết thay hàm voucher (Cường), vận chuyển/COD (Vũ Huy), email (Yến); không đổi schema.
- Nguồn: docs/api/README.md mục "Giỏ hàng và đơn hàng"; docs/giai-doan-1/quyen-gio-hang-don-hang.md mục 2–4; create-tables.sql, seed.sql baseline 09/12; hàm quoteShippingForOrder, createShipment, createCodCollection trên main.
- AI hỗ trợ: viết validator, service, model SQL cho đơn; khối giao dịch có hoàn tác; mã đơn ML + ngày + order_id; bản chụp giá/lựa chọn/thiết kế; ghi email_outbox cùng giao dịch; tách phần kiểm tra dòng giỏ dùng chung cho giỏ và đơn; bộ kiểm thử giả lập và script kiểm thử trên SQL Server máy cá nhân.
- Tệp bị tác động: backend/src/services/orders/checkout.service.js, pricing.service.js, query.service.js, confirmation-email.service.js; backend/src/validators/orders/checkout.validator.js, pricing.validator.js, query.validator.js; backend/src/models/orders/order.model.js, order-item.model.js, state-history.model.js, atomic.model.js; backend/src/services/cart/line-check.service.js, items.service.js; backend/src/models/cart/cart.model.js, cart-item.model.js; backend/tests/checkout.test.js; backend/scripts/test-order-local.js; file khai báo này.
- Phần kiểm tra/chỉnh sửa: đối chiếu cột với create-tables.sql; kiểm tra công thức tiền, miễn phí giao từ 300.000đ sau giảm, combo duyệt theo từng thành phần, đơn giữ giá khi giá sản phẩm đổi, khách khác không đọc được đơn, lỗi giữa chừng được hoàn tác.
- Kết quả: npm test đạt 158/158 (15 ca đơn hàng giả lập); script trên SQL Server local (Docker, MemoriaLab_Local) đạt 15/15, dữ liệu thử được rollback. Đơn có mã voucher còn dừng vì hàm voucher chưa triển khai; chưa thử qua đăng nhập thật (PR #23 chưa merge); cart.html chưa nối API; chưa chạy trên Azure. 
