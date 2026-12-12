# GĐ3 — Đơn hàng trong tài khoản Customer

- Công cụ: OpenAI Codex.
- Yêu cầu: danh sách/chi tiết theo ảnh mẫu, API nhóm và các trạng thái hiện hành; trang đánh giá để trống.
- AI hỗ trợ component trong js/order-history, tích hợp sidebar/header, bố cục responsive, ca thử trạng thái/lỗi/đổi phiên, tài liệu đầu vào cần phối hợp.
- Đã kiểm chứng: 4 ca riêng đạt; toàn bộ npm test có 383 đạt, 0 lỗi, 4 bỏ qua và 2 TODO; integrity/check/build đạt. Edge với API mô phỏng tại 1366/768/390 px không tràn ngang. SQL local trả danh sách trống 200 và đơn không tồn tại 404. Bằng chứng tại docs/kiem-thu/bang-chung/account-orders-2026-12-12.json.
- Giới hạn: API local chưa trả cờ đánh giá theo dòng. Hoàn thành đơn cần điểm nối trạng thái với vận chuyển do chủ module xử lý; không ghi completed từ giao diện.
