# Bàn giao file thành phẩm và QR SP7 (Yến)

Tài liệu riêng của Yến cho nhóm API file in/QR SP7 đã có code trên `main` (PR #49). Bảng tổng tại [README](README.md) không được sửa để ghi phần này; khi cần, chủ module chỉ thêm một dòng liên kết trỏ về file này.

## Phạm vi

- Sinh và phát PNG thành phẩm cho dòng đơn SP7 có QR cố định, lưu riêng theo từng dòng đơn.
- Cấp quyền đọc file in cho khách (đúng chủ đơn) và Admin (theo đơn).
- File thành phẩm SP1–SP6/SP8 (không có QR) đi qua `GET /api/designs/:designId/assets/:versionId/print` của phần Studio, không đi qua nhóm API này.

Trạng thái migration: `015`–`020` đã được Huy xác nhận trên Azure `MemoriaLab_Dev` ngày 13/12/2026, xem mục "Trạng thái Azure — xác nhận ngày 13/12/2026 (Huy)" trong [migrations/README.md](../../backend/database/migrations/README.md).

## Dữ liệu nguồn

- `order_items.print_file_id`, `print_file_status`, `print_file_claimed_at`, `print_file_attempts`, `print_file_claim_token` (migration `015`, `019`).
- `files.purpose = 'print'`, trạng thái file (migration `006`, `022`).
- Vùng QR: `design_versions.canvas_config_json.qr_zone`, phải có `enabled = true` và `locked = true`, cạnh tối thiểu `296px`.
- Mã QR: `memories.public_code`, do Huy cấp đúng một lần khi đặt hàng thành công. Không đổi khi sửa nội dung trang kỷ niệm; không cấp lại khi tải lại trang hoặc thanh toán lại (quy tắc thiết kế mục 13.1).

## Endpoint

### 1. `GET /api/orders/:orderId/items/:orderItemId/print`

**Quyền:** Customer đã đăng nhập, đúng chủ đơn (`requireCustomer`).

**Điều kiện:** dòng đơn thuộc `orderId`, `product_id = 7`, `payment_status = 'paid'`, `order_status <> 'cancelled'`. Không đủ điều kiện trả `404 ORDER_PRINT_NOT_FOUND`, không phân biệt "không tồn tại" với "chưa đủ điều kiện" để không lộ dữ liệu đơn của người khác.

**Hành vi:**
- Nếu file in đã `ready`, trả ảnh ngay.
- Nếu chưa có, API tự tạo trong lần gọi: đọc file nguồn → ghép QR → lưu R2 → ghi `files`.
- Chống tạo trùng bằng lease/claim (`print_file_claim_token`, hết hạn sau 5 phút). Giới hạn 5 lần thử; vượt giới hạn chuyển `print_file_status = 'failed'`.
- Worker nền `createOrderPrintDispatcher` chạy mỗi 30 giây trong `server.js`, xử lý các dòng SP7 `pending` hoặc có lease hết hạn. Phần lớn khách sẽ nhận ảnh ngay mà không phải chờ.

**Response thành công:** ảnh `image/png`, `Content-Disposition: attachment; filename=memoria-order-print.png`, `Cache-Control: private, no-store`.

**Lỗi:**

| HTTP | Mã | Ý nghĩa cho giao diện |
| --- | --- | --- |
| 401 | `AUTH_REQUIRED` | Hết phiên, yêu cầu đăng nhập lại |
| 400 | `ORDER_ITEM_INVALID` | Mã dòng đơn sai định dạng |
| 404 | `ORDER_PRINT_NOT_FOUND` | Không có file cho dòng này |
| 409 | `ORDER_PRINT_PROCESSING` | Đang tạo (kể cả do lượt khác giữ lease). Hiển thị "Đang chuẩn bị ảnh thành phẩm", cho thử lại, không báo lỗi |
| 422 | `ORDER_PRINT_RETRY_EXHAUSTED`, `ORDER_PRINT_SOURCE_UNAVAILABLE`, `ORDER_PRINT_METADATA_INVALID` | Lỗi không tự phục hồi, cần Admin xử lý |
| 503 | `FILE_UNAVAILABLE`, `ORDER_PRINT_UNAVAILABLE` | R2 hoặc hệ thống tạm thời không sẵn sàng, có thể thử lại |

**Đang được dùng:** `js/payment-result/result.js` (`listFinalAssets`) dựng URL `/api/orders/${orderId}/items/${orderItemId}/print` cho dòng SP7. `js/order-history/actions.js` gọi `HEAD` trước để kiểm tra và xử lý các mã `401/403/404/409` như bảng trên.

### 2. `GET /api/admin/orders/:orderId/print-files`

**Quyền:** Admin (`requireAuth`, `requireRole("admin")`).

**Response:** danh sách mọi dòng và thành phần của đơn đã thanh toán, chưa hủy. Mỗi phần tử gồm:

- `order_item_id`
- `component_no` (`null` nếu không phải SP8; SP8 trả `1` và `2`)
- `file_id`
- `status` (`pending`, `processing`, `ready`, `failed`, `unavailable`)
- `mime_type`
- `size_bytes`

SP7 đọc theo `order_items.print_file_id`. SP1–SP6 đọc theo `design_versions.print_file_id` của phiên bản đã mua. SP8 đọc theo từng thành phần.

**Lỗi:** `400 ORDER_ID_INVALID`. Đơn không tồn tại hoặc chưa thanh toán trả danh sách rỗng, không phải lỗi.

### 3. `GET /api/admin/orders/:orderId/print-files/:fileId`

**Quyền:** Admin.

**Điều kiện:** file `purpose = 'print'`, `status IN ('ready', 'unavailable')`, thuộc đúng `orderId`. Phải khớp với một dòng/thành phần đã liệt kê ở `print-files`, để không tải nhầm file của đơn khác qua `fileId` đoán được.

**Response:** giống route khách.

**Lỗi:** `400 ORDER_ID_INVALID`, `FILE_ID_INVALID`; `404 ORDER_PRINT_NOT_FOUND`; `422 ORDER_PRINT_METADATA_INVALID`; `503 FILE_UNAVAILABLE`.

### 4. `GET /api/admin/orders/:orderId/print`

**Quyền:** Admin.

**Hành vi:** trả file in sẵn sàng đầu tiên của đơn, không phân biệt dòng hay thành phần. Dùng cho màn hình chỉ cần xem nhanh một ảnh đại diện của đơn. Với đơn nhiều dòng hoặc có SP8, dùng `print-files` và `print-files/:fileId` để lấy đủ từng phần.

**Lỗi:** giống `print-files/:fileId`.

## Trạng thái file dùng chung

Cả bốn route dùng cùng năm trạng thái cho `files.purpose = 'print'`:

- `pending`: chưa tạo.
- `processing`: đang tạo hoặc đang giữ lease.
- `ready`: tải được.
- `failed`: hết lượt thử hoặc lỗi không phục hồi, cần Admin xử lý.
- `unavailable`: từng `ready` nhưng R2 tạm thời không đọc được object. Hệ thống tự phục hồi về `ready` ở lần đọc kế tiếp nếu đọc được. Giao diện chỉ cần hiển thị "thử lại sau".

Quyên (chi tiết đơn của khách) và Cường (Admin quản lý file thành phẩm) dùng đúng năm trạng thái này, không đặt nhãn riêng cho cùng dữ liệu.

## Kiểm thử đã có

- `backend/tests/orders-print-file.test.js`: 6/6 pass.
- `npm test` toàn backend: 661 pass, 0 fail, 3 skip, 2 todo. Các todo và skip thuộc Cart và kiểm thử SQL, không thuộc phạm vi file này.

## Chưa kiểm chứng

- Tải thật qua R2 trên môi trường triển khai.
- Thời gian tạo PNG với ảnh lớn.
- Giao diện Admin quản lý file thành phẩm của Cường, chưa hoàn thiện tại thời điểm viết.
