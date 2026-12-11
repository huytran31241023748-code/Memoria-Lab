# Bàn giao trang kỷ niệm theo dòng đơn đã thanh toán

Hai trang QR dùng các API dưới đây. Backend cần migration [`010-memories-title.sql`](../../backend/database/migrations/010-memories-title.sql) và dùng phiên cookie hiện có. Chạy migration trên database thử trước khi cấu hình môi trường chung.

## Điểm vào từ đơn hàng

- Checkout cấp mã **một lần trên mỗi dòng SP7 mới**. `issueOrderItemQr(transaction, { userId, designId, versionId })` trả `memory_id` trước khi `INSERT order_items`, vì SQL yêu cầu cột này có giá trị ngay khi ghi SP7. Cấp mã và ghi đơn dùng cùng transaction. Đơn nhiều dòng SP7 có mã riêng từng dòng.
- Điểm gắn nút ở lượt tích hợp là trang kết quả thanh toán và chi tiết đơn. Chỉ mở `memory-edit.html?order_item_id=<ID dòng>` cho dòng SP7 đã `paid`. Màn thiết kế đã mua có thể mở `memory.html?order_item_id=<ID dòng>` sau khi đã lưu nội dung. `order_id` và `order_code` dùng để tra đơn, còn đường dẫn kỷ niệm dùng `order_item_id`.
- Trang xem công khai dùng `memory.html?code=<public_code>`. Vanh lấy đúng mã của dòng đơn và dùng `buildShareUrl(publicCode)` hoặc SVG trả qua API để ghép QR vào thành phẩm. Chủ trang sửa nội dung, tắt và bật lại vẫn dùng mã cũ. Link hết hạn 180 ngày sau lần bật đầu. Đơn hủy hoặc không còn `paid` chặn mở trang lẫn URL ảnh.

## API mô-đun kỷ niệm

| API | Đầu vào và kết quả |
| --- | --- |
| `GET /api/memories/editor/:orderItemId` | Phiên chủ đơn và ID dòng đã paid. Trả mã đơn, nội dung, ảnh, trạng thái, URL công khai và ảnh QR. |
| `GET /api/memories/editor/:orderItemId/qr` | Trả SVG của QR sau khi xác nhận đúng chủ và đơn đã paid. URL QR lấy từ `APP_BASE_URL` của frontend. |
| `POST /api/memories/editor/:orderItemId/photos` | Thông tin ảnh `purpose: share_copy`, `mime_type`, `size_bytes`. Dùng URL PUT được cấp, rồi gọi `POST /editor/:orderItemId/photos/:fileId/complete` dưới cùng tiền tố. |
| `GET /api/memories/editor/:orderItemId/photos/:fileId` | Trả ảnh đã gắn vào trang cho chủ đơn. |
| `POST /api/memories` | `order_item_id, title, message, photos[]`; dùng lại bản ghi đã cấp khi tạo đơn. |
| `PATCH /api/memories/:memoryId` | Nội dung như POST, hoặc riêng `{ "share_status": "active" }` để bật. |
| `POST /api/memories/:memoryId/disable` | Chủ trang tắt chia sẻ. |
| `GET /api/memories/shared/:shareCode` | Trả tiêu đề, lời nhắn và đường dẫn ảnh chia sẻ nếu link đang hoạt động. API ảnh kiểm tra lại trạng thái mỗi lần đọc. |
| `GET /api/memories/shared/:shareCode/photos/:fileId` | Kiểm tra lại link, trạng thái đơn và ảnh có thuộc album. Đọc ảnh từ R2 riêng tư qua backend, trả `Cache-Control: private, no-store`. |

Album dùng metadata `files` loại `share_copy`. Ảnh JPEG/PNG/WebP tối đa 10 MB. URL PUT chỉ ghi được vào vùng tạm của trang. Backend kiểm tra file thực trước khi ghi `ready` rồi cho chọn ảnh vào album. Trên môi trường thật, cấu hình `APP_BASE_URL` đúng origin frontend và cho phép origin đó trong CORS của bucket R2.

Chạy `node --test backend/tests/memories.test.js backend/tests/checkout.test.js backend/tests/uploads.test.js` trên bản local. Khi ghép với môi trường thật, thử hai tài khoản, một đơn nhiều dòng SP7, đơn chưa paid, link chưa chia sẻ, tắt chia sẻ và quét QR trên file xuất đúng dòng. Tích hợp nút ở trang đơn, ghép QR vào file in và dọn định kỳ ảnh chia sẻ đã hết hạn thuộc lượt tiếp theo.
