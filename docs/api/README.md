# API nền tảng và hợp đồng cần hoàn thiện

Đọc [điểm nối và trách nhiệm](../quyet-dinh-ky-thuat.md). Danh mục bên dưới mô tả route hiện có; không tự thêm endpoint chỉ vì một ví dụ trong đặc tả thành viên khác dùng tên khác. Chủ module chốt hợp đồng API với người sử dụng; Huy kiểm soát tên bảng/cột/quan hệ, Yến chuẩn bị mã lớp kết nối mssql, Huy cấu hình kết nối thực tế. Chủ module tự cập nhật đúng phần của mình trong tài liệu này; Huy điều phối merge khi nhiều PR đụng cùng đoạn, không ghi đè hợp đồng của nhau. Các kết quả/endpoint đã chạy phải được giữ nguyên khi cập nhật tài liệu.

Thành công `{success:true,data:...}`; lỗi `{success:false,error:{code,message},requestId}`.
Tiền VND là số nguyên, không nhận tổng tiền client làm giá chuẩn. Tên trường cuối phải khớp đặc tả và từ điển SQL.
`401` chưa xác thực, `403` sai quyền, `400` đầu vào sai, `404` không tồn tại, `501` chưa triển khai, `503` dịch vụ chưa sẵn sàng.

`GET /api/health`: chỉ server. `GET /api/ready`: truy vấn SQL thật, không kiểm chứng schema nghiệp vụ.
Không có tài khoản đăng nhập hoạt động trong bộ khung. Đường riêng tư chặn trước service; đường công khai chưa làm trả 501.
Callback VNPay không yêu cầu đăng nhập nhưng khi triển khai **bắt buộc** xác minh chữ ký/số tiền/mã đơn và chống lặp.

**Đặc tả auth bổ sung 08/12, chưa triển khai:** [mục 6 đặc tả tài khoản](../giai-doan-1/quang-tai-khoan-phan-quyen.md#6-đặc-tả-kỹ-thuật-auth-và-điểm-cần-phối-hợp) ghi thiết kế scrypt, mã phiên và bảo vệ cookie thuộc module auth; các phần này không cần nhóm duyệt lại từng chi tiết. Chính sách email/đầu vào/thử sai, luồng đăng ký/địa chỉ, hợp đồng phản hồi `409`/`429`, header `X-Memoria-Request` và biến môi trường còn cần các bên liên quan xác nhận trước tích hợp. Giữ một nguồn đặc tả để các chủ module đối chiếu; chưa đổi route hoặc trạng thái chưa triển khai trong bảng dưới đây. Biến thể kiểm thử nằm trong [kế hoạch chung](../kiem-thu/ke-hoach-va-mau-kiem-thu.md#biến-thể-kiểm-thử-kỹ-thuật-và-chính-sách-auth).

| Phương thức | Đường dẫn | Chủ module | Trạng thái |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Quang | Chưa triển khai; công khai/callback |
| POST | `/api/auth/login` | Quang | Chưa triển khai; công khai/callback |
| POST | `/api/auth/logout` | Quang | Chưa triển khai; cần xác thực |
| POST | `/api/auth/password-reset` | Quang | Chưa triển khai; công khai/callback |
| GET | `/api/auth/me` | Quang | Chưa triển khai; cần xác thực |
| PATCH | `/api/auth/me` | Quang | Chưa triển khai; cần xác thực |
| GET | `/api/auth/addresses` | Quang | Chưa triển khai; cần xác thực |
| POST | `/api/auth/addresses` | Quang | Chưa triển khai; cần xác thực |
| GET | `/api/products` | Kim Anh | Chưa triển khai; công khai/callback |
| GET | `/api/products/:productId` | Kim Anh | Chưa triển khai; công khai/callback |
| POST | `/api/designs` | Vanh | Chưa triển khai; cần xác thực |
| GET | `/api/designs/:designId` | Vanh | Chưa triển khai; cần xác thực |
| PUT | `/api/designs/:designId` | Vanh | Chưa triển khai; cần xác thực |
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
