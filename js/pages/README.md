# Điều khiển các trang mới
Tệp tương lai: `auth.js`/`account.js` (Quang), `photobooth.js` (Kim Anh), `studio.js` (Vanh),
`checkout.js`/`orders.js` (Quyên), `memory.js` (Huy), `payment-result.js` (Vũ Huy), `admin.js` (Cường).
Chỉ tạo/bật trang khi có chức năng và trạng thái lỗi rõ ràng. Các tệp ở đây gọi API qua `../core/api-client.js`.
Giữ các script sản phẩm/giỏ hiện có hoạt động cho tới khi chủ module chuyển luồng và kiểm tra tương thích.
