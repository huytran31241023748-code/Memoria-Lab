# Claude Code

Nguồn chính thức: https://code.claude.com/docs/en/skills

1. Từ gốc Memoria Lab, chạy `node docs/ai-development-skills/scripts/verify-installation.cjs --sync` rồi mở Claude Code.
2. Claude Code đọc bản `CLAUDE.md` local, tạo từ [mẫu hướng dẫn Claude](../context/CLAUDE.md) khi chưa có tệp riêng. Project skills nằm tại `.claude/skills/<name>/SKILL.md`.
3. Kiểm tra menu `/`, tìm các tên `brainstorming`, `writing-plans` hoặc `systematic-debugging`; yêu cầu một lần đọc và nêu đường dẫn.
4. Nếu có Superpowers plugin toàn máy, chọn một nguồn cho phiên này để tránh trùng skill. Không thay quyền hoặc tắt chính sách quản trị để ép nạp.

Đây là repository skill install, không có SessionStart hook/plugin bootstrap hay marketplace install. Upstream viết `superpowers:<name>` thì dùng tên native tương ứng trong menu nếu phiên không có plugin namespace. Claude web/Cowork hoặc phiên cloud có thể có cơ chế skill khác; không khẳng định chỉ dán URL GitHub là đã cài vào tài khoản.
