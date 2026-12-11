# payment-result — Tìm đúng file để làm và sửa lỗi

**Trạng thái:** `implemented_refactored` là mã bản nền đã được tách; `adapter` là điểm nối; `not_implemented` là phần phải lập trình theo phân công, chưa phải chức năng hoàn thành. Các adapter frontend chưa gắn vào HTML cũng chưa hoạt động.

**Báo cáo liên quan:** 3.9.1; 4.3.7. Mã/tệp là phần GitHub; phần giải thích và bằng chứng viết đúng người trong [bảng báo cáo](../../bao-cao/phan-cong-muc-luc.csv). Người làm màn hình con có thể chỉ cung cấp đầu vào cho người viết chính.

**Đầu vào cần phối hợp:** payments. Đây là phụ thuộc nghiệp vụ cần bàn giao theo mốc, không phải xác nhận các module đã gọi nhau hoàn chỉnh.

| Tệp | Người phụ trách | Trách nhiệm | Trạng thái |
| --- | --- | --- | --- |
| [js/payment-result/result.js](../../../js/payment-result/result.js) | Vũ Huy | xác minh Return qua `GET /api/payments/vnpay/return`, hiển thị đang xác minh/thành công/thất bại/hủy/hết hạn/cần đối soát/hoàn tiền (kết hợp trạng thái đơn) với nhóm nút theo quy định 10; thanh toán lại cùng đơn (khóa nút, gọi `requestVnpayUrl`); sau khi paid: tải thành phẩm qua API Vanh/Yến (kiểm tra HEAD, chưa sẵn sàng hiện "Đang chuẩn bị ảnh thành phẩm") và Tạo trang kỷ niệm cho dòng SP7 (`memory-edit.html?order_item_id=`); không tự ghi đã thu, không suy từ URL | `implemented_frontend_unverified_sql` |
| [js/payment-result/index.js](../../../js/payment-result/index.js) | Vũ Huy | Điểm nối các phần payment-result | `adapter` |
| [css/payment-result.css](../../../css/payment-result.css) | Vũ Huy | Giao diện khối kết quả thanh toán (giảm chuyển động khi người dùng yêu cầu) | `implemented_frontend` |
| [js/pages/payment-result.js](../../../js/pages/payment-result.js) | Vũ Huy | Điểm vào trang payment-result | `adapter_not_mounted` |

## Cách làm đúng phạm vi

1. Nhận đặc tả/dữ liệu từ giai đoạn trước; mở đúng tệp tại bảng trên.
2. Chỉ đặt xử lý thuộc trách nhiệm tệp; điểm nối chỉ import/export, không dồn nghiệp vụ trở lại.
3. Nếu đổi đầu vào/đầu ra, cập nhật người gọi, đặc tả và test cùng PR.
4. Ghi lỗi theo đường dẫn, hàm, dữ liệu và bước tái hiện; khi sửa kiểm tra phần này và điểm nối liên quan.
5. Đối chiếu báo cáo: nêu file/lớp, luồng dữ liệu, xử lý và kết quả thật; không chỉ chèn link repository.

**Điều chỉnh GĐ3 (leader):** không tạo `payment-result.html` riêng. Khối kết quả gắn vào [order-result.html](../../../order-result.html) của Quyên bằng `mountPaymentResult(container, location)`; hướng dẫn tích hợp tại [bàn giao GĐ3](../../api/payments-shipping-gd3-handoff.md). `js/pages/payment-result.js` giữ là điểm vào cũ, chưa gắn trang.

HTML/CSS Vũ Huy phụ trách tại [bảng đường dẫn giao diện](../../website-refinement.md). Giữ các điểm vào JS hiện có; file chưa có được tạo khi triển khai chức năng tương ứng, không tạo bản rỗng hoặc đánh dấu Đạt.
