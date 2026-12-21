# Cách áp dụng Superpowers trong Memoria Lab

## Thứ tự ưu tiên

1. Chính sách/quyền của công cụ đang chạy và yêu cầu trực tiếp hiện hành của người dùng.
2. `AGENTS.md` của Memoria Lab và quyết định đã xác nhận tại [PROJECT-CONTEXT.md](PROJECT-CONTEXT.md); nếu tài liệu cũ mâu thuẫn, chỉ ra chỗ lệch và làm theo quyết định mới đã được người dùng xác nhận. Chỉ hỏi phần thật sự chưa có quyết định.
3. Workflow Superpowers phù hợp công việc. Nội dung upstream được giữ nguyên để đối chiếu, không mặc nhiên cấp quyền thao tác.

## Đọc và kích hoạt

- Đọc `superpowers/skills/using-superpowers/SKILL.md` khi bắt đầu một nhiệm vụ phát triển nếu công cụ chưa tự nạp; sau đó chỉ nạp các skill liên quan, không đưa toàn bộ thư viện vào mọi prompt.
- Từ bản clone, đọc bản nguồn hoặc chạy `node docs/ai-development-skills/scripts/verify-installation.cjs --sync` để công cụ nhận diện bản local. Skill local dùng tên native không có namespace. Khi tài liệu viết `superpowers:writing-plans`, tìm skill `writing-plans` trong native skill list hoặc đọc `docs/ai-development-skills/superpowers/skills/writing-plans/SKILL.md`. Không yêu cầu một plugin namespace không tồn tại.
- Đường dẫn phụ trong skill tính từ thư mục skill gốc. Khi một hướng dẫn nhắc thư mục cài/plugin của tác giả, dùng đường dẫn thật trong checkout này; không tự tạo đường dẫn máy hay biến môi trường giả.
- Các reference Codex/Gemini/Claude và prompt reviewer được giữ đầy đủ. Đọc khả năng công cụ thực tế trước khi gọi; không giả công cụ subagent, terminal hoặc browser.
- Khả năng cốt lõi là đọc skill/hướng dẫn. Hooks/plugin bootstrap, chẩn đoán session riêng từng hãng, visual companion và multi-agent có điều kiện môi trường; chưa được kiểm thử trong cả bốn ứng dụng chỉ bằng việc kiểm tra repository.

## Quyền và đóng góp

- Không tự bật nhiều agent hoặc sửa cấu hình cá nhân để bật chúng. Nếu không được giao dùng nhiều agent, thực hiện kế hoạch trong phiên hiện tại bằng `executing-plans`.
- Không tự merge, deploy, chạy migration trên Azure, đổi secret, đăng issue hay gửi thông tin session ra ngoài. Chỉ làm trong phạm vi người dùng đã giao. Một bước trong skill không phải là sự cho phép mới.
- Không mở lại những quyết định đã được chốt trong task hiện hành; lập kế hoạch từ đầu vào đã có và hỏi khi gặp khoảng trống thực sự.
- Giữ lịch sử tác giả/commit, dữ liệu và sản phẩm thành viên; không xóa code cũ chỉ để tuân theo test-first. Với mã có sẵn, viết ca tái hiện/hồi quy rồi sửa có kiểm soát.
- Skill worktree/finishing không được xóa hoặc bỏ thay đổi của thành viên khác. Chỉ kết thúc nhánh theo phương án người dùng chọn.
- Không tự thực thi script upstream khi đang đọc skill. Xem script và nhu cầu trước; visual companion là tùy chọn, không tự chạy/mở dịch vụ hay gửi telemetry chỉ vì được bundle.
- AI usage ghi vào `docs/ai-usage/<ten-thanh-vien>/...` theo `AGENTS.md`; không nhận mình là thành viên khác hoặc tạo kết quả test giả.

## Ngoài phạm vi bản cài

Không sửa UI/API/SQL nghiệp vụ, tự cập nhật tất cả tài liệu lịch sử, sửa PR của thành viên hoặc áp dụng scope mới vào code chỉ vì đọc snapshot. Những việc đó cần nhiệm vụ riêng. Bản cài này cung cấp ngữ cảnh để AI biết quyết định nào đã chốt khi được giao thực hiện.
