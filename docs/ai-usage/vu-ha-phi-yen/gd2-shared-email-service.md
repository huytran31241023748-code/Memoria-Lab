# AI Usage Log — Dịch vụ email dùng chung

## 09/12/2026: Xây dựng và bàn giao dịch vụ email dùng chung — Giai đoạn 2 — Copilot, ChatGPT và Codex

- **Task:** Hỗ trợ hoàn thiện cấu hình và dịch vụ gửi email dùng chung bằng Brevo, kiểm tra thay đổi và chuẩn bị bàn giao cho Quang.
- **Phạm vi hỗ trợ:** Rà soát `backend/src/config/email.js`, `backend/src/services/email.service.js`, `backend/scripts/test-email.js`, cấu hình mẫu môi trường và dependency liên quan. Hỗ trợ diễn giải cách cấu hình, cách kiểm tra; không ghi secret vào repository.
- **Kết quả:** Các thay đổi được ghi nhận trong commit `6a98f26` (dịch vụ email) và `6145eab` (bổ sung cấu hình). Bản ghi này mô tả hỗ trợ AI, không thay cho việc thành viên tự đọc, kiểm tra và chịu trách nhiệm với mã trước khi bàn giao.
- **Kiểm chứng/giới hạn:** Không tự khẳng định email đã gửi thành công tới người nhận thật nếu chưa có bằng chứng chạy với cấu hình hợp lệ. Không ghi lại API key hoặc thông tin tài khoản Brevo. Người nhận cần cấu hình biến môi trường theo `.env.example` và kiểm tra trong môi trường được phép.
- **Bàn giao:** Quang; sản phẩm mã nguồn trên GitHub, thuộc luồng GĐ2. Phần trình bày trong báo cáo cần được viết/đối chiếu riêng theo phân công, không dùng log này thay nội dung báo cáo.
