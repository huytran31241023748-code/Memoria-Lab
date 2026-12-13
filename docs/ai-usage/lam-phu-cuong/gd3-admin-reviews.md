# GĐ3 — UI Quản lý đánh giá

- Công cụ: Codex; using-superpowers, brainstorming theo thiết kế/phạm vi đã giao, using-git-worktrees, test-driven-development, verification-before-completion.
- Yêu cầu: UI #reviews theo ảnh mẫu; desktop hai cột, màn hẹp danh sách/chi tiết; lọc/phân trang, ảnh, phản hồi và Ẩn/Hiện riêng; giữ sidebar và toàn bộ SP7 đang sửa.
- AI hỗ trợ: panel/bootstrap Reviews, module/CSS độc lập, test UI và runner local opt-in; đọc PR67, hòa giải tạm trong worktree riêng; chuẩn bị DB QA và ảnh R2 thử.
- Kiểm chứng:16test Reviews +14test shell đạt trên nhánh chính;21test gồm test nền PR67 đạt trong worktree thử.7nhóm kiểm thử local HTTP/Auth/SQL/R2 đạt, gồm cả bốn API bằng Admin thật và quyền Guest/Customer/Origin. Chrome headless1440/1024/390px đạt hai cột/chọn/quay lại/ảnh thật/không tràn ngang. Check/build và diff check đạt; chi tiết tại docs/ban-giao/gd3-admin-reviews.md và docs/kiem-thu/bang-chung/admin-reviews/.
- Giới hạn: chưa thiết bị iPad/điện thoại thật, chưa Node24/toàn suite/Azure/production. PR67 chưa nhập nhánh chính; migration/reply/ảnh backend chỉ trong worktree thử. Tài khoản và mật khẩu QA ngoài Git, dùng dữ liệu tổng hợp/paid SQL, không thanh toán thật. Không stage/commit/push/PR.
- Duyệt khoảng cách Reviews: desktop giãn hai khung danh sách/chi tiết bằng nhau, vùng danh sách chia đều chiều cao các dòng; phân trang giữ đáy. Chỉ CSS breakpoint>=1201px. Chrome1440 đo hai khung961.6875px và6dòng đều139.78125px;1024/390 giữ luồng danh sách/chi tiết, không tràn ngang. Git diff --check đạt; không sửa API/Users/SP7.


Chuẩn bị commit sạch 13/12/2026: Codex đối chiếu từng file/hunk, giữ UI cuối, tách mã PR còn mở và delta phụ thuộc, chọn lại bằng chứng tích hợp 3119. Kiểm tra Node24 và HTTP/SQL/R2 QA được phân biệt với bản sạch còn thiếu API. Chi tiết tại docs/ban-giao/gd3-admin-integration-ready.md; chưa stage/commit/push.

### Tiếp tục review sau a23c36d

Codex hỗ trợ đồng bộ main #73, sửa trạng thái khả dụng Users/Reviews, kiểm tra UI tải PNG và Studio với mẫu QA đủ điều kiện. Node 24; phân biệt mock/jsdom và HTTP/SQL/R2 thật trong [bàn giao PR69](../../ban-giao/gd3-admin-pr69-review.md). Không xác nhận license thay nhóm, không chạy Azure hoặc push; các phụ thuộc/chức năng chưa hoàn thành được giữ rõ.
