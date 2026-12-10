# Nhật ký sử dụng AI — Giỏ và đơn theo QUY TẮC THIẾT KẾ mới (GĐ3)

Người phụ trách: Nguyễn Ngọc Thuý Quyên. Giai đoạn: 3. Ngày thực hiện: 10–11/12/2026.

## Lần 1 — Backend giỏ/đơn, migration 009 và hợp đồng API

- Công cụ AI: Claude (Anthropic)
- Yêu cầu: làm theo QUY TẮC THIẾT KẾ của Doc nhóm (Huy cập nhật tối 10/12), gồm: thêm giỏ khi chưa có ảnh; mỗi dòng giỏ có trạng thái và nút theo Bảng 6; chỉ đặt các dòng được chọn, dòng còn lại giữ trong giỏ; giữ giỏ trình duyệt sau khi đăng nhập; bỏ duyệt thiết kế, bỏ gửi bản sửa, chỉ VNPay; sau thanh toán thành công thiết kế chuyển "Đã đặt hàng"; QR SP7 cấp khi tạo đơn. Đối chiếu thêm tab "Xung đột giữa các đặc tả" (A1–A17, B1–B13) với create-tables.sql trên main.
- Nguồn: Doc nhóm (QUY TẮC THIẾT KẾ mục 1, 3.2, 5.2, 8, 9, 10.2, 12, 13.1, 17; tab GĐ3 phần của Quyên; tab xung đột đặc tả); `ai-development-skills/PROJECT-CONTEXT.md`; `backend/database/create-tables.sql` (CK_cart_items_3, CK_cart_items_4, chỉ mục UX_cart_single_identity); IPN VNPay và `markOrderPaidOnce` của Vũ Huy; `consumeVoucherUsage` của Cường.
- AI hỗ trợ:
  - Migration `backend/database/migrations/009-cart-lines-without-design.sql` và script kiểm tra `009-cart-lines-without-design-verify.sql` (nới 2 CHECK của cart_items, không xóa dữ liệu, số thứ tự chờ Huy chốt).
  - Giỏ: `validators/cart/items.validator.js`, `services/cart/items.service.js`, `services/cart/line-check.service.js`, `services/cart/read.service.js`, `models/cart/cart.model.js`, `models/cart/cart-item.model.js`, route `POST /api/cart/merge`.
  - Đơn: `validators/orders/checkout.validator.js`, `pricing.validator.js`, `services/orders/pricing.service.js`, `checkout.service.js`, `state.service.js` (hàm sau thanh toán), `qr-link.service.js` (điểm nối QR của Huy), `models/orders/order.model.js`.
  - Một dòng gọi hàm của Quyên trong `services/payments/vnpay-ipn.service.js` (file của Vũ Huy), ngay sau `markOrderPaidOnce`; giả lập tương ứng trong `tests/helpers/payment-fakes.js` và sửa 1 ca P1 trong `tests/payments-vnpay.test.js`.
  - Trang thanh toán: `js/checkout/selection.js` (mới), `page.js`, `voucher.js`, `result.js`, `checkout.html`, `css/checkout.css` (gửi `cart_item_ids`, câu thông báo khóa thiết kế, nút "Đặt hàng và thanh toán", phân biệt "Đặt hàng thành công" với "Thanh toán thành công", bỏ chữ "duyệt").
  - Kiểm thử: cập nhật `tests/cart.test.js`, `tests/checkout.test.js` theo quy tắc mới; cập nhật `scripts/test-cart-local.js`, `scripts/test-order-local.js` (SQL local).
  - Mục 10 trong `docs/api/README.md`, phần giỏ/đơn.
- Phần kiểm tra/chỉnh sửa: không xóa cột/bảng của bước duyệt (Doc GĐ3 A.3 mục 10); đơn sau thanh toán dùng mã có sẵn `approved`, hiển thị "Chờ sản xuất", không đổi CHECK của orders; không tự tạo QR thay Huy; không sửa tài liệu GĐ1 (theo dặn của Huy 08/12), ví dụ tính tiền mới ghi ở README.
- Kết quả: npm test 262 đạt, 1 bỏ qua có sẵn, 0 lỗi; npm run check đạt. SQL local (Docker, MemoriaLab_Local) sau migration 009: test-cart-local.js 23/23, test-order-local.js 21/21 đạt, dữ liệu thử đã hoàn tác.
- Giới hạn: backend không đếm số ảnh trong canvas; SP1–SP7 "thiếu ảnh" và "chưa hoàn thiện" cùng hiện "Hoàn thiện" cho tới khi Studio/upload tạo đủ file. Giao diện giỏ (ô chọn từng dòng, nút theo trạng thái, gọi chuyển giỏ sau đăng nhập), trang danh sách/chi tiết đơn và màn đơn Admin làm ở lần sau. Chưa thử trên Azure/Render và VNPay Sandbox thật.
