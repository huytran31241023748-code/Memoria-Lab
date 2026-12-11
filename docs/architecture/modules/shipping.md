# shipping — Tìm đúng file để làm và sửa lỗi

**Trạng thái:** `implemented_refactored` là mã bản nền đã được tách; `adapter` là điểm nối; `not_implemented` là phần phải lập trình theo phân công, chưa phải chức năng hoàn thành. Các adapter frontend chưa gắn vào HTML cũng chưa hoạt động.

**Báo cáo liên quan:** 3.9.3; 4.3.8. Mã/tệp là phần GitHub; phần giải thích và bằng chứng viết đúng người trong [bảng báo cáo](../../bao-cao/phan-cong-muc-luc.csv). Người làm màn hình con có thể chỉ cung cấp đầu vào cho người viết chính.

| Tệp | Người phụ trách | Trách nhiệm | Trạng thái |
| --- | --- | --- | --- |
| [backend/src/services/shipping/quote.service.js](../../../backend/src/services/shipping/quote.service.js) | Vũ Huy | phí từ bảng đã được nhóm duyệt | `not_implemented` |
| [backend/src/controllers/shipping/quote.controller.js](../../../backend/src/controllers/shipping/quote.controller.js) | Vũ Huy | HTTP cho phí từ bảng đã được nhóm duyệt | `not_implemented` |
| [backend/src/validators/shipping/quote.validator.js](../../../backend/src/validators/shipping/quote.validator.js) | Vũ Huy | Đầu vào cho phí từ bảng đã được nhóm duyệt | `not_implemented` |
| [backend/src/services/shipping/tracking.service.js](../../../backend/src/services/shipping/tracking.service.js) | Vũ Huy | trạng thái giao hàng và ghi nhận giao thất bại | `not_implemented` |
| [backend/src/controllers/shipping/tracking.controller.js](../../../backend/src/controllers/shipping/tracking.controller.js) | Vũ Huy | HTTP cho trạng thái giao hàng và ghi nhận giao thất bại | `not_implemented` |
| [backend/src/validators/shipping/tracking.validator.js](../../../backend/src/validators/shipping/tracking.validator.js) | Vũ Huy | Đầu vào cho trạng thái giao hàng và ghi nhận giao thất bại | `not_implemented` |
| [backend/src/controllers/shipping.controller.js](../../../backend/src/controllers/shipping.controller.js) | Vũ Huy | Điểm nối các phần controllers | `adapter` |
| [backend/src/services/shipping.service.js](../../../backend/src/services/shipping.service.js) | Vũ Huy | Điểm nối các phần services | `adapter` |
| [backend/src/validators/shipping.validator.js](../../../backend/src/validators/shipping.validator.js) | Vũ Huy | Điểm nối các phần validators | `adapter` |
| [backend/src/models/shipping/rate.model.js](../../../backend/src/models/shipping/rate.model.js) | Vũ Huy | Truy vấn rate | `not_implemented` |
| [backend/src/models/shipping/shipment.model.js](../../../backend/src/models/shipping/shipment.model.js) | Vũ Huy | Truy vấn shipment | `not_implemented` |
| [backend/src/models/shipping.model.js](../../../backend/src/models/shipping.model.js) | Vũ Huy | Điểm nối truy vấn | `adapter` |
| [backend/src/routes/shipping.routes.js](../../../backend/src/routes/shipping.routes.js) | Vũ Huy | Định tuyến theo thao tác và chốt quyền | `adapter` |
| [backend/src/services/shipping/admin-shipment.service.js](../../../backend/src/services/shipping/admin-shipment.service.js) | Vũ Huy | Màn Admin Vận chuyển: `GET /api/shipping/admin`, `PATCH /api/shipping/admin/:orderId` (đi qua `updateShipment`) | `implemented_unverified_sql` |
| [backend/src/models/shipping/admin-shipment.model.js](../../../backend/src/models/shipping/admin-shipment.model.js) | Vũ Huy | Truy vấn chỉ đọc danh sách vận chuyển | `implemented_unverified_sql` |

## Cách làm đúng phạm vi

1. Nhận đặc tả/dữ liệu từ giai đoạn trước; mở đúng tệp tại bảng trên.
2. Chỉ đặt xử lý thuộc trách nhiệm tệp; điểm nối chỉ import/export, không dồn nghiệp vụ trở lại.
3. Nếu đổi đầu vào/đầu ra, cập nhật người gọi, đặc tả và test cùng PR.
4. Ghi lỗi theo đường dẫn, hàm, dữ liệu và bước tái hiện; khi sửa kiểm tra phần này và điểm nối liên quan.
5. Đối chiếu báo cáo: nêu file/lớp, luồng dữ liệu, xử lý và kết quả thật; không chỉ chèn link repository.

## Tiến độ GĐ2 (08/12, nhánh `feature/payment-shipping`)

Báo phí (`quoteShipping`, `quoteShippingForOrder`) và dữ liệu vận chuyển (`createShipment`, `getShipment`, `updateShipment`) đã có mã, chạy test đơn vị bằng model giả lập: `backend/tests/shipping-quote.test.js`, `backend/tests/shipping-tracking.test.js`. Chưa đổi nhãn trạng thái vì **chưa** chạy trên SQL Server và chưa kiểm thử tích hợp. Model dùng chung [db-session.model.js](../../../backend/src/models/payments/db-session.model.js) và [order-payment.model.js](../../../backend/src/models/payments/order-payment.model.js) của module payments. Hợp đồng và lỗi: [docs/api/README.md](../../api/README.md#thanh-toán-cod-và-vận-chuyển-vũ-huy).

### Cập nhật 10/12 — chính sách phí theo quy ước dữ liệu chung

- Phí tự tính theo bảng phí, không dùng API hãng vận chuyển: Z1 TP.HCM 20.000đ, Z2 miền Nam còn lại 30.000đ, Z3 miền Trung/Tây Nguyên/miền Bắc (gồm Lâm Đồng) 40.000đ; tiền hàng sau voucher từ 300.000đ thì miễn phí. Mức phí và quy tắc không miễn phí trong đặc tả GĐ1 đã được thay, không dùng lại.
- `POST /api/shipping/quote` là báo phí tham khảo: trả phí vùng, phiên bản/trạng thái biểu phí, điều kiện miễn phí và bảng phí các vùng (`zone_fees`, đọc qua `rate.model.listApplicableRates`); bản nháp có cảnh báo `rate_notice`.
- `quoteShippingForOrder` chốt phí cho đơn chỉ với biểu phí `approved` (`rate.model.findApplicableRate` với `approvedOnly`); chỉ có bản nháp thì báo `SHIPPING_RATE_NOT_APPROVED` (409). Trả thêm `amountAfterDiscount`, `amountToFreeShipping`.
- Không đổi cấu trúc bảng `shipping_zones`, `provinces`, `shipping_rates`. Test đơn vị (mock): `backend/tests/shipping-quote.test.js`. Chưa chạy trên SQL Server. Hợp đồng chi tiết: [docs/api/README.md](../../api/README.md#chính-sách-phí-giao-hàng-quy-ước-dữ-liệu-chung-gđ2).
- `quoteShippingForOrder` bắt buộc transaction tạo đơn đang mở (`TRANSACTION_REQUIRED` nếu thiếu, kiểm tra trước khi truy vấn); không tự mở, commit hay rollback transaction.
- Dữ liệu cho checkout: `quoteShippingForOrder` trả thêm `freeShippingMessage` (ví dụ "Mua thêm 80.000đ để được miễn phí giao hàng."); `zone_fees` của API báo phí có thêm `free_threshold` từng vùng. Ngưỡng miễn phí đọc theo dòng biểu phí của từng vùng, nên đổi ngưỡng chỉ cần phiên bản biểu phí mới, không sửa code.

### Đề xuất cải tiến chính sách phí (chờ leader duyệt, chưa áp dụng)

**Chính sách đang dùng** vẫn là bảng ở trên (20.000/30.000/40.000đ, ngưỡng chung 300.000đ). Phần này chỉ là đề xuất.

**Tham khảo thị trường (chỉ lấy nguyên tắc, không lấy giá):**

- GHN, GHTK: chia tuyến nội tỉnh, nội vùng, liên vùng; phí tăng theo khoảng cách tuyến.
- Tiki: người bán đặt giá trị đơn tối thiểu để hỗ trợ một phần hoặc toàn bộ phí ship; khách thấy mức hỗ trợ ngay ở trang sản phẩm và thanh toán.
- Shopee: điều kiện freeship ghi rõ trong từng mã để khách tự kiểm tra.
- Không trang nào nêu ngưỡng miễn phí theo vùng; ngưỡng tính trên tiền hàng sau voucher là quy ước của nhóm.

**Điểm yếu của mô hình hiện tại:** một ngưỡng 300.000đ cho mọi vùng, nên đơn đi Hà Nội (phí 40.000đ) được miễn phí ở cùng mức giá trị với đơn nội thành (20.000đ). Z3 gộp miền Trung, Tây Nguyên và miền Bắc.

| Tiêu chí | A: giữ 3 vùng, ngưỡng theo vùng | B: tách 4 vùng | C: hỗ trợ phí nhiều mức |
| --- | --- | --- | --- |
| Đáp ứng góp ý leader | Có: ngưỡng phân biệt gần/xa | Có: phân biệt rõ Trung/Bắc | Một phần |
| Thay đổi CSDL | Không đổi bảng; chỉ thêm phiên bản biểu phí | Thêm Z4, đổi `zone_code` nhiều tỉnh; `seed.sql` dừng (THROW 51608) nếu dữ liệu tỉnh khác | Phải thêm cột/bảng mức hỗ trợ |
| Sửa code | Không (đã đọc ngưỡng theo vùng) | Không, nhưng phải đổi dữ liệu dùng chung | Có |
| Ảnh hưởng checkout | Không đổi trường cũ | Không đổi trường cũ | Thêm trường, dễ nhầm với voucher |
| Căn cứ dữ liệu | Đủ | `provinces` không có cột miền, phải có danh sách Trung/Bắc do leader chốt | Thiếu |
| Phạm vi GĐ2 | Phù hợp | Rủi ro | Không phù hợp |

**Khuyến nghị: phương án A.** Số liệu đề xuất (phiên bản `demo-v2`, trạng thái `draft` cho tới khi được duyệt):

| Vùng | Phí | Ngưỡng miễn phí đề xuất |
| --- | ---: | ---: |
| Z1 TP.HCM | 20.000đ | 300.000đ |
| Z2 Miền Nam còn lại | 30.000đ | 400.000đ |
| Z3 Miền Trung, Tây Nguyên, miền Bắc | 40.000đ | 500.000đ |

Các ngưỡng chưa dựa trên giá vốn, biên lợi nhuận hoặc giá trị giỏ trung bình, nên không khẳng định là mức tối ưu.

Để áp dụng phương án A, cần lần lượt:

1. Leader chốt số liệu.
2. Huy cấp số migration cho script thêm dòng `shipping_rates` mới. Không sửa `seed.sql` và không sửa dòng `demo-v1`.
3. Admin phê duyệt thật.

Code và test không phải đổi. Unit test đã chạy với số liệu này dưới dạng dữ liệu giả lập.

### Trạng thái kiểm chứng (10/12)

Phạm vi hiện tại của Vũ Huy là Shipping: phí giao hàng và theo dõi vận chuyển. Nhãn `not_implemented` ở bảng đầu trang chưa đổi vì quy ước trạng thái chung do leader quyết định; bảng dưới mô tả thực tế.

| Mức | Shipping (báo phí, tracking) |
| --- | --- |
| Code đã triển khai | Có |
| Unit test bằng mock | Đạt (`shipping-quote.test.js`, `shipping-tracking.test.js`) |
| SQL Server local | Chưa kiểm thử (chưa chạy baseline trên DB local) |
| Azure SQL | Chưa kiểm thử |
| Backend trên Render | Chưa kiểm thử Shipping |
| Biểu phí trong DB | `demo-v1` đang `draft`: báo phí hiển thị kèm cảnh báo, tạo đơn báo `SHIPPING_RATE_NOT_APPROVED` đến khi Huy phê duyệt |
| Ngưỡng miễn phí theo vùng (phương án A) | Đề xuất, chưa được leader duyệt; chưa có dữ liệu trong DB |
| Tích hợp thực tế (checkout Quyên, Admin Cường) | Chưa hoàn thành |
| Nghiệm thu | Chưa thực hiện |
