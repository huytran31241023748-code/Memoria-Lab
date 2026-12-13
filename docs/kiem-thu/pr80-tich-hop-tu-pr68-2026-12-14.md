# PR80 — chuyển phần tích hợp Admin còn thiếu từ PR68

Ngày 14/12/2026 (giờ Việt Nam). Theo yêu cầu Huy, trợ lý hoàn thiện trên nhánh PR80, giữ lịch sử/tác giả gốc và không merge hoặc đóng PR.

## Đối chiếu đủ 10 file của PR68

Nguồn: PR68 commit 20b167fd158809b02d193c09ca4603fcd23c880a.

| File của PR68 | Nơi giữ |
| --- | --- |
| admin.html | PR80 bổ sung đúng một CSS và hai script Payment/Shipping vào bản hiện hành. Không thay toàn file bằng bản cũ. |
| backend/tests/admin-payments-shipping-mount.test.js | Chuyển nguyên test của Vũ Huy sang PR80; kiểm tra cả shell và mở panel nhiều lần, không mount trùng. |
| backend/tests/admin-payments-shipping-ui.test.js | PR80 đã có toàn bộ test cũ và bổ sung ca GET tải lại lỗi. |
| backend/tests/payments-vnpay.test.js | Ba test thanh toán lại đã nằm ở PR82 và thích ứng nonce; không sao chép trùng. |
| css/admin-payments-shipping.css | PR80 đã giữ thay đổi của PR68. |
| docs/api/payments-shipping-integration-handoff.md | PR80 giữ bàn giao, bổ sung trạng thái đã chuyển điểm nối Admin. |
| docs/architecture/frontend-files.json | PR80 đã giữ khai báo module dùng chung và các phụ thuộc, bổ sung module phường/xã. |
| js/admin/payment-shipping-common.js | PR80 đã có, giống PR68. |
| js/admin/payments.js | PR80 đã có, giống PR68. |
| js/admin/shipping.js | Giữ bản PR80, có sửa thêm lỗi reload sau PATCH và giữ thông báo 401/403. |

## Hồi quy và giới hạn

Test mount từ PR68 đã chạy trước sửa: thiếu dòng CSS/script trong admin.html nên thất bại. Bổ sung ba dòng tích hợp rồi chạy lại test mount, UI Shipping/Payment, wards, shell và frontend. Kết quả ghi trong mô tả PR sau kiểm chứng.

Không thay mã VNPay hoặc cấu trúc SQL trong lượt này. Ba file migration 025 vốn có trong PR80 vẫn chưa được trợ lý chạy Azure; cần quản lý số migration chung để PR69 không dùng trùng. Không chạy seed thử, không đổi secret, không phát giao dịch hoặc tạo đơn thật.

Cần áp dụng 025 cấu trúc → seed → verify trước khi dùng API phường/xã trên môi trường chung. Checkout/sổ địa chỉ chưa được nối; Quyên/Quang nhận API và module theo shipping-wards-handoff.md. Việc mở được màn Admin không chứng minh dữ liệu Azure hoặc toàn bộ vận chuyển đã nghiệm thu.

## Kết quả xác minh lượt sửa

- 76/76 ca liên quan trên nhánh PR80 đạt (mount, Payment/Shipping UI, wards, shell và frontend).
- Ghép thử với main 84c4fe1aa56ef548da6690ce663b56e30f2176f8 đã merge PR82: không xung đột; 99/99 ca kết hợp Admin/wards/VNPay đạt, không skip/TODO.
- npm run check: đạt; npm run build: đạt; git diff --check: đạt. Đây là kiểm tra mã/build và test mock, không xác nhận Azure/VNPay thật.
