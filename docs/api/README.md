# API nền tảng và hợp đồng cần hoàn thiện

Đọc [điểm nối và trách nhiệm](../quyet-dinh-ky-thuat.md). Danh mục bên dưới mô tả route hiện có; không tự thêm endpoint chỉ vì một ví dụ trong đặc tả thành viên khác dùng tên khác. Chủ module chốt hợp đồng API với người sử dụng; Huy kiểm soát tên bảng/cột/quan hệ, Yến chuẩn bị mã lớp kết nối mssql, Huy cấu hình kết nối thực tế. Chủ module tự cập nhật đúng phần của mình trong tài liệu này; Huy điều phối merge khi nhiều PR đụng cùng đoạn, không ghi đè hợp đồng của nhau. Các kết quả/endpoint đã chạy phải được giữ nguyên khi cập nhật tài liệu.

Thành công `{success:true,data:...}`; lỗi `{success:false,error:{code,message},requestId}`.
Tiền VND là số nguyên, không nhận tổng tiền client làm giá chuẩn. Tên trường cuối phải khớp đặc tả và từ điển SQL.
`401` chưa xác thực, `403` sai quyền, `400` đầu vào sai, `404` không tồn tại, `501` chưa triển khai, `503` dịch vụ chưa sẵn sàng.

`GET /api/health`: chỉ server. `GET /api/ready`: truy vấn SQL thật, không kiểm chứng schema nghiệp vụ.
Đăng ký/login/logout, phiên và đọc danh tính đã có code, thử với storage giả lập và HTTP/T-SQL thật trên SQL Server riêng MemoriaLab_AuthTest; giao diện đã nối API và thử trình duyệt local. Azure/Vercel chưa nghiệm thu. Các nghiệp vụ khác chưa làm vẫn trả 501; đường riêng tư yêu cầu phiên server hợp lệ.
Callback VNPay không yêu cầu đăng nhập nhưng khi triển khai **bắt buộc** xác minh chữ ký/số tiền/mã đơn và chống lặp.

**Auth GĐ2:** [thiết kế và biến thể kiểm thử](../architecture/modules/auth.md#chuẩn-bị-triển-khai-gđ2) ghi chính sách auth đã xác nhận và các phần còn phối hợp. Phần xác thực cơ bản đã có 15 ca SQL riêng đạt; hồ sơ/CRUD địa chỉ/đổi mật khẩu bằng phiên còn khung, reset/email thật và Azure/Vercel chưa nghiệm thu. Đầu vào GĐ1 giữ tại [đặc tả tài khoản và quyền](../giai-doan-1/quang-tai-khoan-phan-quyen.md).

| Phương thức | Đường dẫn | Chủ module | Trạng thái |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Quang | Đã viết và thử SQL riêng; cần Origin/Referer tin cậy; Azure chưa nghiệm thu |
| POST | `/api/auth/login` | Quang | Đã viết và thử SQL riêng; cần Origin/Referer, cấu hình auth và SQL; Azure chưa nghiệm thu |
| POST | `/api/auth/logout` | Quang | Đã thử thu hồi phiên/cookie trên SQL riêng; cần xác thực và Origin/Referer tin cậy; Azure chưa nghiệm thu |
| POST | `/api/auth/password-reset` | Quang | Đã viết và thử giả lập; cần Origin/Referer; SQL outbox/email thật chưa nghiệm thu |
| POST | `/api/auth/password-reset/complete` | Quang | Đã viết và thử giả lập; token dùng một lần; SQL/email thật chưa nghiệm thu |
| GET | `/api/auth/me` | Quang | Đã thử đọc phiên/danh tính trên SQL riêng; cần xác thực; Azure chưa nghiệm thu |
| PATCH | `/api/auth/me` | Quang | Chưa triển khai; cần xác thực |
| GET | `/api/auth/addresses` | Quang | Chưa triển khai; cần xác thực |
| POST | `/api/auth/addresses` | Quang | Chưa triển khai; cần xác thực |
| GET | `/api/products` | Kim Anh | Chưa triển khai; công khai/callback |
| GET | `/api/products/:productId` | Kim Anh | Chưa triển khai; công khai/callback |
| POST | `/api/designs` | Vanh | Đã triển khai; cần xác thực; SQL chưa tích hợp |
| GET | `/api/designs/:designId` | Vanh | Đã triển khai; cần xác thực; SQL chưa tích hợp |
| PUT | `/api/designs/:designId` | Vanh | Đã triển khai; cần xác thực; SQL chưa tích hợp |
| GET | `/api/designs/:designId/assets/:versionNumber/:kind` | Vanh | Đã nối middleware; đọc ảnh riêng tư qua phiên và quyền sở hữu; storage local only |
| POST | `/api/designs/:designId/versions` | Vanh | Chưa triển khai; cần xác thực |
| POST | `/api/designs/:designId/export` | Vanh | Chưa triển khai; cần xác thực |
| GET | `/api/cart` | Quyên | Chưa triển khai; cần xác thực |
| POST | `/api/cart/items` | Quyên | Chưa triển khai; cần xác thực |
| PATCH | `/api/cart/items/:itemId` | Quyên | Chưa triển khai; cần xác thực |
| DELETE | `/api/cart/items/:itemId` | Quyên | Chưa triển khai; cần xác thực |
| GET | `/api/orders` | Quyên | Chưa triển khai; cần xác thực |
| POST | `/api/orders` | Quyên | Chưa triển khai; cần xác thực |
| GET | `/api/orders/:orderId` | Quyên | Chưa triển khai; cần xác thực |
| POST | `/api/orders/:orderId/cancel` | Quyên | Chưa triển khai; cần xác thực |
| POST | `/api/orders/:orderId/revisions` | Quyên | Chưa triển khai; cần xác thực |
| POST | `/api/memories` | Huy | Chưa triển khai; cần xác thực |
| GET | `/api/memories/shared/:shareCode` | Huy | Chưa triển khai; công khai/callback |
| PATCH | `/api/memories/:memoryId` | Huy | Chưa triển khai; cần xác thực |
| POST | `/api/memories/:memoryId/disable` | Huy | Chưa triển khai; cần xác thực |
| POST | `/api/payments/vnpay/create` | Vũ Huy | Chưa triển khai; cần xác thực |
| GET | `/api/payments/vnpay/return` | Vũ Huy | Chưa triển khai; công khai/callback |
| GET | `/api/payments/vnpay/ipn` | Vũ Huy | Chưa triển khai; công khai/callback |
| POST | `/api/payments/cod` | Vũ Huy | Chưa triển khai; cần xác thực |
| POST | `/api/shipping/quote` | Vũ Huy | Chưa triển khai; cần xác thực |
| GET | `/api/shipping/:orderId` | Vũ Huy | Chưa triển khai; cần xác thực |
| POST | `/api/vouchers/quote` | Cường | Chưa triển khai; cần xác thực |
| POST | `/api/uploads` | Yến | Chưa triển khai; cần xác thực |
| GET | `/api/uploads/:fileId` | Yến | Chưa triển khai; cần xác thực |
| GET | `/api/assets` | Cường | Chưa triển khai; công khai/callback |
| GET | `/api/reviews/products/:productId` | Kim Anh | Chưa triển khai; công khai/callback |
| POST | `/api/reviews/products/:productId` | Kim Anh | Chưa triển khai; cần xác thực |
| GET | `/api/admin/dashboard` | Cường | Chưa triển khai; cần xác thực |
| GET | `/api/admin/orders` | Cường | Chưa triển khai; cần xác thực |
| POST | `/api/admin/orders/:orderId/approve` | Cường | Chưa triển khai; cần xác thực |
| POST | `/api/admin/orders/:orderId/request-revision` | Cường | Chưa triển khai; cần xác thực |
| GET | `/api/admin/orders/:orderId/print` | Cường | Chưa triển khai; cần xác thực |

Trước khi bật một endpoint, chủ phần việc bổ sung bảng: yêu cầu đầu vào, phản hồi, dữ liệu cần lưu,
quyền sở hữu, điều kiện trạng thái, lỗi và ví dụ. Admin gọi service nghiệp vụ của chủ module;
không viết công thức tiền/trạng thái đơn thứ hai trong `admin.service.js`.

### Persistence thiết kế (Vanh)

`POST /api/designs` nhận `product_id`, `template_id`, `canvas_json` (Konva Stage; object hoặc JSON string), và `preview_base64`/`png_base64` tùy chọn. `user_id` luôn lấy từ `req.user.id`; client không thể chỉ định chủ. Tạo thiết kế cùng phiên bản 1 trong một transaction. Ảnh base64 nếu có phải là PNG thật, tối đa 1.2 MiB mỗi ảnh; JSON request tối đa 4 MiB. `product_id=8` cần luồng tạo nhóm đủ hai thành phần nên endpoint này từ chối, không tạo combo thiếu.

`PUT /api/designs/:designId` nhận `canvas_json` và ảnh tùy chọn; không nhận trường đổi chủ/sản phẩm/mẫu. Server khóa thiết kế thuộc user hiện tại, đọc phiên bản cuối và thêm `version_no + 1`; thiết kế không thuộc user hiện tại trả 404. `GET /api/designs/:designId` trả `design_id`, `user_id`, `product_id`, `template_id`, `version_id`, `version_number`, `canvas_json`, `preview_url`, `png_url` và `owner` (ID/tên hiển thị); chỉ trả thiết kế của phiên hiện tại.

URL ảnh API là `/api/designs/:designId/assets/:versionNumber/:kind` (`kind=preview|png`), yêu cầu cùng phiên đăng nhập và chủ sở hữu; header `Cache-Control: private, no-store`. Ảnh mẫu trong seed là asset công khai tĩnh. Ảnh khách được lưu ngoài public; local fallback dùng `backend/storage/designs/`. Vercel chưa có storage bền vững nên lưu/đọc file API tại môi trường này trả 503 nếu chưa cấu hình adapter của Yến. API upload base64 nhỏ không thay thế luồng tải file sản xuất trực tiếp vào kho bền vững.

## Giỏ hàng và đơn hàng (Quyên)

### Quy định giao dịch (transaction) khi tạo đơn

Trạng thái: bản quy định GĐ2, 08/12. Chưa chạy thử vì chưa có CSDL dùng chung. Căn cứ: bảng "Giỏ SQL, đơn, thanh toán và vận chuyển" và "Quy ước SQL" Huy chốt trong tab GĐ2; đặc tả `docs/giai-doan-1/quyen-gio-hang-don-hang.md` mục 2–4; tệp Cường mục 1 và 5.3; tệp Vũ Huy mục 2.2 và 3.

**1. Ai giữ giao dịch.** Chỉ service tạo đơn của Quyên (`backend/src/services/orders/checkout.service.js`) được mở giao dịch, commit và rollback. Hàm của module khác nhận giao dịch đang mở, chỉ đọc/ghi qua giao dịch đó; không tự commit, không tự rollback, không mở giao dịch riêng.

**2. Đầu vào `POST /api/orders` (GĐ2).** `recipient_name`, `recipient_phone` (10 số, bắt đầu bằng 0), `province_code`, `province`, `ward`, `address_detail`, `district` (không bắt buộc), `delivery_note` (≤ 255 ký tự), `customer_note` (≤ 500 ký tự), `payment_method` (`COD`/`VNPAY`), `voucher_code` (nếu có), `expected_total` (tổng khách đã thấy, chỉ để so sánh). GĐ2 khách nhập trực tiếp địa chỉ; nối sổ địa chỉ của Quang từ GĐ3. Không nhận giá hay tổng tiền từ trình duyệt làm số chuẩn.

**3. Các bước trong một giao dịch.**

| Bước | Việc | Module |
| --- | --- | --- |
| 1 | Đọc các dòng `cart_items` thuộc `user_id` trong phiên và khóa các dòng này. Giỏ rỗng thì dừng, trả `400 CART_EMPTY` | Quyên |
| 2 | Kiểm tra sản phẩm, lựa chọn, số lượng 1–10, thiết kế và phiên bản thuộc đúng khách. SP8 đủ 2 dòng `cart_item_components`. SP7 có `memory_id` của cùng khách và cùng `design_id` | Quyên, dùng dữ liệu Kim Anh, Vanh, Huy |
| 3 | Tính tiền: đơn giá, phụ thu, `line_total`, `subtotal` | Quyên, dùng giá Kim Anh |
| 4 | Tính giảm giá voucher trên tiền hàng | Cường |
| 5 | Tính phí giao theo `province_code` và tiền hàng sau giảm (đủ ngưỡng miễn phí thì `shipping_fee = 0`). Tính `grand_total = subtotal − discount_total + shipping_fee` | Vũ Huy; Quyên chốt tổng |
| 6 | So `grand_total` với `expected_total`. Khác nhau thì rollback, trả `409 PRICE_CHANGED` kèm số mới để khách xác nhận lại | Quyên |
| 7 | Tạo `order_code` và ghi `orders`: bản chụp địa chỉ, giá, voucher (`voucher_id`, `voucher_code`, `voucher_type_snapshot`, `voucher_value_snapshot`), `shipping_zone`, `rate_version`, `shipping_fee`, `grand_total`. `payment_status = unpaid`. COD: `order_status = pending_review`. VNPay: `order_status = awaiting_payment`, `payment_due_at` = lúc tạo + 24 giờ | Quyên |
| 8 | Ghi `order_items` (kèm `personal_note`, khóa đúng cặp thiết kế/phiên bản); SP8 ghi thêm `order_item_components`. `design_status`: COD là `pending_review`, VNPay để `NULL` | Quyên |
| 9 | Ghi `voucher_redemptions`: VNPay là `reserved`, COD là `consumed` | Cường |
| 10 | Mọi đơn: tạo `shipments` trạng thái `not_ready`. Đơn COD: tạo `cod_collections` trạng thái `not_collected` | Vũ Huy |
| 11 | Ghi dòng đầu tiên của `order_status_history` (`actor_type = customer`, `actor_user_id` = khách) | Quyên |
| 12 | Xóa các dòng `cart_items` vừa đặt (kèm `cart_item_components`) | Quyên |
| 13 | Commit | Quyên |

Sau khi commit:
- Đơn VNPay: Vũ Huy tạo lần thanh toán qua `POST /api/payments/vnpay/create`, không nằm trong giao dịch tạo đơn.
- Email xác nhận: ghi `email_outbox` với `event_key` theo mã đơn, gửi bằng dịch vụ email của Yến. Gửi lỗi thì gửi lại cùng `event_key`, không hủy đơn. Bản hoàn chỉnh làm ở GĐ3.

**4. Khi có lỗi.** Bất kỳ bước nào lỗi thì rollback toàn bộ. Sau rollback: không còn đơn dở, không có lượt voucher, không có `shipments`/`cod_collections`, giỏ còn nguyên. Lỗi trả theo mẫu chung `{success:false,error:{code,message}}`.

**5. Cách module khác tham gia.** Tên hàm là đề xuất; chủ module xác nhận hoặc đổi tên trong phần API của mình.

| Hàm đề xuất | Chủ module | Bước | Việc |
| --- | --- | --- | --- |
| `quoteVoucher(transaction, { voucherCode, userId, items, subtotal })` | Cường | 4 | Kiểm tra điều kiện, trả `voucherId`, loại, giá trị, `discountTotal`. Chỉ đọc |
| `quoteShipping(transaction, { provinceCode, amountAfterDiscount })` | Vũ Huy | 5 | Trả `shippingZone`, `rateVersion`, `shippingFee` |
| `reserveVoucher(transaction, { voucherId, userId, orderId, paymentMethod })` | Cường | 9 | Ghi `voucher_redemptions`; dựa vào khóa duy nhất theo đơn để không ghi lặp |
| `createShipment(transaction, { orderId })` | Vũ Huy | 10 | Tạo `shipments` trạng thái `not_ready` |
| `createCodCollection(transaction, { orderId })` | Vũ Huy | 10 | Chỉ đơn COD; `collection_status = not_collected`, số phải thu đọc từ `grand_total` |

Quy ước chung:
- Truy vấn bằng `new sql.Request(transaction)`, không lấy kết nối mới từ pool.
- Không đạt điều kiện thì ném lỗi có mã (ví dụ `VOUCHER_EXPIRED`, `VOUCHER_LIMIT_REACHED`, `SHIPPING_ADDRESS_INVALID`), không tự bắt lỗi rồi bỏ qua. Service đơn nhận lỗi và rollback.

```js
// Phía service đơn (Quyên) – ví dụ khung
const transaction = new sql.Transaction(pool);
await transaction.begin();
try {
  // bước 1–3: đọc, kiểm tra giỏ, tính tiền hàng
  const voucher = await vouchers.quoteVoucher(transaction, { voucherCode, userId, items, subtotal });
  const shipping = await shipping.quoteShipping(transaction, { provinceCode, amountAfterDiscount: subtotal - voucher.discountTotal });
  // bước 6–8: so tổng, ghi orders, order_items
  await vouchers.reserveVoucher(transaction, { voucherId: voucher.voucherId, userId, orderId, paymentMethod });
  await shipping.createShipment(transaction, { orderId });
  if (paymentMethod === 'COD') await cod.createCodCollection(transaction, { orderId });
  // bước 11–12: lịch sử, xóa giỏ
  await transaction.commit();
} catch (error) {
  await transaction.rollback();
  throw error;
}
```

**6. Trường hợp kiểm thử.**
- Giỏ rỗng.
- Số lượng ngoài 1–10.
- Thiết kế không thuộc khách.
- Sửa giá hoặc tổng tiền từ trình duyệt.
- Voucher hết hạn, hết lượt hoặc khách đã dùng.
- Đơn sau giảm đủ 300.000đ được miễn phí giao.
- Cố ý gây lỗi sau bước 10, rồi kiểm tra: không còn đơn, không còn lượt voucher, không có `shipments`/`cod_collections`, giỏ còn nguyên.
- Bấm đặt hàng hai lần liên tiếp: chỉ một đơn được tạo, lần sau báo `CART_EMPTY`.

**7. Còn chờ chốt.** Cách sinh `order_code` (mẫu `ML20261207-0001`) an toàn khi nhiều đơn cùng lúc: dùng `SEQUENCE` hay bảng đếm. Huy quyết định khi duyệt script SQL.

## Hợp đồng auth cơ bản — bản làm việc GĐ2

Áp dụng chính sách được chủ module xác nhận ngày 08/12: email ASCII trim/chữ thường; tên bắt buộc, điện thoại tùy chọn; **mật khẩu mới 8–16 ký tự đủ hoa/thường/số/ký tự đặc biệt**; thử sai 5 lần/15 phút, chặn 15 phút; đăng ký xong chuyển đăng nhập. Chi tiết validator và SQL draft tại [module auth](../architecture/modules/auth.md).

| Route | Body / xác thực | Thành công | Lỗi đã xử lý |
| --- | --- | --- | --- |
| POST /api/auth/register | email, password, display_name; tùy chọn phone/confirm_password; Origin hoặc Referer tin cậy | 201, data.user={id,email,role,display_name,phone}; chưa đặt cookie, role customer | 400 VALIDATION_ERROR, 409 EMAIL_IN_USE, 403 CSRF_REJECTED, 503 cấu hình/storage |
| POST /api/auth/login | email/password gốc; Origin hoặc Referer tin cậy | 200, data.user cùng tập trường; đặt cookie mới và thu hồi cookie phiên hiện tại | 401 INVALID_CREDENTIALS chung cho sai/locked/không tồn tại; 429 LOGIN_THROTTLED kèm Retry-After; 400/403/503 phù hợp |
| POST /api/auth/logout | Cookie phiên, không nhận ID; Origin hoặc Referer tin cậy | 200, data=null; thu hồi phiên, xóa cookie | 401 AUTH_REQUIRED, 403 CSRF_REJECTED, 400 trường không cho phép, 503 storage/config |
| GET /api/auth/me | Cookie phiên; không chọn người dùng bằng query/body/header | 200, data={id,email,role,display_name,phone} của chủ phiên | 401 AUTH_REQUIRED, 503 config/storage |
| POST /api/auth/password-reset | email; Origin hoặc Referer tin cậy | 202, data={requested:true}; phản hồi chung cho email tồn tại/không tồn tại/locked; không trả số dòng, email_id, event_key hoặc token | 400 VALIDATION_ERROR, 403 CSRF_REJECTED, 503 storage/config |
| POST /api/auth/password-reset/complete | token, password, confirm_password; Origin hoặc Referer tin cậy | 200, data={passwordChanged:true,notification:accepted hoặc pending}; thu hồi mọi phiên, xóa cookie | 400 RESET_LINK_INVALID/VALIDATION_ERROR, 503 storage/config |

Cập nhật ngày 09/12: mọi form có trường mật khẩu, kể cả login, kiểm tra 8–16 code point đủ hoa/thường/số/dấu câu hoặc ký hiệu; không trim/cắt. Dữ liệu login đúng định dạng nhưng email chưa đăng ký hoặc mật khẩu không khớp cùng trả `401 INVALID_CREDENTIALS` với “Email hoặc mật khẩu không đúng.” Phản hồi lỗi định dạng không đồng nghĩa đã tra SQL. Quy tắc email vẫn trim/chữ thường dùng chung. Yêu cầu reset chỉ xếp việc password_reset vào email_outbox cho tài khoản active qua một INSERT SELECT, không chờ SMTP. Worker mới sinh token một lần và gọi dịch vụ email chung. Route khôi phục có code nhưng dịch vụ email chung/worker/SQL thật chưa nghiệm thu; `accepted` không cam kết thư đã vào hộp thư. `pending` nghĩa mật khẩu đã đổi nhưng thông báo đang chờ gửi lại, không yêu cầu người dùng đổi lại mật khẩu.

Origin đối chiếu chính xác APP_BASE_URL; nếu thiếu Origin thì dùng origin của Referer, không chấp nhận Origin null. POST JSON gửi Content-Type application/json. Chưa yêu cầu header X-Memoria-Request trên các route này. Các cấu hình môi trường/SQL do bên quản lý triển khai cấp; thiếu hoặc sai cấu hình không tự tạo tài khoản/phiên giả. Response auth có Cache-Control no-store; token chỉ nằm trong HttpOnly cookie. Script seed chỉ dành cho DB thử đã được cho phép, không có route đăng ký Admin công khai. Phần xác thực cơ bản đã thử SQL Server riêng; kết quả đó không xác nhận Azure/Vercel hoạt động.

### Các module dùng chung xác thực mốc 18:00

Chạy schema users/login_attempts, auth_sessions và seed hai Customer/một Admin theo [phiếu bàn giao](../../backend/database/migrations/auth-handoff.md). Cấu hình APP_BASE_URL đúng origin đang dùng và SESSION_SECRET riêng ít nhất 32 byte ngẫu nhiên; các instance dùng cùng secret. Dùng lớp pool mssql sẵn có, không tạo cơ chế đăng nhập riêng cho mỗi module. ID fixture phải lấy từ DB của môi trường đang thử; ID local 1/2/3 không thay ID Azure.

Trên trình duyệt cùng origin, email/password là giá trị lấy từ form; cookie được trình duyệt nhận/gửi tự động:

~~~javascript
await fetch('/api/auth/login', {
  method: 'POST',
  credentials: 'same-origin',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password })
});
const response = await fetch('/api/auth/me', {
  credentials: 'same-origin', cache: 'no-store'
});
const result = await response.json();
// response.ok: result.data là {id,email,role,display_name,phone} của chủ phiên.
// 401: chuyển về trạng thái khách; 503: báo thử lại, không giả là đã đăng xuất.
~~~

HTTPS dùng __Host-memoria_session; localhost HTTP trong development/test dùng memoria_session_dev. Cả hai có HttpOnly, SameSite=Lax, Path=/ và không Domain; JavaScript không đọc hoặc lưu token. Backend tra hash phiên trong SQL, hết hạn sau 30 phút không hoạt động và tối đa 24 giờ. POST logout với JSON {} và cookie sẽ thu hồi phiên rồi xóa cookie. Request thay đổi dữ liệu phải giữ biện pháp chống CSRF của module; không suy ra có cookie là đủ để bỏ kiểm tra nguồn.

Tại backend, dùng [auth.middleware.js](../../backend/src/middlewares/auth.middleware.js) trước [role.middleware.js](../../backend/src/middlewares/role.middleware.js). Ví dụ cùng chốt quyền hiện có trong router Admin (mount tại /api/admin):

~~~javascript
const { requireAuth } = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/role.middleware');
router.get('/dashboard', requireAuth, requireRole('admin'), controller.calculateDashboard);
~~~

Không cookie/phiên hết hạn/thu hồi/tài khoản locked: 401 AUTH_REQUIRED. Phiên Customer vào route Admin: 403 FORBIDDEN. Phiên Admin qua middleware đến handler; dashboard hiện còn trả 501, không dùng kết quả vượt quyền làm bằng chứng dashboard hoàn thành. Sau requireAuth, req.user={id,role} lấy từ SQL và kiểm tra role/status hiện tại mỗi request. Chủ module lấy ID này để kiểm tra quyền sở hữu/trạng thái tài nguyên, không dùng user_id/role client tự khai. Middleware vai trò không tự thay kiểm tra tài nguyên thuộc A hay B.

Kết quả hiện có: [15 ca HTTP/T-SQL riêng](../kiem-thu/bang-chung/auth-sql-local-2026-12-09.json), [header/trình duyệt SQL local](../kiem-thu/bang-chung/auth-header-links-2026-12-09.json) và từng ca tại [sổ kết quả](../kiem-thu/ket-qua.csv). Bộ code/script/kết quả còn trong working tree feature/auth-session chưa commit; chưa phải bản đã công bố trên GitHub. Huy áp dụng bộ đã thử lên Azure theo đợt rồi các chủ module tự kiểm thử tích hợp lại; không chờ hồ sơ/địa chỉ/email để nhận auth cơ bản.
