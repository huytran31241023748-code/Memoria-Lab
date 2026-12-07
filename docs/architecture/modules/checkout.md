# checkout — Tìm đúng file để làm và sửa lỗi

**Trạng thái:** `implemented_refactored` là mã bản nền đã được tách; `adapter` là điểm nối; `not_implemented` là phần phải lập trình theo phân công, chưa phải chức năng hoàn thành. Các adapter frontend chưa gắn vào HTML cũng chưa hoạt động.

**Báo cáo liên quan:** 3.8; 4.3.6. Mã/tệp là phần GitHub; phần giải thích và bằng chứng viết đúng người trong [bảng báo cáo](../../bao-cao/phan-cong-muc-luc.csv). Người làm màn hình con có thể chỉ cung cấp đầu vào cho người viết chính.

**Đầu vào cần phối hợp:** auth, cart, orders, payments, vouchers, shipping. Đây là phụ thuộc nghiệp vụ cần bàn giao theo mốc, không phải xác nhận các module đã gọi nhau hoàn chỉnh.

| Tệp | Người phụ trách | Trách nhiệm | Trạng thái |
| --- | --- | --- | --- |
| [js/checkout/address.js](../../../js/checkout/address.js) | Quyên | người nhận và địa chỉ tại lúc đặt | `not_implemented` |
| [js/checkout/summary.js](../../../js/checkout/summary.js) | Quyên | dòng giỏ, lựa chọn và phiên bản thiết kế | `not_implemented` |
| [js/checkout/voucher.js](../../../js/checkout/voucher.js) | Quyên | gọi API voucher và hiển thị lỗi | `not_implemented` |
| [js/checkout/shipping.js](../../../js/checkout/shipping.js) | Quyên | gọi API phí và hiển thị kết quả | `not_implemented` |
| [js/checkout/payment.js](../../../js/checkout/payment.js) | Quyên | COD hoặc VNPay và điều kiện tiếp tục | `not_implemented` |
| [js/checkout/submit.js](../../../js/checkout/submit.js) | Quyên | tạo đơn, trạng thái đang xử lý và chống gửi lặp phù hợp backend | `not_implemented` |
| [js/checkout/index.js](../../../js/checkout/index.js) | Quyên | Điểm nối các phần checkout | `adapter_not_mounted` |
| [js/pages/checkout.js](../../../js/pages/checkout.js) | Quyên | Điểm vào trang checkout | `adapter_not_mounted` |

## Cách làm đúng phạm vi

1. Nhận đặc tả/dữ liệu từ giai đoạn trước; mở đúng tệp tại bảng trên.
2. Chỉ đặt xử lý thuộc trách nhiệm tệp; điểm nối chỉ import/export, không dồn nghiệp vụ trở lại.
3. Nếu đổi đầu vào/đầu ra, cập nhật người gọi, đặc tả và test cùng PR.
4. Ghi lỗi theo đường dẫn, hàm, dữ liệu và bước tái hiện; khi sửa kiểm tra phần này và điểm nối liên quan.
5. Đối chiếu báo cáo: nêu file/lớp, luồng dữ liệu, xử lý và kết quả thật; không chỉ chèn link repository.

HTML/CSS Quyên phụ trách tại [bảng đường dẫn giao diện](../../website-refinement.md). Giữ các điểm vào JS hiện có; file chưa có được tạo khi triển khai chức năng tương ứng, không tạo bản rỗng hoặc đánh dấu Đạt.
