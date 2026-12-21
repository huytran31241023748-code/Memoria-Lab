# AI Development Skills — Memoria Lab

Bộ skill AI dùng chung cho phát triển Memoria Lab. Nguồn chính dễ tìm nằm tại [superpowers/skills](superpowers/skills); không nằm trong mã chạy website.

## Bộ skill trong repository

- 15 skill từ [obra/superpowers](https://github.com/obra/superpowers), phiên bản 7.0.2, commit `22f0b463e7a5e579904dd6211a520321035526f7`.
- Toàn bộ tài nguyên đi cùng từng skill, README gốc và [giấy phép MIT](superpowers/LICENSE).
- Repo theo dõi một bản nguồn. Lệnh đồng bộ tạo bản nhận diện local tại `.agents/skills/` cho Codex, Gemini CLI và Copilot, cùng `.claude/skills/` cho Claude Code. Các bản local được Git bỏ qua.
- [upstream.json](upstream.json) lưu nguồn, phiên bản và SHA-256 từng file; [script kiểm tra](scripts/verify-installation.cjs) bảo đảm bản gốc/bản nhận diện khớp nhau.
- Hướng dẫn từng công cụ ở [setup-guides](setup-guides/README.md). Mẫu ngữ cảnh của [Claude Code](context/CLAUDE.md) và [Gemini CLI](context/GEMINI.md) nằm trong cùng thư mục bộ skill.

Đây là **cài skill theo repository**, không phải cài plugin vào tài khoản hay máy của từng thành viên. Không tự bật hooks, multi-agent, quyền thực thi, plugin marketplace hoặc dịch vụ bên ngoài. Một số công cụ cần workspace trust/skill consent theo chính sách của chúng.

## Bắt đầu

1. Mở checkout Memoria Lab và đọc [AGENTS.md](../../AGENTS.md), [phạm vi hiện hành](../../REQUIREMENTS.md) và [hướng dẫn áp dụng](PROJECT-INTEGRATION.md).
2. Nếu công cụ cần tự nhận diện, chạy `node docs/ai-development-skills/scripts/verify-installation.cjs --sync` từ gốc. Lệnh cũng tạo `CLAUDE.md` và `GEMINI.md` local khi chưa có. Giữ tệp hướng dẫn riêng đã tồn tại.
3. Mở lại phiên AI hoặc làm mới danh sách skill. Xác nhận tên và đường dẫn skill đã nạp. Có thể đọc trực tiếp `superpowers/skills/` trên các công cụ dùng GitHub làm tài liệu tham chiếu.

Ví dụ prompt để kiểm tra khả năng đọc (không sửa code):

> Đọc AGENTS.md, docs/ai-development-skills/PROJECT-INTEGRATION.md và skill systematic-debugging trong repo này. Nêu đường dẫn thực tế và tóm tắt cách bạn sẽ điều tra lỗi upload. Chưa sửa code, chưa chạy migration và chưa đẩy commit.

## Chọn workflow

| Công việc | Skill |
| --- | --- |
| Làm rõ điểm chưa chốt | `brainstorming` |
| Chia nhiệm vụ theo file, API và test | `writing-plans` |
| Thực hiện kế hoạch trong phiên hiện tại | `executing-plans` |
| Tìm nguyên nhân lỗi | `systematic-debugging` |
| Viết test cho hành vi cần triển khai | `test-driven-development` |
| Review và xử lý phản hồi | `requesting-code-review`, `receiving-code-review` |
| Có bằng chứng trước khi báo xong | `verification-before-completion` |
| Worktree/hoàn thiện nhánh | `using-git-worktrees`, `finishing-a-development-branch` |

Các skill còn lại nằm đầy đủ trong thư viện. Skill dùng nhiều agent chỉ dùng khi người dùng giao hoặc cho phép rõ và môi trường hỗ trợ; không bật cấu hình máy chỉ vì đã đọc một skill.

## Kiểm tra và cập nhật

Từ thư mục gốc repository:

```sh
node docs/ai-development-skills/scripts/verify-installation.cjs
npm run check
npm run build
npm test
```

`npm run check` kiểm tra bản nguồn và đối chiếu bản nhận diện nếu bản đó đã được tạo. Dùng `node docs/ai-development-skills/scripts/verify-installation.cjs --check-native` để xác nhận đủ cả hai bản local. GitHub Actions dùng bản nguồn từ checkout sạch.

Khi cập nhật upstream, chọn đúng commit đã review, xác nhận giấy phép rồi cập nhật snapshot và mã đối chiếu trong `upstream.json`. Thành viên cập nhật bản local khi cần:

```sh
node docs/ai-development-skills/scripts/verify-installation.cjs --sync
node docs/ai-development-skills/scripts/verify-installation.cjs
```

Lệnh `--sync` chỉ chép snapshot đã được manifest xác minh sang các bản nhận diện; không tải internet, sửa website hoặc chạy SQL. Không sửa tay bản `.agents/skills`/`.claude/skills` mà quên nguồn gốc. Skill riêng của dự án phải dùng tên khác để không trùng tên upstream.

## Ảnh hưởng tới website

Build chỉ xuất HTML gốc và `css/js/images/assets`; backend chỉ phục vụ danh sách trang/tài nguyên được cho phép. Thư mục bộ skill, `.agents`, `.claude` và tài liệu AI không thuộc tài nguyên frontend. Không import bộ skill vào JS website hoặc thêm script của nó vào lệnh start/build.

Skill có thể hướng dẫn AI sửa code hoặc chạy lệnh trong một nhiệm vụ sau này; đó là hành động riêng, phải theo phạm vi được giao. Cài skill không chứng minh mọi agent đã kích hoạt, không thay thế test chức năng thật và không đổi quyền SQL/deploy của nhóm.
