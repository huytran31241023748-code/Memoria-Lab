# Kiểm thử VNPay Sandbox và chẩn đoán "không xác nhận được thanh toán" (Vũ Huy, 13/12/2026)

Tài liệu trả lời phản hồi của leader ngày 13/12: mã QR quét không được, không có nút xác nhận thanh toán, Dashboard báo doanh thu 0đ.

## 1. Luồng thật trên website

1. Khách bấm **Đặt hàng** (`js/checkout/page.js`, Quyên). Backend tạo đơn `awaiting_payment`/`unpaid`.
2. Trang gọi `POST /api/payments/vnpay/create`. Backend lấy số tiền từ `orders.grand_total`, tạo lần thử `ML{order_id}T{n}R{8 ký tự ngẫu nhiên}` và trả `payment_url` đã ký.
3. Trình duyệt **chuyển thẳng** sang trang thanh toán của VNPay Sandbox (`.../paymentv2/vpcpay.html`).
   - Website **không tự vẽ mã QR thanh toán**.
   - Mã QR khách thấy là mã do trang VNPay Sandbox hiển thị khi chọn phương thức QR.
   - QR của SP7 (trang kỷ niệm) là chức năng khác, không liên quan thanh toán.
4. Khách thanh toán trên trang VNPay.
5. **VNPay gọi IPN** `GET https://memoria-lab.onrender.com/api/payments/vnpay/ipn`, từ máy chủ VNPay tới Render.
   - Chỉ IPN hợp lệ mới ghi `payment_attempts.status = 'succeeded'` và `orders.payment_status = 'paid'`, đơn chuyển "Chờ sản xuất".
   - IPN sai chữ ký, sai số tiền hoặc gọi lặp không ghi nhận tiền.
6. VNPay đưa trình duyệt về `https://memorialab.vercel.app/order-result.html?vnp_...` (Return).
   - Return **chỉ đọc** trạng thái backend.
   - Nếu IPN chưa tới, trang báo "Đang xác minh", có nút **Kiểm tra lại trạng thái** và **Tiếp tục thanh toán**.

**Không có nút "Xác nhận đã thanh toán" ở đâu cả. Đây là thiết kế:**

- Tiền chỉ được ghi nhận khi VNPay gửi IPN hợp lệ.
- Admin Thanh toán chỉ để xem: danh sách, lần thử, nhật ký IPN.
- Thêm nút đánh dấu "đã thanh toán" thủ công sẽ phá quy tắc đối soát và làm doanh thu Dashboard sai.

## 2. Vì sao "mã quét không được"

- Đây là môi trường **Sandbox (thử nghiệm)**, không có giao dịch tiền thật.
- Trang chính thức của VNPay (https://sandbox.vnpayment.vn/apis/vnpay-demo/, mục "Thông tin thẻ test") ghi rằng trên môi trường test chỉ dùng được các thẻ trong danh sách thẻ test của VNPay.
- Ứng dụng ngân hàng thật không thanh toán được giao dịch Sandbox. Tài liệu VNPay không mô tả riêng cách quét QR Sandbox; điểm này **chưa được VNPay xác nhận trực tiếp**.

Cách thử đúng trên trang VNPay Sandbox:

1. Chọn **Thẻ nội địa và tài khoản ngân hàng**, rồi chọn ngân hàng **NCB**. Không chọn QR.
2. Nhập thẻ test **thành công** do VNPay công bố:

| Trường | Giá trị |
|---|---|
| Số thẻ | 9704198526191432198 |
| Tên chủ thẻ | NGUYEN VAN A |
| Ngày phát hành | 07/15 |
| OTP | 123456 |

Đây là giá trị test công khai của VNPay, không phải thẻ thật. Cùng trang này có thẻ test cho các trường hợp thất bại: không đủ số dư, chưa kích hoạt, bị khóa, hết hạn.

## 3. Chẩn đoán khi đã thanh toán bằng thẻ test mà đơn vẫn "chưa thanh toán"

Mở **Admin → Thanh toán**, tìm đơn, xem **Chi tiết**. Để xem được màn này, `admin.html` phải có script Admin Thanh toán (PR #68 hoặc #69 phải được merge, xem mục 4).

| Quan sát ở chi tiết | Kết luận | Người xử lý |
|---|---|---|
| Không có lần thử nào | Trang đặt hàng chưa gọi được `vnpay/create` (thiếu cấu hình VNPay trên Render sẽ trả 503) | Huy leader kiểm tra biến môi trường Render |
| Có lần thử `pending`, "Nhật ký nhận kết quả" **trống** sau 10 phút | Hai khả năng, Admin không phân biệt được: (a) VNPay **chưa gọi được IPN** (IPN URL chưa đăng ký đúng trên cổng merchant Sandbox, hoặc Render không phản hồi); (b) IPN **đã tới nhưng bị từ chối vì sai chữ ký hoặc sai mã website**. IPN bị từ chối ở bước này được lưu với `attempt_id` trống nên không hiện trong Chi tiết đơn | Huy leader: (1) chạy truy vấn CHỈ ĐỌC trên `payment_events` có `attempt_id IS NULL` gần thời điểm thanh toán, hoặc xem log Render; (2) có dòng `rejected` "Sai chữ ký."/"vnp_TmnCode không khớp cấu hình." → (b), kiểm tra `VNPAY_HASH_SECRET`/`VNPAY_TMN_CODE` trên Render; (3) không có dòng nào và log Render không có `GET /api/payments/vnpay/ipn` → (a), kiểm tra IPN URL `https://memoria-lab.onrender.com/api/payments/vnpay/ipn` trên cổng merchant |
| Nhật ký trong Chi tiết đơn có dòng `rejected` hoặc `duplicate` | IPN đã tới và khớp lần thử, nhưng bị từ chối hoặc lặp (ghi chú nêu lý do: sai số tiền, lần thử đã xử lý…) | Đọc ghi chú. Sai số tiền thì đơn chuyển `needs_review` để đối soát, không tự sửa |
| Lần thử `succeeded`, đơn `paid` | Luồng thanh toán đúng | Nếu Dashboard vẫn 0 thì xem mục 5 |

VNPay gọi lại IPN tối đa 10 lần, cách nhau 5 phút, khi không nhận được phản hồi `00`/`02` (theo tài liệu thanh toán của VNPay). Render gói miễn phí có thể đang ngủ; lần gọi lại sau đó vẫn được ghi nhận.

## 4. Admin Thanh toán chưa hiện trên production

- `admin.html` trên `main` (`c5ae102`) chưa có `js/admin/payments.js` và `js/admin/shipping.js`. Vì vậy tab Thanh toán và Vận chuyển chỉ hiện "Chức năng đang được hoàn thiện".
- PR #68 (Vũ Huy) và PR #69 (Cường) đều thêm các dòng này. Hai PR cùng sửa `admin.html`, `js/admin/payments.js` và `css/admin-payments-shipping.css`, nên merge PR thứ hai sẽ xung đột. Leader chọn thứ tự merge, rồi người còn lại cập nhật nhánh theo `main`.

## 5. Dashboard (Cường) đối chiếu với dữ liệu thanh toán

`backend/database/queries/admin-dashboard.sql` tính doanh thu từ lần thử VNPay đã xác minh. Đơn được tính khi thỏa mọi điều kiện sau:

- `o.payment_method = 'VNPAY'`;
- lần thử có `status = 'succeeded'`, `signature_valid = 1`, `amount_matched = 1`, `currency = 'VND'`, `response_code = '00'`, `transaction_status = '00'`, `environment = 'sandbox'`, `responded_at` trong kỳ lọc;
- số tiền lần thử bằng `grand_total`.

Đây là đúng các cột IPN của Vũ Huy ghi khi thanh toán thành công. Test `backend/tests/payments-vnpay-flow-contract.test.js` kiểm tra hợp đồng này bằng dữ liệu mock. Vì vậy:

- Dashboard "0đ / 0 đơn đã thanh toán / 3 chưa thanh toán" **khớp với dữ liệu**: chưa có IPN thành công nào. Đây không phải lỗi truy vấn của Dashboard.
- Doanh thu là tiền **Sandbox** (lọc `environment = 'sandbox'`), không phải doanh thu thật.
- Lọc theo ngày giờ VNPay phản hồi (`responded_at`), quy đổi ngày theo giờ Việt Nam. Đơn tạo hôm trước, trả tiền hôm sau thì doanh thu tính vào hôm sau.
- Ghi chú cho Cường (chưa gây sai số hiện nay): truy vấn không xét `orders.payment_status`. Nếu sau này có luồng hoàn tiền (`refunded`), cần loại các đơn đó theo định nghĩa đã thống nhất: doanh thu = đơn `paid`. Hiện chưa có mã nguồn nào ghi `refunded`.

## 6. Ghi chú cho Quyên (không sửa tệp của Quyên)

Trong `js/checkout/page.js`, mô tả phương thức "Thẻ ATM hoặc quét mã QR" dễ khiến người thử chọn QR trên Sandbox. Đề xuất thêm một dòng khi chạy Sandbox: "Môi trường thử nghiệm: chọn Thẻ nội địa → NCB và dùng thẻ test của VNPay; mã QR Sandbox không thanh toán được bằng ứng dụng ngân hàng thật."
