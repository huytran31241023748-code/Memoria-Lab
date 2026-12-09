# Khai báo sử dụng AI — Trần Lâm Huy

- Ngày: 09/12/2026; ChatGPT/Codex.
- Phạm vi được giao: chuẩn bị tự động ghép Render Preview và Vercel Preview, không tác động main/Production hoặc database chung.
- AI hỗ trợ: workflow GitHub Actions tắt mặc định; script kiểm tra App/PR/SHA/URL và deploy Vercel preview; unit test và hướng dẫn cấu hình một lần.
- Không thay code nghiệp vụ, vercel.json gốc, package.json, SQL hoặc root AI_USAGE_LOG.md. Không cấp credential/quyền mới hoặc tự merge.
- Kiểm tra local: 5 nhóm unit test đạt; kiểm tra cú pháp Node, YAML, npm run check, npm run build và git diff --check đạt. Mã PR không được chạy trên runner giữ token.
- Giới hạn: chưa tạo database/project preview tách riêng, chưa thêm token, chưa xác minh payload Render thật và chưa deploy thử end-to-end. Không khai báo automation đã hoạt động thực tế. Trưởng nhóm tiếp nhận/review và chỉ bật sau khi đáp ứng hướng dẫn.

## Bổ sung bộ chọn cấu hình Render Preview — 09/12/2026

- Theo yêu cầu tiếp tục sửa của Huy: thêm preview-env.js và nối tại readConfig; không thay nghiệp vụ/API/schema. Chỉ IS_PULL_REQUEST=true chọn PREVIEW_SQL_*; thiếu hoặc dùng trùng database/tài khoản chính bị chặn. Local và dịch vụ chính giữ cách đọc SQL_*.
- Bổ sung 5 nhóm kiểm thử cấu hình; 10 kiểm thử preview và 3 kiểm thử config cũ đạt tại local. Không chạy SQL hoặc gọi dịch vụ ngoài trong các bài này.
- Sửa hướng dẫn sai về “Preview Environment Variables”: cấu hình biến có tiền tố một lần tại dịch vụ gốc, không có ô riêng cho Service Previews. Nhánh thành viên cần nhận bộ chọn mới trước khi tạo preview.
- Giới hạn: bộ chọn chống kết nối nhầm, không che secret SQL_*/email/payment khỏi code PR do Render sao chép môi trường. Muốn cách ly secret phải dùng dịch vụ gốc thử riêng. Chưa nghiệm thu kết nối thử thực tế, chưa bật cờ, không merge/main hoặc chạy migration.
