# GĐ3 — Thiết kế và file sản xuất

- Công cụ: Codex; using-superpowers, systematic-debugging, receiving-code-review, test-driven-development, executing-plans, verification-before-completion.
- Yêu cầu: triển khai và rà trước commit riêng #print; đối chiếu main/PR49; giữ Tài nguyên và file local; người dùng tự nghiệm thu UI.
- AI hỗ trợ: UI/CSS, đọc snapshot/Admin/preview, test, fixture SQL/R2 test được cho phép; tách workspace khỏi print-access, nối đúng print-files và khóa khi phụ thuộc thiếu; mô phỏng hợp nhất trên bản sao tạm.
- Tiếp nối UI13/12: thêm tên trường trạng thái ở xem nhanh/chi tiết, loại và dung lượng file ở chi tiết từ metadata hiện có; giữ nguyên tải PNG/sản xuất. Người dùng xác nhận UI bản trước đạt trên desktop/iPad/điện thoại; phần chỉnh mới chờ tự test lại.
- Kiểm chứng lượt chỉnh UI:58/58 ca tập trung đạt; ba tình huống metadata/nhãn bằng jsdom tạm đạt sau khi sửa encoding stdin của lệnh kiểm tra; check/build đạt, server3114 trả mã mới. Chưa test thiết bị thật cho phần chỉnh mới.
- Kiểm chứng13/12/2026:67 ca Node/jsdom/HTTP mock và1 SQL rollback đạt; local thật xác nhận quyền/dữ liệu/preview và ba object print R2. QA logout/khóa. Paid là fixture, không thu tiền. Chi tiết tại docs/kiem-thu và docs/ban-giao/gd3-admin-print.md.
- Giới hạn: PR49 chưa vào main, print-files404 nên tải sản xuất chưa nghiệm thu. SP7 chưa thử PNG có QR; chưa API sản xuất/retry. Kết quả57ca/10nhóm cũ không chứng minh hợp đồng mới. Chưa browser/UI, toàn suite, Azure, pipeline Studio/checkout thật. Không stage/commit/push/merge/rebase/stash/PR; hai xung đột tích hợp chỉ được báo.
