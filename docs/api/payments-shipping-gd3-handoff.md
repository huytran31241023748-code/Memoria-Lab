# Bàn giao GĐ3: VNPay Sandbox, Kết quả thanh toán, Admin Thanh toán/Vận chuyển, Hướng dẫn (Vũ Huy)

- **Ngày lập:** 11/12/2026.
- **Nền:** `main` tại `5796999`. Ngày 11/12 đã đối chiếu lại bằng `git ls-remote`; main vẫn ở commit này.
- **Trạng thái:** chưa commit. Đã chạy SQL Server **local** ở tầng CSDL (mục 9). Chưa chạy Azure. Chưa chạy backend Node trên SQL thật. Chưa thử VNPay Sandbox thật.
- **Mức kiểm chứng:** kiểm thử API/giao diện trong tài liệu này là **mock/unit**, chạy bằng Node test và jsdom với model và API giả. Riêng SQL đã chạy thật trên SQL Server local. Ảnh giao diện chụp trên server tĩnh local với API giả, nên cũng là **mock**. Mục 9 ghi rõ phần nào là kiểm tra thật.

## 1. Quyết định leader đã áp dụng (11/12)

| Quyết định | Áp dụng |
| --- | --- |
| Phương án B | Không tạo `payment-result.html`. Khối kết quả nằm ở `js/payment-result/` và gắn vào `order-result.html` của Quyên (xem mục 4). |
| Return URL dùng domain Vercel hiện hành | `https://memorialab.vercel.app/order-result.html` (cách xác minh ở mục 3). |
| Giữ IPN | `https://memoria-lab.onrender.com/api/payments/vnpay/ipn` không đổi; route `GET /api/payments/vnpay/ipn` giữ nguyên. |
| Hai máy chủ thanh toán thử | Chỉ `sandbox.vnpayment.vn` và `sandbox.vnpaytest.vn`, HTTPS, so khớp chính xác tên máy chủ, chặn cổng thật. |
| Migration trùng số thì đặt số mới | Dùng **011**: sau 010 và chưa nhánh nào dùng (đã rà 43 nhánh remote). |
| Biểu phí | Z1 TP.HCM 20.000đ; Z2 miền Nam còn lại 30.000đ; Z3 miền Trung, Tây Nguyên, miền Bắc 40.000đ; Lâm Đồng thuộc Z3. Miễn phí từ 300.000đ tiền hàng sau voucher. Phí tính một lần mỗi đơn. Biểu phí là nghiệp vụ đã chốt, còn `approval_status` trong DB vẫn để `draft` cho đến khi người có quyền duyệt bằng tài khoản thật. |
| Đơn VNPay phải `paid` trước `ready_to_ship` | Đã thêm vào backend vận chuyển (mục 2.5). |
| Mục Word 3.9.2 | Đổi tên thành "Thanh toán lại và đối soát", có trong bản nháp Word. |
| Quy định 10, 10.1, 10.2 (Thanh toán và kết quả) | Khối kết quả có đủ 5 trạng thái, nút theo bảng quy định, thanh toán lại và hành động sau mua (mục 2.2). |

## 2. Chức năng và API

### 2.1 VNPay (`backend/src/services/payments/`)

- **Cấu hình (`vnpay-config.service.js`).** Phân tích URL bằng `URL`, rồi so tên máy chủ với `Set` gồm đúng 2 máy chủ. Từ chối các trường hợp sau:
  - `http:`;
  - hậu tố giả như `sandbox.vnpaytest.vn.example.com`;
  - tên miền con khác;
  - URL có `user@`;
  - cổng mạng khác 443;
  - cổng thật `pay.vnpay.vn`.

  Khi từ chối, API trả `503 VNPAY_NOT_CONFIGURED` và không lộ khóa bí mật.
- **Tạo yêu cầu (`POST /api/payments/vnpay/create`).** Hàm này giữ nguyên, không sửa. Hàm kiểm tra:
  - chủ đơn;
  - phương thức VNPAY;
  - đơn chưa hủy;
  - đơn `unpaid` (nếu đã paid thì trả `409 ORDER_ALREADY_PAID`; nếu đang chờ đối soát thì trả `409 PAYMENT_UNDER_REVIEW`);
  - còn trong hạn 24 giờ.

  Số tiền lấy từ DB. Lần thử `pending` còn hạn được dùng lại cùng URL. Lần thử hết hạn chuyển sang `expired` rồi tạo lần thử mới với `txn_ref = ML{order_id}T{attempt_no}R{8 ký tự ngẫu nhiên}` (phần ngẫu nhiên thêm ngày 13/12/2026 để hai môi trường dùng chung TMN Code không sinh trùng mã; mã cũ không có phần `R…` vẫn tra cứu được), lưu vào DB trước khi chuyển sang VNPay.
- **Return (`GET /api/payments/vnpay/return`).** Return chỉ đọc. Các bước kiểm tra:
  - chữ ký;
  - `vnp_TmnCode`;
  - tìm lần thử theo `txn_ref`;
  - số tiền `vnp_Amount = amount × 100`;
  - tiền tệ: nếu có `vnp_CurrCode` thì phải là `VND`.

  Lệch số tiền hoặc tiền tệ thì trả `display_status = under_review`.

  **Review cuối 11/12 — kết hợp trạng thái đơn (`resolveView`):** số tiền lần thử phải bằng `orders.grand_total` (lệch → `under_review`); đơn `refund_requested`/`refunded` → cùng tên ở `display_status`, không `paid_verified`; đơn `needs_review` → `under_review`; đơn `paid` mà lần thử này `failed`/`cancelled`/`expired` → `paid_verified` + `paid_by_other_attempt: true`, `verified_at = null`; đơn `paid` mà lần thử `needs_review` → `under_review`; đơn `unpaid` mà lần thử `succeeded` → `under_review`. Không thêm enum SQL, không đổi `order_status`. Trường `gateway_outcome` chỉ dùng để giải thích cho khách khi IPN chưa tới. Gọi lại nhiều lần không ghi dữ liệu (có test).
- **IPN.** Giữ cơ chế hiện có: transaction khóa đơn rồi khóa lần thử, `recordPaymentOnce` và `markOrderPaidOnce`. IPN lặp trả `02`; `moveOrderAfterPaymentSuccess` của Quyên chỉ chạy khi cập nhật có điều kiện thành công. Bổ sung: `vnp_CurrCode` khác VND thì đưa vào đối soát và trả `04`; *(review cuối)* `attempt.amount ≠ orders.grand_total` cũng đưa vào đối soát và trả `04`, không sửa `grand_total`, không ghi `paid`. Tạo yêu cầu chỉ dùng lại lần thử pending còn hạn khi số tiền của nó vẫn bằng `grand_total`.
- **Trường callback bắt buộc.** Chỉ bắt buộc các trường VNPay luôn gửi: `vnp_TxnRef`, `vnp_Amount`, `vnp_ResponseCode`, `vnp_TransactionStatus`, `vnp_SecureHash`, `vnp_TmnCode`. Các trường `vnp_BankCode`, `vnp_TransactionNo`, `vnp_BankTranNo`, `vnp_CardType`, `vnp_CurrCode` là tùy chọn.

Dữ liệu `GET /api/payments/vnpay/return` trả về:

```json
{ "order_id": 1203, "order_code": "ML20261208-0010", "txn_ref": "ML1203T1R7KQ2M9XA", "amount": 249000, "environment": "sandbox",
  "attempt_status": "pending", "payment_status": "unpaid", "display_status": "awaiting_verification",
  "order_total": 249000, "message": "...", "verified_at": null, "amount_matched": true, "paid_by_other_attempt": false,
  "gateway_reported_success": true, "gateway_outcome": "success" }
```

Lỗi có thể trả về: `400 VNPAY_RETURN_INVALID`, `400 VNPAY_SIGNATURE_INVALID` (sai chữ ký hoặc sai mã website), `404 PAYMENT_ATTEMPT_NOT_FOUND`, `503 VNPAY_NOT_CONFIGURED`.

### 2.2 Khối kết quả thanh toán: quy định 10, 10.1, 10.2 (`js/payment-result/result.js`)

| Trạng thái backend | Nội dung | Nút |
| --- | --- | --- |
| `awaiting_verification` | Đang xác minh: hệ thống đang kiểm tra kết quả. Tự kiểm tra lại tối đa 6 lần, cách nhau 5 giây. | Xem đơn hàng; Kiểm tra lại trạng thái |
| `paid_verified` | Mã đơn, số tiền và trạng thái "Đã thanh toán (hệ thống đã xác minh)", đều lấy từ backend. Mã đơn và số tiền **chỉ hiện khi `GET /api/orders/:id` trả đơn** (xác nhận quyền); 401/403 thì chỉ hiện tiêu đề chung và dòng hướng dẫn | Xem đơn hàng; Tải thành phẩm (khi sẵn sàng); Tạo trang kỷ niệm (dòng SP7 đủ điều kiện) |
| `failed`, `expired` | Chưa ghi nhận thanh toán thành công | Tiếp tục thanh toán (nếu đơn còn được thanh toán); Xem đơn hàng |
| `cancelled` | Giao dịch chưa hoàn tất; hủy giao dịch không có nghĩa là hủy đơn | Tiếp tục thanh toán; Xem đơn hàng |
| `paid_verified` + `paid_by_other_attempt` | Đơn đã được thanh toán bằng giao dịch khác; giao dịch này không được ghi nhận | Xem đơn hàng; Liên hệ hỗ trợ (không có Tiếp tục thanh toán) |
| `refund_requested`, `refunded` | Đơn đang xử lý hoàn tiền / đã hoàn tiền; không hiện "thành công", không mở tải thành phẩm | Xem đơn hàng; Liên hệ hỗ trợ |
| `under_review`; lỗi chữ ký, không tìm thấy giao dịch, lỗi mạng | Chưa có kết luận đáng tin cậy | Kiểm tra lại trạng thái; Xem đơn hàng; Liên hệ hỗ trợ |

- **Không đọc kết quả từ URL.** Khối chỉ gửi các tham số `vnp_*` lên backend và không suy ra kết quả từ `vnp_ResponseCode` hay bất kỳ tham số nào trên URL. `order_id` lấy từ kết quả backend đã xác minh, không lấy từ `?order=`.
- **Đọc đơn.** Khối gọi `GET /api/orders/:id` của Quyên; API này kiểm tra chủ đơn. Nếu API từ chối (đơn của tài khoản khác hoặc chưa đăng nhập), khối không mở hành động nào cần dữ liệu đơn và chỉ hiện một dòng hướng dẫn (401: đăng nhập bằng tài khoản đã đặt đơn; 403/khác: không tải được chi tiết đơn) — không hiện dữ liệu đơn, kể cả mã đơn và số tiền khi `paid_verified` (sửa sau review ZIP). Return và IPN giữ nguyên hợp đồng; Return vẫn không yêu cầu đăng nhập.
- **Kiểm tra lại bị lỗi.** Nếu một lần xác minh Return lỗi sau lần thành công trước đó, khối bỏ toàn bộ dữ liệu cũ (kết quả, chi tiết đơn, nút thanh toán lại, link tải, trang kỷ niệm, link Xem đơn) và chỉ hiện "chưa có kết luận" kèm nút Kiểm tra lại. Nút thanh toán lại chỉ hiện khi đơn đọc được là `unpaid`.
- **Tiếp tục thanh toán.** Nút chỉ hiện khi đơn là `VNPAY`, `unpaid`, `awaiting_payment` và còn hạn. Khi bấm, khối gọi `requestVnpayUrl(orderId)` trong `js/checkout/payment.js` (chỉ import, không sửa tệp của Quyên). Nút bị khóa trong lúc xử lý nên không gửi yêu cầu trùng. Nếu backend trả `ORDER_ALREADY_PAID`, khối ẩn nút và báo lỗi.
- **Tải lại trang, mở lại Return, bấm kiểm tra lại.** Các thao tác này chỉ gọi GET (Return và chi tiết đơn). Chúng không tạo lần thử, đơn, email hay QR mới (có test).
- **Tải thành phẩm.** Dùng API sẵn có của Vanh/Yến: `GET /api/designs/:designId/assets/:versionId/print`. API này chỉ cho chủ thiết kế, chỉ cho phiên bản đã thanh toán và chỉ khi file ở trạng thái `ready`.
  - Khối kiểm tra trước bằng `HEAD` cùng phiên đăng nhập.
  - Phản hồi `200` thì hiện link tải. Phản hồi `403`, `404`, `409` hoặc lỗi mạng thì hiện "Đang chuẩn bị ảnh thành phẩm", không đưa link lỗi.
  - SP8 luôn liệt kê 2 thành phần; thành phần thiếu trong `components[]` hoặc thiếu `design_id`/`version_id` hiện "Đang chuẩn bị ảnh thành phẩm" (không gọi API). Sản phẩm khác thiếu `design_id`/`version_id` cũng vậy.
  - *Review cuối*: `backend/tests/payment-result-download-http.test.js` chạy `createApp` thật, xác nhận route thật trả HEAD và GET cùng mã (200/403/404/409, chưa đăng nhập 401) với URL do `listFinalAssets` sinh; chỉ giả lập tra phiên và service thiết kế (không SQL, không kho file).
  - SP7 hiện nhận `409 DESIGN_QR_PRINT_NOT_READY` cho đến khi Vanh/Yến xác nhận bản in có QR, nên sẽ hiện "Đang chuẩn bị".
- **Tạo trang kỷ niệm.** Chỉ áp dụng cho dòng `product_id = 7` có `memory_id`, và đơn đã `paid`. Nút trỏ tới `memory-edit.html?order_item_id=<ID dòng>` theo `docs/api/memory-order-handoff.md` của Huy leader. Khối không tự sinh QR hay tạo trang mới; QR được cấp một lần khi tạo đơn. SP1 và các sản phẩm khác không có nút này.

### 2.3 Admin Thanh toán: chỉ đọc

- **`GET /api/payments/admin`**
  - Tham số: `payment_status`, `attempt_status` (theo lần thử mới nhất), `search` (mã đơn, `txn_ref` hoặc số điện thoại, so khớp đúng), `page` (20 dòng mỗi trang).
  - Trả về: `{ items, page, page_size, total, total_pages }`.
- **`GET /api/payments/admin/:orderId`**
  - Trả về: `{ order, attempts[], events[] }`. Không trả `raw_params`.
- Không có route nào ghi trạng thái thanh toán (có test).
- **Đối soát/hoàn tiền thủ công: BLOCKER, không triển khai.** Cột `reconciliation_*` và bảng `refunds` có trong baseline, nhưng `docs/business-workflow.md` dòng 193 yêu cầu chờ Q11 và cấm tự ghi hoàn tiền thủ công khi chưa có căn cứ. Màn Admin chỉ hiển thị `reconciliation_status`/`reconciliation_note`; cần leader chốt quy trình (ai được ghi, trạng thái kết quả, ảnh hưởng `payment_status`) trước khi thêm thao tác ghi.

### 2.4 Admin Vận chuyển

- **`GET /api/shipping/admin`**
  - Tham số: `status`, `search` (mã đơn, mã vận đơn hoặc số điện thoại), `page`.
  - Mỗi dòng có `payment_method`, `payment_status`, `order_status`, `allowed_next_statuses`.
- **`PATCH /api/shipping/admin/:orderId`**
  - Yêu cầu Admin và kiểm tra Origin.
  - Body: `{ to_status?, tracking_code?, carrier?, reason?, failure_reason?, next_action?, attempted_at? }`.
  - Xử lý qua `tracking.updateShipment`: kiểm tra thứ tự trạng thái, ghi lịch sử, chống ghi đè.
  - Nếu body có `order_id` thì phải trùng với đường dẫn.
- **Màn hình.**
  - Nút Lưu bị khóa khi đang lưu; danh sách tải lại sau khi lưu.
  - Giao thất bại bắt buộc nhập lý do và hướng xử lý.
  - Đơn đã hủy không sửa được.
  - Lựa chọn "Sẵn sàng giao" của đơn chưa thanh toán có ghi chú "(cần đơn đã thanh toán)".
  - Khi bị từ chối, màn hình hiện lý do cụ thể.
  - *Review cuối*: sửa CSS để thuộc tính `hidden` thắng `display` (pager, bảng, fieldset giao thất bại).
  - *Review cuối*: nút **Lịch sử** mỗi dòng gọi API sẵn có `GET /api/shipping/:orderId` (Admin) để xem lịch sử trạng thái (kèm lý do) và các lần giao không thành công (lý do, hướng xử lý). Không thêm bảng/API; không hiện mã nhân viên.

### 2.5 Đơn VNPay phải `paid` trước `ready_to_ship` (leader 11/12)

Điều kiện nằm trong `backend/src/services/shipping/tracking.service.js` → `updateShipment` → `assertReadyToShip`:

- Trong cùng transaction, đơn được đọc và **khóa** (`UPDLOCK`) trước, sau đó mới khóa lô vận chuyển. Đây cùng thứ tự khóa với IPN.
- Trạng thái thanh toán đọc từ DB, không nhận từ frontend.
- `payment_status = needs_review` → `409 PAYMENT_UNDER_REVIEW`.
- `payment_status` khác `paid` → `409 ORDER_NOT_PAID`.
- `order_status` không thuộc `in_production`, `handed_over` → `409 ORDER_NOT_IN_PRODUCTION`. Căn cứ: đặc tả GĐ1 ghi `ready_to_ship` là "Đã đóng gói, sau khi sản xuất xong".
- Các kiểm tra sẵn có vẫn chạy trước: quyền Admin, thứ tự trạng thái, đơn đã hủy.
- Không cập nhật `order_status` hoặc `payment_status`. Khi bị từ chối, lịch sử không thay đổi.
- Đơn COD cũ (dữ liệu trước khi bỏ COD) giữ quy tắc cũ. Không tạo luồng COD mới.

### 2.6 Báo phí, snapshot, tính lại

Phần này đã có trên main; tôi chỉ đọc mã để kiểm tra, không sửa:

- Khi đổi tỉnh, checkout gọi `POST /api/shipping/quote`.
- Khi đổi voucher hoặc dòng được chọn, checkout gọi `POST /api/orders/quote` (Quyên).
- Khi tạo đơn, server tính lại phí qua `quoteShippingForOrder` và so với `expected_total`; lệch thì trả `PRICE_CHANGED`.
- Đơn lưu `shipping_zone`, `rate_version`, `shipping_fee`.

## 3. Return URL cho Huy leader

```
VNPAY_PAYMENT_URL=https://sandbox.vnpaytest.vn/paymentv2/vpcpay.html   # đã có trong backend/.env.example
VNPAY_RETURN_URL=https://memorialab.vercel.app/order-result.html
VNPAY_IPN_URL=https://memoria-lab.onrender.com/api/payments/vnpay/ipn   # giữ nguyên như đã đăng ký
```

**Nguồn xác minh (11/12/2026):**

1. `backend/README.md` (mục R2 CORS) ghi `https://memorialab.vercel.app` là origin Vercel của nhóm.
2. Mở trực tiếp `https://memorialab.vercel.app/order-result.html`: trang tồn tại, đúng giao diện "Kết quả đặt hàng" của nhóm, và báo "Không tìm thấy đơn hàng." khi không có tham số, đúng logic hiện tại.
3. Trên cùng origin:
   - `/api/health` qua proxy `vercel.json` tới Render trả `{"server":"running"}`;
   - `/api/payments/vnpay/return?vnp_TxnRef=x` trả `400 VNPAY_RETURN_INVALID`, tức route Return trên Render phản hồi qua proxy.
4. Domain dạng `memoria-<mã>-limloop-ueh.vercel.app` trong `AI_USAGE_LOG.md` là **preview** của từng commit, nên không dùng.
5. `docs/trien-khai/phien-ban.md` để trống cột URL. Repo GitHub là private nên không đọc được danh sách deployment khi chưa đăng nhập.

**Tương thích:**

- Return URL không kèm `?order=`. VNPay gắn thêm `vnp_*`, và khối kết quả chuyển nguyên các tham số này tới `/api/payments/vnpay/return` qua proxy cùng origin để kiểm tra chữ ký.
- Cookie phiên dùng chung origin `memorialab.vercel.app`, nên `GET /api/orders/:id` dùng được phiên của khách.
- Route `PATCH` của Admin cần `APP_BASE_URL` trên Render trùng `https://memorialab.vercel.app`. Tôi không xem cấu hình Render; Huy leader cần kiểm tra.
- `VNPAY_TMN_CODE` và `VNPAY_HASH_SECRET` chỉ đặt trên Render. Sau khi đổi `VNPAY_RETURN_URL` cần khởi động lại dịch vụ (Huy thực hiện).

## 4. Quyên: điểm nối vào `order-result.html` và `js/checkout/result.js`

Vũ Huy **không sửa** hai tệp này. Các điểm nối cần Quyên áp dụng:

1. Trong `<head>` của `order-result.html`, thêm `<link rel="stylesheet" href="css/payment-result.css">`. Ngay **trước** `<section ... id="order-result">`, thêm:
   ```html
   <section id="payment-result" aria-live="polite"></section>
   ```
2. Ở đầu `mountOrderResult` trong `js/checkout/result.js`:
   ```js
   import { hasVnpayReturn, mountPaymentResult } from "../payment-result/index.js";
   // ...
   const location = document.defaultView.location;
   let orderId = params.get("order");
   const fromVnpay = hasVnpayReturn(location);
   if (fromVnpay) {
     const verified = await mountPaymentResult(document.querySelector("#payment-result"), location, {
       onStatusChange: (view) => { if (view.order_id) renderOrder(String(view.order_id)); },
     });
     orderId = verified?.orderId ? String(verified.orderId) : null; // không xác minh được thì không tải đơn
   }
   ```
   `renderOrder` là phần tải `GET /api/orders/:id` hiện có, tách thành hàm để gọi lại.
3. Khi `fromVnpay` là đúng, **ẩn nút "Tiếp tục thanh toán" trong phần đơn của Quyên**. Khối kết quả đã có nút này kèm khóa khi đang xử lý; ẩn đi để trang không có hai nút giống nhau.
4. Khi `GET /api/orders/:id` trả 401 sau khi đã xác minh, chuyển hướng tới `login.html?next=` với đích `order-result.html?order=<orderId đã xác minh>` thay cho `/cart.html`.

**Quyên cần cung cấp dữ liệu thử:** một đơn VNPay `awaiting_payment`/`unpaid` của tài khoản thử, còn hạn 24 giờ, trên môi trường đã cấu hình Sandbox. Đơn này dùng để chạy các ca thành công, hủy (mã 24), thất bại, mở lại Return và IPN lặp.

## 5. Cường: gắn màn Admin và chỉ số Dashboard

Thêm vào `admin.html`:

```html
<link rel="stylesheet" href="css/admin-payments-shipping.css">
<script type="module" src="./js/admin/payments.js"></script>
<script type="module" src="./js/admin/shipping.js"></script>
```

Hai module tự gắn vào `#admin-payments-content` và `#admin-shipping-content` (giống `vouchers.js`).

**Định nghĩa chỉ số Dashboard:** chỉ tính đơn `payment_method = 'VNPAY'`. Tiền trong các chỉ số là tiền **Sandbox**, không phải doanh thu thật.

| Chỉ số | Định nghĩa |
| --- | --- |
| Doanh thu đã xác nhận | `SUM(grand_total)` của đơn `payment_status = 'paid'`, lọc theo kỳ bằng `payment_status_updated_at` |
| Đơn đã thanh toán | `COUNT` đơn `paid` |
| Đơn chờ thanh toán | `order_status = 'awaiting_payment' AND payment_status = 'unpaid' AND payment_due_at > now` |
| Đơn quá hạn chưa thanh toán | `payment_status = 'unpaid' AND payment_due_at <= now AND order_status <> 'cancelled'` |
| Cần đối soát | `payment_status = 'needs_review'`, có link sang màn Thanh toán đã lọc `needs_review` |
| Tỷ lệ thanh toán thành công | Số đơn `paid` chia cho số đơn đã hết hạn thanh toán hoặc đã `paid` |
| Lần thử theo trạng thái | `COUNT` bảng `payment_attempts`, nhóm theo `status` |
| Vận chuyển theo trạng thái | `COUNT` bảng `shipments`, nhóm theo `status` |
| Tỷ lệ giao thành công | `delivered` chia cho (`delivered` + `delivery_failed`) |
| Phí giao đã thu / đơn miễn phí giao | `SUM(shipping_fee)` và `COUNT(shipping_fee = 0)` trên các đơn `paid` |

## 6. Huy leader

1. Đặt `VNPAY_RETURN_URL=https://memorialab.vercel.app/order-result.html` trên Render và kiểm tra `APP_BASE_URL`.
2. Rà soát và áp dụng `011-payment-shipping-admin.sql` lên Azure. Tệp `011-...-seed-local.sql` chỉ dùng local. Tệp `011-...-verify.sql` chỉ đọc, chạy sau khi áp dụng. Hướng dẫn chi tiết ở mục 011 của `backend/database/migrations/README.md`.
3. Duyệt biểu phí `demo-v1` (đang `draft`) bằng tài khoản thật, theo quy trình.
4. Trang kỷ niệm SP7: khối kết quả trỏ tới `memory-edit.html?order_item_id=` theo hợp đồng của Huy. Cần xác nhận khi chạy thật.

## 7. Quang, Kim Anh, Yến, Vanh

- **Quang**
  - Trạng thái thanh toán tin cậy là `orders.payment_status` (do IPN ghi) và `display_status` của Return. Không dùng tham số trên URL.
  - Ca kiểm thử quyền: API Admin chỉ cho Admin (khách trả 403, chưa đăng nhập trả 401). `PATCH` có kiểm tra Origin. Đơn của tài khoản khác bị `GET /api/orders/:id` từ chối, nên khối kết quả không mở tải file hay trang kỷ niệm. API tải thành phẩm chỉ cho chủ thiết kế.
- **Kim Anh (Word 3.5.7)**
  - Nội dung trang `help.html` có ở bản nháp Word; ảnh minh chứng là `minh-chung-mock/11–13` trong thư mục bàn giao (mock).
  - Accordion dùng `<details>/<summary>`: mở bằng Enter hoặc Space, có viền focus, tắt chuyển động khi người dùng bật giảm chuyển động.
- **Yến**
  - Ảnh 3 kích thước (1366, 768, 390) nằm trong `minh-chung-mock/`.
  - Hiệu ứng: biểu tượng quay khi "Đang xác minh" và tắt khi bật giảm chuyển động.
  - Sai khác: bảng Admin cuộn ngang ở 768/390 để giữ đủ cột.
  - Email: hiện chỉ có email xác nhận đơn tạo lúc đặt hàng (một lần, Quyên ghi vào outbox). Hợp đồng chưa có email "thanh toán thành công". Nếu nhóm cần email này, Yến/Quyên bổ sung ở bước sau IPN; Vũ Huy không tự thêm.
- **Vanh/Yến**
  - Khối kết quả dùng API tải thành phẩm sẵn có, kiểm tra bằng `HEAD`.
  - SP7 hiện trả `409 DESIGN_QR_PRINT_NOT_READY`. Khi có bản in kèm QR, chỉ cần API trả `200`, khối sẽ tự hiện link tải.

## 8. Đã xong độc lập và đang chờ tích hợp

| Phần | Đã xong độc lập | Chờ |
| --- | --- | --- |
| Cấu hình, Return, IPN | Có, test mock đạt | Huy đặt Return URL; thử Sandbox với đơn thử của Quyên |
| Khối kết quả thanh toán | Có, test jsdom đạt, có ảnh mock | Quyên áp dụng các điểm nối ở mục 4 |
| Tải thành phẩm, trang kỷ niệm | Điểm nối dùng API thật đã có | Vanh/Yến sẵn file (SP7 có QR); xác nhận trên môi trường thật |
| Admin Thanh toán/Vận chuyển | Có, test mock đạt, có ảnh mock; chỉ mục 011 đã chạy SQL local | Cường gắn vào `admin.html`; chạy API trên SQL thật (cần TCP/IP) |
| Điều kiện `paid` trước `ready_to_ship` | Có, test mock đạt; verify 11c đã chạy SQL local | Chạy backend trên SQL thật (cần TCP/IP) |
| Hướng dẫn | Có, có ảnh mock | Yến/Huy thêm link ở chân trang |
| SQL 011 | Bản sau review đã chạy lại SQL Server local 11/12 (19:15–19:18): 2 database thử, verify 0 lỗi, chạy lại không trùng, cài 11 lỗi → phát hiện 11/11, 29/29 ca ràng buộc | Huy áp dụng Azure |
| Đối soát/hoàn tiền thủ công | Chỉ hiển thị; **không** triển khai, **không** đánh dấu hoàn thành | **Phụ thuộc Q11** (`docs/business-workflow.md` dòng 193): leader chốt điều kiện, mốc và quy trình ghi đối soát/hoàn tiền |

## 9. Kiểm thử

| Bộ | Số ca | Loại |
| --- | --- | --- |
| `backend/tests/payments-vnpay.test.js` | 41 | Unit/mock |
| `backend/tests/payment-result.test.js` | 24 | Unit jsdom (mock), gồm `paid_verified` + 401/403 và kiểm tra lại bị lỗi |
| `backend/tests/payment-result-download-http.test.js` | 3 | HTTP trên `createApp` thật; giả lập phiên + service thiết kế |
| `backend/tests/admin-payments-shipping.test.js` | 13 | Unit/mock |
| `backend/tests/admin-payments-shipping-ui.test.js` | 7 | Unit jsdom (mock), gồm quy tắc CSS `[hidden]` |

- **Toàn bộ `npm test` (bản cuối 11/12):** 436 ca; 431 đạt, 0 lỗi, 3 bỏ qua, 2 todo. Các ca bỏ qua và todo thuộc module khác và đã có trên main.
- **`npm run check`:** Đạt.
- **Kiểm tra thật (chỉ đọc):** đã mở `memorialab.vercel.app` và gọi `/api/health`, `/api/payments/vnpay/return` để xác nhận Return URL.
- **SQL Server local, bản sau review (19:15–19:18):** guard v2 (máy, instance mặc định, không Azure, `DB_NAME()`, dấu baseline); 011 ×2 + seed-local ×2 tạo 0 chỉ mục/0 lô; verify mọi mục lỗi = 0; cài 11 lỗi rồi rollback → phát hiện 11/11, dữ liệu trước/sau trùng; 29/29 ca ràng buộc; mô phỏng chốt chặn seed-local khớp mong đợi.
- **SQL Server local (thật, tầng CSDL, 11/12/2026, bản script trước review cuối — log giữ riêng):** SQL Server 2019 Express 15.0.2220.5, instance mặc định `LAPTOP-LV6U0N8V`, xác thực Windows, `sqlcmd` qua Shared Memory.
  - `MemoriaLab_VuHuyGD3_Empty`: `create-tables` → `verify-schema` → `seed` → `011` → `011-verify`, tất cả exit 0, verify 0 lỗi.
  - `MemoriaLab_VuHuyGD3_Data`: baseline + seed → 5 đơn VNPay thử → `011` → `011-seed-local` (thêm 3 lô, bỏ qua đơn đã hủy) → chạy lại 2 lần (0 chỉ mục, 0 lô mới) → verify 0 lỗi.
  - 29/29 ca ràng buộc chạy trong transaction rồi rollback: `txn_ref` duy nhất, một lần thử thành công mỗi đơn, chữ ký/số tiền/tiền tệ, câu UPDATE có điều kiện khi IPN lặp, IPN đến sau khi đơn hủy (giữ `cancelled`, đưa vào đối soát), biểu phí draft/approved/hiệu lực, snapshot phí, lịch sử vận chuyển.
  - Giới hạn: CSDL **không** tự chặn `ready_to_ship` khi chưa `paid` (quy tắc nằm ở `tracking.service.js`, kiểm bằng mock); verify 11c phát hiện dữ liệu vi phạm. Chưa kiểm nhánh biểu phí `approved` hợp lệ vì không tạo `approved_by` giả.
- **Chưa chạy:** backend Node.js trên SQL Server (TCP/IP của instance đang tắt, không tự bật), Azure, VNPay Sandbox thật.
