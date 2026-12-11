# Nhật ký sử dụng AI — Giao diện giỏ/thanh toán và sửa PR #32 theo rà soát

Người phụ trách: Nguyễn Ngọc Thuý Quyên. Giai đoạn: 2. Ngày thực hiện: 09–10/12/2026.

## Lần 1 — Giao diện giỏ theo tài khoản, trang thanh toán và kết quả đặt hàng

- Công cụ AI: Claude (Anthropic)
- Yêu cầu: trang giỏ đọc/sửa/xóa qua API khi đã đăng nhập, giữ giỏ trình duyệt khi chưa đăng nhập; trang thanh toán và trang kết quả dùng kiểu nút, header/footer có sẵn và header tài khoản của Quang (PR #23); không đổi markup tĩnh của cart.html.
- Nguồn: API giỏ/đơn trong docs/api/README.md; css/cart.css; header tài khoản trên main; danh sách tỉnh trong backend/database/seed.sql.
- AI hỗ trợ: js/cart/server-cart.js; js/checkout/* (form, phí giao, mã giảm giá, gửi đơn, kết quả); checkout.html, order-result.html, css/checkout.css; bổ sung css/cart.css; backend/tests/cart-ui.test.js.
- Phần kiểm tra/chỉnh sửa: thử trên trình duyệt khổ 1366 px và 390 px với API giả lập; sửa ô mã giảm giá tràn trên điện thoại. Phần chân trang trang giỏ dùng bản sửa của Huy (PR #37), không thêm CSS riêng.
- Giới hạn: chưa đối chiếu từng chi tiết với màn Figma 04_3, 04_4 (làm ở lần sau cùng bảng đối chiếu cải tiến); màn kết quả đặt hàng chưa có trong Figma.

## Lần 2 — Sửa 5 điểm rà soát PR #32 của Huy

- Công cụ AI: Claude (Anthropic)
- Yêu cầu: (1) file xem trước/in phải đúng loại, ready, chưa xóa, đúng chủ, kiểm tra cả lúc thêm giỏ và lúc đặt; (2) combo SP8 đối chiếu thành phần theo template_products và product_components, không tin component_no từ trình duyệt; (3) PRICE_CHANGED trả bảng tiền mới qua HTTP; (4) không tạo đơn bằng biểu phí chưa duyệt; (5) chạy lại kiểm tra và ghi rõ phạm vi.
- Nguồn: nhận xét rà soát PR #32 trong Doc nhóm; create-tables.sql, seed.sql, migration 006 (bảng files); hàm phí giao của Vũ Huy.
- AI hỗ trợ: sửa models/cart/cart.model.js, services/cart/line-check.service.js, items.service.js, orders/pricing.service.js, checkout.service.js; thêm trường details công khai trong middlewares/error.middleware.js và js/core/api-client.js; chặn biểu phí chưa duyệt trong services/shipping/quote.service.js (quoteShippingForOrder, hàm dùng chung của Vũ Huy) và cập nhật ca kiểm thử của hàm này; thêm ca kiểm thử giả lập, ca qua route HTTP và ca trên SQL local.
- Phần kiểm tra/chỉnh sửa: không đổi dữ liệu draft của seed thành approved; script SQL local thêm một phiên bản biểu phí đã duyệt riêng trong transaction kiểm thử rồi rollback; lỗi 5xx không trả dữ liệu nội bộ.
- Kết quả: npm test 232 đạt (trước Lần 3), 1 bỏ qua có sẵn, 0 lỗi; npm run check đạt; SQL Server local (Docker, MemoriaLab_Local): test-cart-local.js 21/21, test-order-local.js 19/19 (đã gồm thay đổi ở Lần 3), dữ liệu thử được rollback. Chưa kiểm tra: voucher (chờ Cường), email thật (chờ Yến), route xem trước tổng tiền (chưa có route), Studio gửi preview/file in thật (chờ Vanh), chạy trên Azure/Vercel. Huy kiểm tra Pull Request và tự merge.

## Lần 3 — Bỏ COD theo quyết định của nhóm (10/12)

- Công cụ AI: Claude (Anthropic)
- Yêu cầu: nhóm chốt bỏ COD, giữ VNPay Sandbox (Doc nhóm, mục Thanh toán). Đơn chỉ nhận VNPay; đặt xong chuyển sang cổng VNPay; không tạo bản ghi thu COD.
- Nguồn: Doc nhóm mục 4 Thanh toán; route POST /api/payments/vnpay/create và dịch vụ IPN của Vũ Huy (không sửa).
- AI hỗ trợ: validators/orders/checkout.validator.js chỉ nhận VNPAY; services/orders/checkout.service.js bỏ nhánh COD (đơn awaiting_payment, hạn 24 giờ, thiết kế chưa vào hàng duyệt); nội dung thư xác nhận; js/checkout/payment.js, page.js, result.js (xin link VNPay sau khi tạo đơn, nút Thanh toán VNPay khi đơn còn chờ thanh toán); css/checkout.css; thêm route POST /api/orders/quote (xem trước tổng tiền và mã giảm giá, gọi evaluateVoucher của Cường trong cùng công thức) và trang thanh toán dùng route này; cập nhật tests/checkout.test.js, tests/cart-ui.test.js, scripts/test-order-local.js theo voucher Cường đã merge (PR #36).
- Phần kiểm tra/chỉnh sửa: trạng thái "đã thanh toán" chỉ đọc từ server, trình duyệt không tự báo thành công; cổng VNPay chưa sẵn sàng thì đơn vẫn giữ và khách thanh toán lại ở trang kết quả.
- Kết quả: npm test 233 đạt, 1 bỏ qua có sẵn, 0 lỗi; npm run check đạt. Chưa có: chuyển đơn từ awaiting_payment sang pending_review sau khi VNPay báo đã thanh toán (giao tiếp trạng thái với phần IPN của Vũ Huy, làm ở phần việc tiếp theo); chưa thử với cấu hình VNPay Sandbox thật.
