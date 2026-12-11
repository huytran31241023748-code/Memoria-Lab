# Nhật ký sử dụng AI — Giỏ hàng theo tài khoản

Người phụ trách: Nguyễn Ngọc Thuý Quyên. Giai đoạn: 2. Ngày thực hiện: 09/12/2026.

## Lần 1 — Viết service, validator, model giỏ hàng và kiểm thử

- Công cụ AI: Claude (Anthropic).
- Yêu cầu: viết phần đọc, thêm, sửa số lượng, xóa giỏ theo tài khoản dựa trên đặc tả giỏ GĐ1, bảng QUY ƯỚC CHUNG và baseline SQL 09/12; không sửa route/controller, không sửa module của thành viên khác, không đổi schema.
- Nguồn: docs/giai-doan-1/quyen-gio-hang-don-hang.md mục 1 và 3; backend/database/create-tables.sql, seed.sql; tab GĐ2 và QUY ƯỚC CHUNG trong Doc nhóm.
- AI hỗ trợ: viết validator, service, model SQL tham số hóa; khóa nhận diện dòng bằng hash lựa chọn và ghi chú; hàm tính tiền dòng dùng chung tại orders/pricing.service.js; bộ kiểm thử giả lập và script kiểm thử trên SQL Server máy cá nhân.
- Tệp bị tác động: backend/src/validators/cart/items.validator.js, read.validator.js; backend/src/services/cart/items.service.js, read.service.js; backend/src/services/orders/pricing.service.js; backend/src/models/cart/cart.model.js, cart-item.model.js; backend/tests/cart.test.js; backend/scripts/test-cart-local.js; file khai báo này.
- Phần kiểm tra/chỉnh sửa: đối chiếu tên bảng/cột với create-tables.sql; kiểm tra quy tắc tách dòng, phụ thu SP5/SP8, combo 2 thành phần, SP7 cần trang kỷ niệm, chặn thao tác trên giỏ của tài khoản khác; bỏ trần số lượng 10 theo baseline 09/12.
- Kết quả: npm test đạt 137/137 (21 ca giỏ hàng giả lập); script kiểm thử trên SQL Server local (Docker, database MemoriaLab_Local) đạt 19/19, dữ liệu thử được rollback. Chưa kiểm thử qua đăng nhập thật vì PR #23 chưa merge; chưa chạy trên Azure; trang cart.html chưa nối API. Huy kiểm tra Pull Request và tự merge.
