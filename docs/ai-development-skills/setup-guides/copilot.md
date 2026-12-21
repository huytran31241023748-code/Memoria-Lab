# GitHub Copilot

Nguồn chính thức:

- https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-skills
- https://code.visualstudio.com/docs/agents/reference/agent-skills-reference

Các phiên bản/surface hỗ trợ Agent Skills nhận skill từ `.agents/skills/`; Copilot CLI còn hỗ trợ các đường dẫn khác. Bộ này chỉ cần một nguồn native phù hợp, không tạo thêm `.github/skills/` trùng nội dung.

1. Chạy `node docs/ai-development-skills/scripts/verify-installation.cjs --sync` khi cần tự nhận diện trong VS Code hoặc Copilot CLI. Trên môi trường chỉ đọc GitHub, dùng bản nguồn trong repo theo bước 3.
2. Đọc `.github/copilot-instructions.md`, rồi quy tắc nhóm và skill liên quan. Kiểm tra phần quản lý/diagnostics skills của phiên đang dùng và yêu cầu nêu đường dẫn skill thực tế.
3. Nếu surface/phiên bản không hỗ trợ discovery, yêu cầu đọc `docs/ai-development-skills/superpowers/skills/<name>/SKILL.md` thủ công. Không cần giả việc native activation đã thành công.
4. Không suy ra quyền thực thi từ frontmatter. Hệ thống quyền của Copilot và ủy quyền người dùng vẫn quyết định thao tác.

Không cài extension Copilot, mua gói hoặc thay account settings trong task này. GitHub chỉ hiển thị repository không tự chạy toàn bộ skill hay sửa code.
