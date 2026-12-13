# Nối luồng Thanh toán / Vận chuyển — bàn giao của Vũ Huy (giai đoạn tích hợp)

## Cập nhật tích hợp 14/12/2026 — chuyển phần còn thiếu từ PR68 sang PR80

Theo yêu cầu Huy, trợ lý đã thêm CSS và hai script Payment/Shipping vào admin.html hiện hành, giữ các màn Danh mục, Khuyến mãi và thay đổi của PR76. Chuyển nguyên test mount từ PR68 commit 20b167fd158809b02d193c09ca4603fcd23c880a; ghi nhận tác giả gốc Vũ Huy, không ghi đè module Shipping mới bằng bản cũ.

PR80 đã chứa payment-shipping-common.js, payments.js, CSS, test UI và tài liệu của PR68; shipping.js có thêm sửa lỗi GET tải lại. Ba test thanh toán lại của PR68 đã có trong PR82, không chép vào PR80. Khi xác nhận PR82 và PR80 tích hợp đủ có thể đóng PR68, không cần merge bản cũ. Việc đóng/merge do Huy thực hiện.

Không phải chờ PR69 để mở được hai màn này. PR69 cần cập nhật theo main và giữ bản Shipping mới khi ghép. Dữ liệu/API phường xã vẫn chờ SQL 025 trên Azure và bước nối form của Quyên/Quang; không coi đã hoàn tất checkout.

Các ghi chú gói upload 13/12 bên dưới là lịch sử bàn giao trước khi leader yêu cầu chuyển phần tích hợp. Trạng thái “chưa upload/chờ xác nhận” của admin.html và test mount đã được thay thế bởi cập nhật này.


> **Cập nhật 13/12/2026 (gói upload cuối, so với `main` `7a6151a`):**
> - Các tệp code trong bảng mục 1 được upload cùng gói phản hồi leader (Admin Shipping + phường/xã).
> - `admin.html` và `backend/tests/admin-payments-shipping-mount.test.js` **chưa** upload: `admin.html` là tệp của Cường; chờ Huy leader/Cường xác nhận (mục 2).
> - 3 test "Thanh toán lại" trong `backend/tests/payments-vnpay.test.js` chuyển sang gói sửa mã giao dịch VNPay (R1) của Vũ Huy.
> - Gói này có thêm phần phường/xã 34 tỉnh và migration 025: xem [shipping-wards-handoff.md](shipping-wards-handoff.md).

- **Bản nền:** `main` tại `7a6151a` (Merge PR #75), xác minh bằng `git fetch` ngày 13/12/2026.
- **Nhánh local:** `fix/vu-huy-shipping-ward-selector-and-reload`. Chưa commit, chưa push.
- **Kèm theo:** tài liệu GĐ3 [payments-shipping-gd3-handoff.md](payments-shipping-gd3-handoff.md) vẫn còn hiệu lực. Tệp này chỉ ghi phần thay đổi và phần cần thành viên khác làm.

## 1. Thay đổi trong phần của Vũ Huy

| Tệp | Thay đổi |
| --- | --- |
| `js/admin/payment-shipping-common.js` (mới) | Thông báo lỗi theo mã HTTP: 401 hết phiên, 403 thiếu quyền, 5xx lỗi máy chủ, mất mạng. Không hiện chi tiết kỹ thuật. Khi gặp 401, phát sự kiện `memoria:auth-changed` để `js/admin/session.js` của khung Admin chuyển sang trang đăng nhập. Tải lại dữ liệu khi khung Admin mở panel (`admin:pagechange`) |
| `js/admin/payments.js` | Nút Thử lại khi tải lỗi. Không giữ dữ liệu cũ khi tải lỗi. 404 ở hộp thoại chi tiết. Nhãn đối soát dễ đọc (Chờ đối soát, Khớp, Lệch). Vẫn chỉ đọc, không có thao tác ghi thanh toán |
| `js/admin/shipping.js` | Sau khi lưu, thông báo lấy trạng thái và mã vận đơn từ lần đọc lại backend. Lỗi cho thấy dữ liệu đã cũ (`SHIPMENT_CHANGED`, `SHIPMENT_STATUS_UNCHANGED`, `SHIPMENT_TRANSITION_INVALID`, `ORDER_CANCELLED`, 404) thì đóng hộp thoại, tải lại danh sách và nêu lý do. Lỗi điều kiện `ready_to_ship`, 400 và 5xx thì giữ hộp thoại để sửa, không báo thành công. Có nút Thử lại |
| `css/admin-payments-shipping.css` | `.admin-ps-retry[hidden]` để `.btn` không ghi đè thuộc tính `hidden`. Nút Đóng của hộp thoại giữ kích thước gọn ở 390 px |
| `admin.html` | Thêm đúng 1 dòng CSS và 2 dòng script (xem mục 2). **Tệp của Cường: không nằm trong `FILES_TO_UPLOAD`, chờ Huy leader/Cường xác nhận.** Bản đề xuất dựng từ `main` `7a6151a` ở `CHO_XAC_NHAN_LEADER/` |
| `backend/tests/admin-payments-shipping-mount.test.js` (mới) | Kiểm thử điểm nối trên `admin.html` thật cùng `js/admin/shell.js`. Upload **cùng lúc với `admin.html`** sau khi được xác nhận |
| `backend/tests/admin-payments-shipping-ui.test.js` | 8 ca mới. Cả 8 ca lỗi khi chạy với bản `js/admin/*.js` trên main |
| `docs/architecture/frontend-files.json`, `docs/architecture/backend-files.json` | Khai báo tệp mới và phụ thuộc |

3 ca khóa hợp đồng thanh toán lại (`backend/tests/payments-vnpay.test.js`) nằm trong gói sửa mã giao dịch VNPay R1 của Vũ Huy, không nằm trong gói này.

Phần phường/xã (route `GET /api/shipping/wards`, `backend/src/**/shipping/ward.*.js`, `js/shipping/ward-select.js`, migration 025, test) ghi trong [shipping-wards-handoff.md](shipping-wards-handoff.md).

**Không thay đổi:**
- backend Payment; backend Shipping chỉ thêm API phường/xã, không đổi API cũ;
- `assertReadyToShip`;
- trạng thái và biểu phí;
- migration 001–004, 011 (chỉ thêm migration 025 mới);
- tệp của thành viên khác.

**Biểu phí giữ nguyên:**
- Z1 20.000đ, Z2 30.000đ, Z3 40.000đ;
- miễn phí từ 300.000đ tiền hàng sau voucher;
- một lần cho mỗi đơn.

Việc tính lại khi đổi địa chỉ, dòng hàng hoặc voucher nằm ở `pricing.service.js` của Quyên, gọi `quoteShippingForOrder`. Hàm này không lưu trạng thái.

## 2. Điểm nối trong `admin.html` — chờ Huy leader/Cường xác nhận

Cường vẫn là người phụ trách khung Admin. Vũ Huy thực hiện thay phần điểm nối tối thiểu theo cho phép trực tiếp của Vũ Huy (13/12), không sửa phần khác của khung.

Đã thêm đúng ba dòng, không đổi menu, panel, sidebar hay module khác:

```html
<!-- trong <head>, sau admin-product-detail.css -->
<link rel="stylesheet" href="./css/admin-payments-shipping.css">

<!-- ngay sau js/admin/shell.js -->
<script type="module" src="./js/admin/payments.js"></script>
<script type="module" src="./js/admin/shipping.js"></script>
```

- Menu `data-admin-link="payments"`/`"shipping"`, panel và `#admin-payments-content`/`#admin-shipping-content` đã có sẵn, không tạo trùng.
- Không sửa `admin.routes.js`, `shell.js`, `public/admin.html`. `public/` do `npm run build` tạo lại, nằm trong `.gitignore`.
- Cơ chế khởi tạo:
  - module tự gắn vào container, chống gắn hai lần bằng `data-mounted`;
  - panel đang ẩn thì chưa gọi API;
  - mở panel (`admin:pagechange` của `shell.js`) thì tải; quay lại thì tải lại;
  - chuyển sang panel khác không gọi API Thanh toán/Vận chuyển.
- Đã kiểm chứng bằng `backend/tests/admin-payments-shipping-mount.test.js` (jsdom, `admin.html` thật + `shell.js` thật, API mock).
- Dashboard: số tiền là tiền giao dịch VNPay Sandbox, không phải doanh thu thật.

## 3. Hợp đồng thanh toán lại — Quyên đã xác nhận (13/12, theo Vũ Huy)

`POST /api/payments/vnpay/create`:
- `requireCustomer`, nên tài khoản Admin nhận 403;
- cookie phiên cùng origin qua proxy Vercel.

**Request:**

```json
{ "order_id": 1203 }
```

- `bank_code` (3–20 ký tự chữ/số) và `locale` (`vn` | `en`) là tùy chọn.
- Mọi trường số tiền gửi lên đều bị bỏ qua. Số tiền luôn là `orders.grand_total`.

**Response 200:**

```json
{ "success": true, "data": { "order_id": 1203, "order_code": "ML...", "attempt_id": 1, "attempt_no": 2,
  "txn_ref": "ML1203T2", "amount": 278000, "environment": "sandbox", "expires_at": "...", "reused": false,
  "payment_url": "https://sandbox.vnpaytest.vn/paymentv2/vpcpay.html?..." } }
```

**Quy tắc:**
- Luôn dùng đúng `order_id` hiện có, không tạo đơn mới.
- URL cũ còn hạn (15 phút) và số tiền vẫn bằng `grand_total` thì trả lại chính lần thử đó với `reused: true`. Vì vậy tải lại trang hay bấm nhiều lần không tạo giao dịch trùng.
- Hai yêu cầu đồng thời được xếp hàng nhờ khóa dòng đơn.
- API không gửi email, không tạo QR.

**Lỗi:**

| HTTP | `code` | Ý nghĩa |
| --- | --- | --- |
| 400 | `ORDER_ID_INVALID`, `VNPAY_INPUT_INVALID`, `PAYMENT_METHOD_MISMATCH`, `CLIENT_IP_UNAVAILABLE` | Đầu vào sai hoặc đơn không dùng VNPay |
| 401 | `AUTH_REQUIRED` | Chưa đăng nhập hoặc hết phiên |
| 403 | `FORBIDDEN` | Không phải chủ đơn hoặc không phải tài khoản khách |
| 404 | `ORDER_NOT_FOUND` | Không có đơn |
| 409 | `ORDER_ALREADY_PAID` | Đơn đã thanh toán |
| 409 | `PAYMENT_UNDER_REVIEW` | Đơn đang đối soát (`needs_review`, hoàn tiền); không cho thanh toán lại |
| 409 | `ORDER_NOT_PAYABLE` | Đơn không còn `awaiting_payment` |
| 409 | `PAYMENT_WINDOW_EXPIRED` | Quá hạn 24 giờ |
| 409 | `ORDER_AMOUNT_INVALID` | Tổng tiền đơn không hợp lệ |
| 503 | `VNPAY_NOT_CONFIGURED` | Máy chủ thiếu hoặc sai cấu hình VNPay |

**Đối chiếu với code hiện tại của Quyên trên main:**
- `js/checkout/payment.js` (`requestVnpayUrl`) và `js/checkout/result.js` (`continuePayment`) đã gọi đúng hợp đồng:
  - đọc lại đơn trước khi gọi;
  - 409 thì tải lại đơn;
  - 401/403/404 thì xóa dữ liệu đơn.
- Không cần đổi gì.
- Nếu lịch sử đơn hàng cần nút "Thanh toán lại", nên dẫn tới `order-result.html?order=<order_id>&pay=retry` để dùng lại luồng trên, thay vì gọi API ở chỗ khác.

Quyên đã xác nhận hợp đồng này (Vũ Huy chuyển xác nhận ngày 13/12). Không thêm điều khoản mới. Các ca khóa hợp đồng nằm trong `backend/tests/payments-vnpay.test.js` (gói R1) và chạy lại đạt.

## 4. Cho Yến, Vanh và Huy leader — SP7, QR và thành phẩm

**Backend đã bảo đảm** (đọc mã trên main, chưa thử trên hệ thống thật):
- `orders.payment_status = 'paid'` chỉ được ghi bởi IPN hợp lệ: chữ ký, mã website, số tiền, tiền tệ, tổng đơn. Return không ghi.
- Trang chỉnh nội dung kỷ niệm (`/api/memories/editor/:orderItemId`, phần của Huy leader) chặn bằng `requirePaidMemory`:
  - chưa `paid` → 409 `MEMORY_PAYMENT_REQUIRED`;
  - đơn hủy → 409.
- Trang xem công khai chỉ trả khi đơn `paid` và chưa hủy.
- Quyền không dựa vào tham số URL hay `vnp_ResponseCode`.
- QR ổn định:
  - `public_code` được cấp một lần trong transaction tạo đơn (`issueOrderItemQr`);
  - không có câu lệnh nào cập nhật lại mã này, nên sửa nội dung kỷ niệm không đổi QR.
- URL QR là `<origin của APP_BASE_URL>/memory.html?code=<public_code>`.

**Còn thiếu đầu vào, chưa kiểm thử:**

| Cần | Người cung cấp | Vì sao |
| --- | --- | --- |
| Bước ghép QR vào file in SP7: QR lấy từ `public_code` của đúng `order_item_id` và đúng phiên bản thiết kế đã mua | Yến (PR #49), Vanh (vùng QR `placeStudioQr`) | PR #49 (head `0787903`, 12/12) vẫn chưa merge vào main. Đọc mã PR: `qr-print.service.js` ghép QR bằng `buildShareUrl(public_code)`; `print-file.service.js` chỉ tạo file khi `o.payment_status='paid'`, đơn chưa hủy, SP7, join đúng `order_items.version_id` và `memories.memory_id`. Hướng đúng, nhưng chưa chạy thật và chưa merge |
| Đánh số migration của PR #49 | Yến, Huy leader | PR #49 thêm `011-design-version-source-files.sql` và `014-file-processing-statuses.sql`, trùng số với `011-payment-shipping-admin*.sql` và `014-admin-product-catalog*.sql` trên main. Cần leader chốt thứ tự trước khi merge/áp dụng Azure |
| Cách nhận biết file thành phẩm sẵn sàng hoặc lỗi, và kiểm tra đúng đơn/đúng phiên bản trên R2 | Yến | Khối kết quả đang kiểm tra bằng HEAD tới `/api/designs/:d/assets/:v/print`: 200 là sẵn sàng |
| `APP_BASE_URL` trên Render là đúng origin Vercel `https://memorialab.vercel.app` (không đường dẫn) | Huy leader | QR in ra dùng origin này. Sai origin thì QR dẫn sai trang |

## 5. Cho Huy leader — cấu hình dịch vụ (chỉ đối chiếu tên biến và URL, không đọc secret)

| Dịch vụ | Đã có trong cấu hình mẫu hoặc tài liệu | Đã kiểm tra chạy thật (chỉ đọc, 13/12) |
| --- | --- | --- |
| Render backend | `/api/health` | 200, `server: running`, `database: not_checked`. Route `/api/payments/admin` và `/api/shipping/admin` trả 401 (không phải 404), nên bản đang chạy đã có PR #47 |
| Vercel frontend | `vercel.json` proxy `/api/*` → `https://memoria-lab.onrender.com/api/*` | Return qua proxy trả `400 VNPAY_RETURN_INVALID` khi thiếu tham số. `order-result.html` đã nạp khối kết quả thanh toán. `admin.html` bản đang chạy chưa nạp hai màn Admin; bản sửa trong nhánh này chưa deploy |
| VNPay Sandbox | `.env.example`: `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET`, `VNPAY_PAYMENT_URL=https://sandbox.vnpaytest.vn/paymentv2/vpcpay.html`, `VNPAY_RETURN_URL`, `VNPAY_IPN_URL` | Chưa có giao dịch thật. Không gọi IPN để thử vì IPN ghi `payment_events` |
| Azure SQL | Sổ migration: 011 đã áp dụng, 3 biểu phí `approved` ngày 12/12 (theo ghi nhận của leader) | Không truy cập |
| R2 private bucket | `.env.example`: `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_UPLOAD_URL_TTL_SECONDS` | Không kiểm tra (phần của Yến; file in SP7 phụ thuộc PR #49) |
| Brevo HTTPS API | `.env.example`: `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, `BREVO_SENDER_NAME` | Không kiểm tra (phần của Yến). API thanh toán lại không gửi email |

**URL đã chốt, không đổi:**
- `VNPAY_RETURN_URL=https://memorialab.vercel.app/order-result.html`
- `VNPAY_IPN_URL=https://memoria-lab.onrender.com/api/payments/vnpay/ipn` (đăng ký trên cổng merchant)

Migration 011 đã có trên main. Gói này thêm **migration 025** (phường/xã), Huy leader cần chạy trên Azure trước khi Quyên triển khai bản vá checkout; xem [shipping-wards-handoff.md](shipping-wards-handoff.md).

## 6. Đã kiểm thử những gì (13/12)

| Phạm vi | Cách | Kết quả |
| --- | --- | --- |
| Toàn repo | `npm run check`, `npm test`, `npm run build` trên bản sao `main` `7a6151a` + gói upload (Node 24.21.0) | Xem `KET_QUA_KIEM_THU_UPLOAD.txt` trong gói upload: 0 lỗi ở mọi kịch bản |
| Admin Payment/Shipping UI | jsdom, API mock | đạt (15 ca) |
| API Admin Payment/Shipping, `assertReadyToShip` | store giả lập trong bộ nhớ | đạt (13 ca) |
| Thanh toán lại, chống trùng | store giả lập | đạt (gói R1) |
| Điểm nối `admin.html` | jsdom, `admin.html` + `shell.js` thật, API mock | đạt (3 ca) |
| Giao diện trình duyệt 1366/768/390 px | `public/` sau `npm run build`, máy chủ mock local có nhãn MOCK | danh sách, lọc, chi tiết, lịch sử, lưu (khóa nút, đọc lại), chặn đơn chưa thanh toán đều hiển thị đúng; không tràn ngang trang |
| Render/Vercel | GET chỉ đọc | `/api/health` 200; route Admin trả 401 khi chưa đăng nhập |

**Chưa thử thật:** SQL Azure, đăng nhập Admin thật, PATCH vận chuyển trên DB thật, giao dịch VNPay Sandbox, IPN, R2, Brevo.

**Q11** (đối soát thủ công/hoàn tiền) vẫn chờ leader quyết định. Màn Admin Thanh toán chỉ đọc.

## 7. Kịch bản kiểm thử thật khi có quyền môi trường (chưa thực hiện)

1. Đăng nhập tài khoản khách và đặt đơn VNPay.
   - Kiểm tra phí đúng vùng và ngưỡng.
   - Thanh toán trên Sandbox bằng thẻ thử VNPay.
   - Mong đợi: trang kết quả chuyển từ "Đang xác minh" sang "Thành công". Admin Thanh toán thấy lần thử `Thành công`.
2. Đặt đơn khác, bấm Hủy trên cổng, rồi bấm "Tiếp tục thanh toán".
   - Mong đợi: cùng `order_id`, `txn_ref` mới `…T2` (sau khi có gói R1: `…T2R` + 8 ký tự).
   - Bấm lại trong 15 phút: cùng `txn_ref`.
3. Admin Vận chuyển, với đơn chưa thanh toán: chọn Sẵn sàng giao.
   - Mong đợi: lỗi "chưa được xác nhận thanh toán", lô không đổi.
4. Đơn đã thanh toán và đã vào sản xuất (bước của Quyên/Cường):
   - chuyển Sẵn sàng giao → Đang giao (nhập mã vận đơn) → Đã giao;
   - tải lại trang Admin (F5), trạng thái vẫn đúng;
   - Lịch sử có đủ các dòng.
5. Giao không thành công: bắt buộc lý do và hướng xử lý.
   - Mong đợi: Lịch sử hiện lần giao. Giao lại được.
