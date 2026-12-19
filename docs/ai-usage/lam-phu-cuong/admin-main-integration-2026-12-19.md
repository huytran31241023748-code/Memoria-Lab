# Khai báo AI — chuẩn bị tích hợp Admin với main

- **Thành viên:** Lâm Phú Cường.
- **Công cụ:** Codex.
- **Thời gian:** bắt đầu tối 18/12, tiếp tục qua 19/12/2026 theo đồng hồ máy Asia/Saigon. Không dựng lại prompt nguyên văn.
- **Yêu cầu thực tế:** tiếp tục từ hồ sơ bàn giao, fetch main, giữ 33 commit và stash, hòa giải thử ở worktree riêng, điều tra bốn lỗi baseline, kiểm thử hồi quy Admin và bàn giao lệnh để thành viên tự tích hợp chính thức.
- **Nội dung AI hỗ trợ:** đọc diff và 104 bản đối chiếu; hòa giải từng hunk chú thích; giữ hàm thống kê Đánh giá và chú thích main; so token source hai phía và cây thử; đọc lỗi V8, bổ sung hook chẩn đoán ngoài source cho auth; chạy kiểm tra khi được cấp quyền; soạn hồ sơ và phương án tích hợp.
- **Phạm vi:** 69 file tự hợp nhất từ main, 26 file hòa giải, nhật ký chung và hai hồ sơ mới. Source chỉ đổi comment so với a94514c; không sửa nghiệp vụ/API/phân quyền/schema hoặc các khai báo của thành viên khác. Hồ sơ AI mới từ main được giữ nguyên.
- **Kiểm chứng:** [hồ sơ tích hợp thử](../../kiem-thu/admin-main-integration-2026-12-19.md) ghi từng file, kết quả thực tế và giới hạn; không dùng kết quả Admin trước tích hợp thay cho kết quả cây thử.
- **Hiện trạng ban đầu đã xác minh:** main không đổi so với 65bc046; index/33 commit/stash giữ nguyên; 68 source của main chỉ comment; 26/26 auth baseline đạt khi chạy lại, nguyên nhân hai HTTP500 lịch sử chưa xác minh được. Full suite xác nhận toàn chuỗi Node24: 1007 đạt/0 lỗi/3 bỏ qua; check/build/diff-check đạt. Dashboard21/21 ở ba múi giờ. Edge Đánh giá/Liên hệ/header đạt; script Voucher gốc lỗi breadcrumbs có sẵn ở cả hai cây, diagnostic so baseline kiểm tra tiếp đạt. Hai lỗi auth500 lịch sử chưa đủ bằng chứng kết luận nguyên nhân; không che lỗi hoặc thay test gốc.
- **Giới hạn:** không stage/commit/push/rebase hoặc merge nhánh thật; không chạy SQL opt-in, ghi production, áp dụng stash, gửi email thật hay khởi chạy worker. Người dùng chịu trách nhiệm rà và thực hiện tích hợp chính thức.
