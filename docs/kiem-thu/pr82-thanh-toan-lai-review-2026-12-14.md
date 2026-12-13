# PR82 — giữ điều kiện thanh toán lại sau khi thêm nonce

Ngày đối chiếu: 14/12/2026 (giờ Việt Nam). Nguồn PR82: ebf2a39d69cb6f85d89914ada61ed576070891c7. Sửa bởi trợ lý theo yêu cầu Huy; giữ lịch sử tác giả và nhánh hiện có.

## Lỗi và thay đổi

PR82 thêm nonce ngẫu nhiên vào txn_ref nhưng làm mất kiểm tra cancel_reason của PR76. Test hồi quy đã tái hiện Missing expected rejection: đơn awaiting_payment/unpaid có yêu cầu hủy vẫn tạo link thanh toán.

Khôi phục CANCEL_REQUEST_PENDING (409) trước kiểm tra hạn đơn và trước khi tạo hoặc dùng lại lần thử pending. Không đổi chữ ký, IPN, số tiền, thời hạn hoặc mã giao dịch đã lưu.

## Kiểm thử

- Trước sửa: test hồi quy thất bại đúng vì thiếu từ chối.
- Sau sửa: 57/57 ca trong payments-vnpay.test.js và payments-vnpay-flow-contract.test.js đạt, không skip/TODO. Test mới kiểm tra cả không tạo lần thử mới và không trả lại link pending khi có yêu cầu hủy.
- Kiểm thử dùng fake store/mock; không gọi Azure hay giao dịch VNPay thực tế.

## Đối chiếu phần VNPay của PR68

Ba test thanh toán lại của PR68 (20b167fd158809b02d193c09ca4603fcd23c880a) đã có trong PR82: thử lại sau thất bại giữ nguyên order_id và số tiền backend; URL pending được dùng lại; chặn needs_review và đơn đã hủy. Assertion txn_ref đã thích ứng định dạng nonce. Giữ nguyên, không chép thêm test trùng hoặc ghi đè file bằng bản PR68.

Phần gắn Payment/Shipping vào admin.html và test mount thuộc PR80, chưa cập nhật trong lượt sửa PR82. Không đóng PR68, không merge các PR trong lượt này.

## Triển khai

Không thêm migration hoặc biến môi trường. File 011-payment-shipping-admin-verify.sql trong PR chỉ là verify, không phải migration cần chạy lại. Nonce giảm nguy cơ trùng txn_ref giữa database dùng chung Merchant; không phải tiền tố phân loại Sandbox/Production và không thay đăng ký IPN. Chưa nghiệm thu giao dịch Sandbox thật.
