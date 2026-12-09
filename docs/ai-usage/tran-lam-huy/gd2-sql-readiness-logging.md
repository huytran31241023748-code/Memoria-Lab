# Khai báo AI — Trần Lâm Huy

- Ngày 09/12/2026; công cụ ChatGPT/Codex.
- Nhiệm vụ: bổ sung log chẩn đoán khi GET /api/ready báo DB_UNAVAILABLE trên Vercel.
- Thay đổi: health.service.js ghi SQL_READINESS_FAILED gồm danh sách mã lỗi cho phép, số lỗi SQL, phân loại và requestId do server sinh; controller truyền requestId. Không ghi message/stack, cấu hình hoặc secret. Phản hồi công khai giữ nguyên.
- Kiểm thử: 119/119 ca đạt; có ca số lỗi firewall lồng trong ELOGIN, lỗi môi trường/timeout/login/database, không lộ secret, giữ phản hồi chung và không log khi thành công. npm run check và build đạt.
- Giới hạn: chưa triển khai Production và chưa xác định nguyên nhân Azure thực tế. Trưởng nhóm tự merge. Không sửa firewall, mật khẩu hoặc database.

## Cách kiểm tra sau khi merge

Đợi Vercel Production Ready, mở /api/ready một lần. Nếu vẫn 503, vào Runtime Logs và tìm SQL_READINESS_FAILED (hoặc requestId trong phản hồi JSON). Đọc category, codes và sqlNumbers; không cần công khai thông tin đăng nhập. azure_network_access cần kiểm tra Azure Networking; login_or_database_access cần kiểm tra tài khoản/quyền; connection_timeout chưa đủ kết luận firewall. Log không có mã cụ thể sẽ ghi unknown, không đoán nguyên nhân.

## Bổ sung chẩn đoán ngày 09/12/2026

Theo yêu cầu trưởng nhóm, cập nhật trực tiếp main. Đọc lỗi lồng cause/originalError/info/errors/precedingErrors có giới hạn và chống vòng; nhận diện mẫu thông báo Azure khi driver không giữ số lỗi. Log chỉ ghi phân loại cố định và blockedClientIp khi khớp đúng mẫu firewall Azure với IPv4 hợp lệ; không ghi message, tên server/user/database, secret hoặc stack. login_rejected xác nhận bị từ chối đăng nhập, không khẳng định sai mật khẩu; lỗi không đủ thông tin giữ login_or_database_access.

Kiểm tra: 122/122 test đạt; npm run check, npm run build và git diff --check đạt. Có ca ELOGIN chỉ có message firewall, lỗi AggregateError lồng/vòng, IP sai và chuỗi chứa secret. Chưa kiểm tra kết nối Azure thực tế; bản sửa không tự cấp IP hoặc đổi firewall.

Sau Production Ready, gọi /api/ready một lần và đọc SQL_READINESS_FAILED trong Vercel Runtime Logs. Nếu azure_network_access có blockedClientIp, đó chỉ là IP bị Azure từ chối tại lượt gọi này; không mặc định IP cố định cho mọi instance Vercel.
