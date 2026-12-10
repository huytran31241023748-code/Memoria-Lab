# AI Development Skills — Memoria Lab

Bộ skill AI dùng chung cho phát triển Memoria Lab. Nguồn chính dễ tìm nằm tại [superpowers/skills](superpowers/skills); không nằm trong mã chạy website.

## Đã cài trong nhánh này

- 15 skill từ [obra/superpowers](https://github.com/obra/superpowers), phiên bản 7.0.2, commit `22f0b463e7a5e579904dd6211a520321035526f7`.
- Toàn bộ tài nguyên đi cùng từng skill, README gốc và [giấy phép MIT](superpowers/LICENSE).
- File thông thường tại `.agents/skills/` cho Codex, Gemini CLI và Copilot; `.claude/skills/` cho Claude Code. Không cần symlink, clone repo phụ hoặc cài dependency để đọc skill.
- [upstream.json](upstream.json) lưu nguồn, phiên bản và SHA-256 từng file; [script kiểm tra](scripts/verify-installation.cjs) bảo đảm bản gốc/bản nhận diện khớp nhau.
- Hướng dẫn từng công cụ tại [setup-guides](setup-guides/README.md).

Đây là **cài skill theo repository**, không phải cài plugin vào tài khoản hay máy của từng thành viên. Không tự bật hooks, multi-agent, quyền thực thi, plugin marketplace hoặc dịch vụ bên ngoài. Một số công cụ cần workspace trust/skill consent theo chính sách của chúng.

## Bắt đầu

1. Clone hoặc checkout đúng nhánh chứa bộ này, mở Memoria-Lab làm workspace.
2. Đọc [AGENTS.md](../AGENTS.md), [phạm vi hiện hành đã xác nhận](PROJECT-CONTEXT.md) và [hướng dẫn áp dụng](PROJECT-INTEGRATION.md).
3. Mở phiên AI mới hoặc refresh danh sách skill theo công cụ; làm theo hướng dẫn kiểm tra riêng bên dưới.
4. Yêu cầu AI nêu đúng đường dẫn skill nó đã đọc. Chỉ có link GitHub không bảo đảm chatbot đã đọc repository hoặc có native skill discovery.

Ví dụ prompt để kiểm tra khả năng đọc (không sửa code):

> Đọc AGENTS.md, ai-development-skills/PROJECT-INTEGRATION.md và skill systematic-debugging trong repo này. Nêu đường dẫn thực tế và tóm tắt cách bạn sẽ điều tra lỗi upload. Chưa sửa code, chưa chạy migration và chưa đẩy commit.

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
node ai-development-skills/scripts/verify-installation.cjs
npm run check
npm run build
npm test
```

`npm run check` tiếp tục kiểm tra mã/tài liệu do nhóm viết và gọi kiểm tra integrity riêng cho phần upstream. Không kiểm các đường dẫn minh họa trong tài liệu bên thứ ba như thể chúng là link tài liệu của Memoria Lab.

Khi chủ động cập nhật upstream: lấy đúng commit đã review, thay snapshot nguồn và cập nhật provenance/hash trong `upstream.json`, kiểm diff/license; sau đó đồng bộ hai bản nhận diện:

```sh
node ai-development-skills/scripts/verify-installation.cjs --sync
node ai-development-skills/scripts/verify-installation.cjs
```

Lệnh `--sync` chỉ chép snapshot đã được manifest xác minh sang các bản nhận diện; không tải internet, sửa website hoặc chạy SQL. Không sửa tay bản `.agents/skills`/`.claude/skills` mà quên nguồn gốc. Skill riêng của dự án phải dùng tên khác để không trùng tên upstream.

## Ảnh hưởng tới website

Build chỉ xuất HTML gốc và `css/js/images/assets`; backend chỉ phục vụ danh sách trang/tài nguyên được cho phép. Thư mục bộ skill, `.agents`, `.claude` và tài liệu AI không thuộc tài nguyên frontend. Không import bộ skill vào JS website hoặc thêm script của nó vào lệnh start/build.

Skill có thể hướng dẫn AI sửa code hoặc chạy lệnh trong một nhiệm vụ sau này; đó là hành động riêng, phải theo phạm vi được giao. Cài skill không chứng minh mọi agent đã kích hoạt, không thay thế test chức năng thật và không đổi quyền SQL/deploy của nhóm.
