# GĐ3 — Trạng thái đơn trong quản trị

- Công cụ: Codex. Hỗ trợ thêm API chuyển trạng thái và kiểm thử quyền/điều kiện theo yêu cầu; giao diện Admin do thành viên phụ trách tích hợp.
- Kiểm thử giả lập và service trên SQL Server riêng `MemoriaLab_AddressTest` (dữ liệu thử đã hoàn tác): luồng ba bước và Customer đọc lại đạt. Bộ thử nền đạt 21/22; một ca giỏ chưa có ảnh lỗi CHECK vì thiếu migration 009. Chưa nghiệm thu HTTP, Azure hoặc VNPay Sandbox. Quyên và Vũ Huy cần review hợp đồng đơn hàng/vận chuyển trước tích hợp.
- Bổ sung luồng tài khoản thanh toán lại và yêu cầu hủy, API Admin duyệt: Codex hỗ trợ code, kiểm thử giả lập và hai ca SQL riêng hoàn tác (unpaid/paid). Bộ thử nền 22/23, cùng lỗi migration 009. Chưa kiểm thử VNPay Sandbox hoặc Azure đầu-cuối; cần Quyên, Vũ Huy review và Cường nối giao diện duyệt.
- Theo quyết định sau đó của người dùng, đổi luồng đơn chưa trả sang khách xác nhận hủy ngay; đơn đã trả vẫn yêu cầu Admin duyệt. Đã thử hai ca này trên SQL riêng bằng giao dịch hoàn tác; bộ thử nền 22/23, một ca giỏ thiếu migration 009. Callback VNPay đến sau hủy theo luồng đối soát hiện có; cần nhóm đối chiếu quy ước chung cũ.

## Review PR #76 ngày 13/12

AI hỗ trợ ghép main, kiểm tra bản in QR của đúng dòng SP7, bổ sung xử lý từ chối yêu cầu hủy và nối popup hủy với module thao tác của PR #75. Bằng chứng HTTP, DOM và SQL Server riêng được ghi trong [kiểm thử PR #76](../../kiem-thu/pr76-order-review-2026-12-13.md). Chưa kiểm thử Azure, R2 hoặc VNPay Sandbox trong lượt sửa này.
