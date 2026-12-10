# GĐ3 — Bộ AI Development Skills

- Công cụ: Codex trong ChatGPT Work, GitHub connector; tham khảo obra/superpowers và tài liệu chính thức Codex/Claude/Gemini/Copilot.
- Yêu cầu của Huy: đưa bộ skill vào `ai-development-skills/` trong Memoria-Lab, cấu hình nhận diện cho bốn công cụ, đưa lên nhánh để xem trước.
- AI hỗ trợ: nhập nguyên bản 15 skill Superpowers 7.0.2 từ commit `22f0b463e7a5e579904dd6211a520321035526f7`, giữ MIT/provenance/hash; tạo native copies, hướng dẫn tiếng Việt, context đã chốt và kiểm tra integrity. Giữ quy tắc dự án, không sửa nghiệp vụ website hoặc SQL.
- Kiểm chứng ngày 10/12/2026: integrity nguồn/hai native copies đạt; thay thử một file nguồn và một bản nhận diện đều bị kiểm tra từ chối rồi đã khôi phục. `npm run check` đạt; `npm run build` xuất 240 file có SHA-256 giống hệt bản trước thay đổi. HTTP trang chủ 200 và sáu đường dẫn công cụ/tài liệu 404. `npm test`: 204 ca, 203 đạt, 1 SQL integration bỏ qua, 0 lỗi.
- Giới hạn: chưa mở từng ứng dụng AI để xác minh native activation; không cài plugin cá nhân/hooks, không bật multi-agent, không deploy/merge hoặc chạy migration. Snapshot scope không phải báo cáo tính năng đã xong. Whitespace upstream giữ nguyên để đối chiếu byte; phần tài liệu/mã do nhóm bổ sung đã kiểm tra diff.
