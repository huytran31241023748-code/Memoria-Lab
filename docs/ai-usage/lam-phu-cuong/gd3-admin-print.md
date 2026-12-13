# GĐ3 — Thiết kế và file sản xuất

- Công cụ: Codex; using-superpowers, systematic-debugging, receiving-code-review, test-driven-development, executing-plans, verification-before-completion.
- Yêu cầu: triển khai và rà trước commit riêng #print; đối chiếu main/PR49; giữ Tài nguyên và file local; người dùng tự nghiệm thu UI.
- AI hỗ trợ: UI/CSS, đọc snapshot/Admin/preview, test, fixture SQL/R2 test được cho phép; tách workspace khỏi print-access, nối đúng print-files và khóa khi phụ thuộc thiếu; mô phỏng hợp nhất trên bản sao tạm.
- Tiếp nối UI13/12: thêm tên trường trạng thái ở xem nhanh/chi tiết, loại và dung lượng file ở chi tiết từ metadata hiện có; giữ nguyên tải PNG/sản xuất. Người dùng xác nhận UI bản trước đạt trên desktop/iPad/điện thoại; phần chỉnh mới chờ tự test lại.
- Kiểm chứng lượt chỉnh UI:58/58 ca tập trung đạt; ba tình huống metadata/nhãn bằng jsdom tạm đạt sau khi sửa encoding stdin của lệnh kiểm tra; check/build đạt, server3114 trả mã mới. Chưa test thiết bị thật cho phần chỉnh mới.
- Kiểm chứng13/12/2026:67 ca Node/jsdom/HTTP mock và1 SQL rollback đạt; local thật xác nhận quyền/dữ liệu/preview và ba object print R2. QA logout/khóa. Paid là fixture, không thu tiền. Chi tiết tại docs/kiem-thu và docs/ban-giao/gd3-admin-print.md.
- Giới hạn: PR49 chưa vào main, print-files404 nên tải sản xuất chưa nghiệm thu. SP7 chưa thử PNG có QR; chưa API sản xuất/retry. Kết quả57ca/10nhóm cũ không chứng minh hợp đồng mới. Chưa browser/UI, toàn suite, Azure, pipeline Studio/checkout thật. Không stage/commit/push/merge/rebase/stash/PR; hai xung đột tích hợp chỉ được báo.
- Tiếp nối SP7 13/12: Codex sửa gate workspace dùng PNG đã ghép QR của order_items, giữ snapshot/Admin/paid/đơn hủy và Bắt đầu sản xuất. resolvePrintFile và hai endpoint không đổi. Bổ sung25ca unit và runner local opt-in;67/67ca tập trung đạt sau chuyển về nhánh chính.20/20nhóm local HTTP/auth/SQL/R2 thật qua jsdom đạt: SP7 UI tải/giải mã QR, ca âm giữ khóa, READY/SP8 hồi quy. Không browser/thiết bị thật, không Node24, không production. PR49/migration vẫn ở worktree thử. Chi tiết tại docs/ban-giao/gd3-admin-print-sp7.md và bằng chứng JSON; thay thế điểm chờ SP7 UI trên môi trường thử, chưa xác nhận PR49 đã vào main.
- Chỉnh theo duyệt UI: bỏ nút × ở góc phải hộp xem nhanh #print, giữ nút Đóng ở footer và điều hướng bàn phím hiện có; cập nhật cùng file js/admin/print.js trong worktree thử3116.
- Chỉnh khoảng cách thẻ mobile #print: padding16px, gap12px giữa các khối thông tin/trạng thái/thao tác, badge8px và nút10px; chỉ CSS trong breakpoint767px. Cập nhật cả worktree thử3116.


Chuẩn bị commit sạch 13/12/2026: Codex đối chiếu từng file/hunk, giữ UI cuối, tách mã PR còn mở và delta phụ thuộc, chọn lại bằng chứng tích hợp 3119. Kiểm tra Node24 và HTTP/SQL/R2 QA được phân biệt với bản sạch còn thiếu API. Chi tiết tại docs/ban-giao/gd3-admin-integration-ready.md; chưa stage/commit/push.

### Review PR #69 — 13/12/2026

Codex hỗ trợ hòa giải main, kiểm tra giao tiếp nguồn/sticker, chuẩn bị migration/giữ license pending và tương thích phụ thuộc Users/Reviews/Dashboard theo yêu cầu. Node 24.24.0; đã kiểm chứng unit, SQL local và HTTP/R2 tổng hợp theo [bàn giao review](../../ban-giao/gd3-admin-pr69-review.md). Chưa kiểm tra Azure hoặc bổ sung ảnh browser thật; license template và hai PR phụ thuộc còn chờ. Không push, giữ các chức năng chưa hoàn thành.

### Tiếp tục review sau a23c36d

Codex hỗ trợ đồng bộ main #73, sửa trạng thái khả dụng Users/Reviews, kiểm tra UI tải PNG và Studio với mẫu QA đủ điều kiện. Node 24; phân biệt mock/jsdom và HTTP/SQL/R2 thật trong [bàn giao PR69](../../ban-giao/gd3-admin-pr69-review.md). Không xác nhận license thay nhóm, không chạy Azure hoặc push; các phụ thuộc/chức năng chưa hoàn thành được giữ rõ.
