# Bàn giao trang kỷ niệm theo dòng đơn đã thanh toán

Các đường dẫn dưới đây là hợp đồng dự kiến mà hai trang frontend và bản demo đang sử dụng. Backend trên `main` vẫn cần triển khai và ghép với checkout.

## Điểm vào từ đơn hàng

- Điểm nối dự kiến của Quyên là gọi phần cấp mã kỷ niệm **một lần trên mỗi dòng SP7 mới** trong cùng transaction tạo đơn, rồi ghi `memory_id` vào dòng đó. Khi checkout thử lại, dùng cơ chế chống tạo đơn lặp của checkout và lấy lại mã trên dòng đã tạo.
- Dựa vào trạng thái thanh toán backend xác nhận, trang kết quả thanh toán và chi tiết đơn mở `memory-edit.html?order_item_id=<ID dòng>`. Màn thiết kế đã mua có thể mở `memory.html?order_item_id=<ID dòng>` sau khi đã lưu nội dung. `order_id` hoặc `order_code` dùng để tra đơn, còn đường dẫn kỷ niệm cần `order_item_id`.
- Trang xem công khai dùng `memory.html?code=<public_code>`. Vanh dùng `share_url` để đưa đúng QR vào thành phẩm. Nội dung thay đổi giữ nguyên mã. Vô hiệu hóa chia sẻ, hết hạn, đơn hủy hoặc không còn trạng thái `paid` sẽ chặn API xem và ảnh chia sẻ.

## API mô-đun kỷ niệm

| API | Đầu vào và kết quả |
| --- | --- |
| `GET /api/memories/editor/:orderItemId` | Phiên chủ đơn và ID dòng đã paid. Trả mã đơn, nội dung, ảnh, trạng thái, URL công khai và ảnh QR. |
| `POST /api/memories/editor/:orderItemId/photos` | Thông tin ảnh `purpose: share_copy`, `mime_type`, `size_bytes`. Dùng URL PUT được cấp, rồi gọi `POST /editor/:orderItemId/photos/:fileId/complete` dưới cùng tiền tố. |
| `POST /api/memories` | `order_item_id, title, message, photos[]`; dùng lại bản ghi đã cấp khi tạo đơn. |
| `PATCH /api/memories/:memoryId` | Nội dung như POST, hoặc riêng `{ "share_status": "active" }` để bật. |
| `POST /api/memories/:memoryId/disable` | Chủ trang tắt chia sẻ. |
| `GET /api/memories/shared/:shareCode` | Trả tiêu đề, lời nhắn và đường dẫn ảnh chia sẻ nếu link đang hoạt động. API ảnh kiểm tra lại trạng thái mỗi lần đọc. |

Cần đối chiếu bổ sung `memories.title` với schema chung, cấu hình `APP_BASE_URL` đúng origin frontend và nối phiên cookie, SQL, R2. Backend kiểm tra chủ đơn, SP7 và mốc paid từ SQL Server. Album dùng file `share_copy` được chọn riêng. API công khai chỉ trả nội dung và ảnh đã chia sẻ.

Bản local của giao diện sử dụng fixture riêng. Trước khi ghép vào nhóm, kiểm tra với hai tài khoản và một đơn nhiều dòng SP7. Thử đơn chưa paid, tài khoản khác, link chưa chia sẻ, tắt chia sẻ, ảnh nguồn, và quét trên file xuất đúng dòng. Không áp dụng migration lên Azure chung chỉ để chạy bản xem local.
