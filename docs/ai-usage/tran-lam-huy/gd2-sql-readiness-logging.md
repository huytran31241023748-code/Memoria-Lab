# Khai báo AI — Trần Lâm Huy

- Ngày 09/12/2026; công cụ ChatGPT/Codex.
- Nhiệm vụ: bổ sung log chẩn đoán khi GET /api/ready báo DB_UNAVAILABLE trên Vercel.
- Thay đổi: health.service.js ghi SQL_READINESS_FAILED gồm danh sách mã lỗi cho phép, số lỗi SQL, phân loại và requestId do server sinh; controller truyền requestId. Không ghi message/stack, cấu hình hoặc secret. Phản hồi công khai giữ nguyên.
- Kiểm thử: 119/119 ca đạt; có ca số lỗi firewall lồng trong ELOGIN, lỗi môi trường/timeout/login/database, không lộ secret, giữ phản hồi chung và không log khi thành công. npm run check và build đạt.
- Giới hạn: chưa triển khai Production và chưa xác định nguyên nhân Azure thực tế. Trưởng nhóm tự merge. Không sửa firewall, mật khẩu hoặc database.

## Cách kiểm tra sau khi merge

Đợi Vercel Production Ready, mở /api/ready một lần. Nếu vẫn 503, vào Runtime Logs và tìm SQL_READINESS_FAILED (hoặc requestId trong phản hồi JSON). Đọc category, codes và sqlNumbers; không cần công khai thông tin đăng nhập. azure_network_access cần kiểm tra Azure Networking; login_or_database_access cần kiểm tra tài khoản/quyền; connection_timeout chưa đủ kết luận firewall. Log không có mã cụ thể sẽ ghi unknown, không đoán nguyên nhân.
