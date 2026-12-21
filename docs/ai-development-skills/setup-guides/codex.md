# Codex

Nguồn chính thức: https://developers.openai.com/codex/skills (có thể chuyển tới ChatGPT Learn). Codex quét `.agents/skills` từ thư mục làm việc lên root repository; name/description giúp chọn skill, không có nghĩa mọi body được nạp từ đầu.

1. Mở Memoria Lab và chạy `node docs/ai-development-skills/scripts/verify-installation.cjs --sync` nếu cần Codex tự nhận diện các skill.
2. Đọc `AGENTS.md` và `docs/ai-development-skills/PROJECT-INTEGRATION.md`.
3. Xem `/skills` hoặc bộ chọn `$` trong CLI/IDE; tìm `systematic-debugging`, `writing-plans`, `verification-before-completion`.
4. Yêu cầu đọc một skill và nêu đường dẫn thực tế trước khi giao task code.

Nếu danh sách chưa cập nhật, refresh/mở phiên mới theo giao diện đang dùng. Trong ChatGPT web, standalone repo skills không tự thành plugin tài khoản; yêu cầu agent có quyền đọc repo mở đúng file nếu chưa có native discovery.

Không sửa `~/.codex/config.toml` hoặc bật multi-agent chỉ để cài bộ này. Nếu môi trường không cho nhiều agent hoặc người dùng chưa giao, dùng `executing-plans` trong phiên hiện tại. Các reference upstream không được dùng để giả lập tên công cụ/model không có.
