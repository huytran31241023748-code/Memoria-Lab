# GĐ3 — UI Quản lý người dùng

- Công cụ: Codex; using-superpowers, test-driven-development, verification-before-completion; tái sử dụng worktree thử PR67 riêng đã có.
- Yêu cầu: UI #users theo ảnh; xem/khóa/mở khóa có xác nhận; chỉ thống kê tổng thật, không thêm thao tác/API chưa hỗ trợ; giữ Đánh giá/SP7/sidebar và file local.
- AI hỗ trợ: panel/bootstrap Users, module/CSS/test liên quan; đọc hợp đồng PR67; tạo21tài khoản QA riêng trong DB thử hiện có và kiểm thử HTTP/Auth/SQL; chụp Chrome desktop/iPad/mobile giả lập.
- Kiểm chứng:14test UI Users;44test Users/Reviews/shell đạt trên nhánh chính;39test gồm nền Users PR67 đạt trong worktree.7nhóm local thật đạt: hai API, phân trang20+3/total23, xem nhanh/xác nhận/hủy/khóa/mở khóa, phiên cũ401 sau khóa và vẫn401 sau mở; phiên đăng nhập mới200. Chrome1440/1024/390px không tràn ngang, dialog và Escape đạt. Check/build/diff check đạt; bằng chứng tại docs/kiem-thu/bang-chung/admin-users/.
- Giới hạn: chưa thiết bị iPad/điện thoại thật, Node24/toàn suite/Azure/production. API chỉ phân trang/status; không tìm kiếm/lọc/sắp xếp/aggregate vai trò, tạo/sửa tài khoản hay mật khẩu. Backend PR67 ở worktree thử; không nhập vào nhánh chính. Không stage/commit/push/PR. Dữ liệu QA/secret ngoài Git, không đổi tài khoản Đánh giá cũ.
- Tiếp nối tìm kiếm: theo yêu cầu mới đã mở rộng phạm vi API Users, đưa riêng nền Users PR67 về nhánh chính và thêm q tham số hóa, total khớp/toàn hệ thống tách biệt (total_all), UI debounce300ms/xóa/reset trang.55/55test và7/7nhóm search SQL/Auth/HTTP thật đạt; Chrome3viewport tìm tài khoản ngoài trang đầu, xóa và giữ tổng thật đạt. Không schema/data/R2 mới, giữ Reviews/SP7 và thao tác khóa/thu hồi phiên. Hợp đồng tại docs/api/admin-users.md, kết quả search-local/search-browser trong bằng chứng Users.
- Duyệt toolbar: ô tổng và tìm kiếm cùng hàng/cùng cao56px trên desktop/iPad; thanh tìm kiếm tối đa520px, mobile xuống hàng. Bỏ nút Xóa từ khóa, thêm kính lúp/Enter để áp dụng ngay và hủy lượt debounce đang chờ; vẫn tự tìm sau300ms.17test UI và7nhóm search local thật đạt; Chrome1440/1024/390 xác nhận chiều cao/căn hàng/không tràn ngang, các màn khác giữ nguyên.
- Duyệt màu toolbar: nhãn Tổng tài khoản dùng màu accent của tiêu đề, font-weight700; kính lúp giữ cùng accent và tăng nét SVG2.4. Chỉ CSS Users, đồng bộ trial3117; git diff --check đạt.


Chuẩn bị commit sạch 13/12/2026: Codex đối chiếu từng file/hunk, giữ UI cuối, tách mã PR còn mở và delta phụ thuộc, chọn lại bằng chứng tích hợp 3119. Kiểm tra Node24 và HTTP/SQL/R2 QA được phân biệt với bản sạch còn thiếu API. Chi tiết tại docs/ban-giao/gd3-admin-integration-ready.md; chưa stage/commit/push.

### Review PR #69 — 13/12/2026

Codex hỗ trợ hòa giải main, kiểm tra giao tiếp nguồn/sticker, chuẩn bị migration/giữ license pending và tương thích phụ thuộc Users/Reviews/Dashboard theo yêu cầu. Node 24.24.0; đã kiểm chứng unit, SQL local và HTTP/R2 tổng hợp theo [bàn giao review](../../ban-giao/gd3-admin-pr69-review.md). Chưa kiểm tra Azure hoặc bổ sung ảnh browser thật; license template và hai PR phụ thuộc còn chờ. Không push, giữ các chức năng chưa hoàn thành.

### Tiếp tục review sau a23c36d

Codex hỗ trợ đồng bộ main #73, sửa trạng thái khả dụng Users/Reviews, kiểm tra UI tải PNG và Studio với mẫu QA đủ điều kiện. Node 24; phân biệt mock/jsdom và HTTP/SQL/R2 thật trong [bàn giao PR69](../../ban-giao/gd3-admin-pr69-review.md). Không xác nhận license thay nhóm, không chạy Azure hoặc push; các phụ thuộc/chức năng chưa hoàn thành được giữ rõ.
