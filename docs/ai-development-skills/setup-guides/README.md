# Cấu hình và kiểm tra theo công cụ

| Công cụ | Native skill directory trong repo | Hướng dẫn |
| --- | --- | --- |
| Codex CLI/IDE/App có repository skills | `.agents/skills/` | [Codex](codex.md) |
| Claude Code | `.claude/skills/` | [Claude](claude.md) |
| Gemini CLI | `.agents/skills/` — workspace alias | [Gemini](gemini.md) |
| GitHub Copilot hỗ trợ Agent Skills | `.agents/skills/`; tùy surface/phiên bản | [Copilot](copilot.md) |

Clone/checkout đúng nhánh rồi mở repo làm workspace. Không cần cài bốn bộ vào một công cụ. Nếu bạn đã có Superpowers plugin cá nhân, tránh bật hai bản cùng lúc gây trùng tên; chọn một nguồn cho phiên thử và giữ quyền hiện có.

Chatbot thông thường không có filesystem/native skill discovery chỉ có thể đọc file nếu được cấp công cụ/quyền và URL đúng nhánh. Không coi việc mở repo là chứng minh mọi skill đã được nạp. Bản cài đã được kiểm tra cấu trúc/hash/build; việc từng ứng dụng phát hiện skill cần xác minh trong ứng dụng đó.
