# Xác thực GĐ2 — mốc 18:00 ngày 08/12

Triển khai đăng ký, đăng nhập, đăng xuất, băm mật khẩu, phiên máy chủ và middleware Customer/Admin dùng chung. Đăng ký tạo Customer/active trong SQL, email chuẩn hóa có ràng buộc duy nhất; đăng nhập kiểm tra thông tin, cấp cookie phiên, logout thu hồi phiên. Giữ phản hồi email/mật khẩu sai thống nhất và bộ đếm thử sai trên SQL.

## Phạm vi và điểm nối

- Nhận diện hiện tại qua GET /api/auth/me để header và các module dùng req.user={id,role} do server xác minh. Khách thấy Đăng nhập/Đăng ký; có phiên thấy icon người dẫn account.html. account.html chỉ là khung kiểm tra phiên/đăng xuất, chưa có nội dung hồ sơ.
- Hồ sơ, địa chỉ, đổi/khôi phục mật khẩu, email/Brevo và script/test tương ứng thuộc 08:30 ngày 09/12, đã tách khỏi thay đổi bàn giao 18h. Các khung của main được giữ; không thay provider email hoặc schema baseline chung.
- Huy nhận để tích hợp; chủ backend dùng requireAuth rồi requireRole và kiểm tra quyền sở hữu/trạng thái riêng. Giao tiếp API xem docs/api/README.md.

## SQL, seed và cách kiểm tra

1. auth-accounts-and-attempts.draft.sql: users/login_attempts trên DB thử đã được phép.
2. auth-sessions.draft.sql: auth_sessions, phụ thuộc users.
3. auth-seed-accounts.sql qua backend/scripts/seed-auth.js; cần auth-seed-support.js, tiện ích băm/validator/config và mssql trong PR. Mật khẩu nhận từ môi trường riêng; không nộp mật khẩu/hash/token.
4. auth-verify.sql: đối chiếu 19 cột của ba bảng và metadata ràng buộc/chỉ mục. Không đọc mật khẩu/hash.

Fixture giả: khach.a@example.test và khach.b@example.test là customer/active; admin.qa@example.test là admin/active. Local đã cấp ID 1/2/3; Azure/máy khác phải công bố ID do DB thực tế cấp. Hai script cấu trúc không xóa/ghi đè bảng cũ; seed trùng email dừng/rollback, không đổi tài khoản đã có. Huy rà thứ tự và áp dụng Azure; không chạy lại baseline chung hoặc DDL từ app. Điều kiện/lệnh/kiểm tra sau chạy và xử lý lỗi tại backend/database/migrations/auth-handoff.md.

## Kiểm chứng và giới hạn

Lượt SQL local trước tách có 15/15 ca đạt trên MemoriaLab_AuthTest: đăng ký/email trùng/race, login A/B/Admin, thử sai và khóa, idle/absolute, cookie/logout, nguồn request và quyền. Kết quả này giữ nguyên phiên bản ở bằng chứng; bản đã thu hẹp phạm vi cần lượt kiểm thử riêng được ghi trong docs/kiem-thu/ket-qua.csv. Kết quả mock không thay kết quả SQL thật.

Main c7120d7 chuyển /api tới Render; cấu hình này được nhận từ main. Chưa nghiệm thu auth Azure/Render/Vercel; cần kiểm tra kết nối/cookie/origin trên bản triển khai sau tích hợp. Không lấy dashboard 501 sau middleware Admin để tuyên bố dashboard đã hoàn thành. Chưa chạy DDL/seed/gửi email trên môi trường chung.

Khai báo AI: docs/ai-usage/pham-dinh-quang/gd2-authentication.md. Các thay đổi tài liệu/code/test cùng task auth; không cập nhật kết quả task 08:30 thành hoàn thành 18h.

## Kết quả bản 18h sau khi tách

- Working tree feature/auth-session trên HEAD a74945e, đang nhận main c7120d7; các sửa phạm vi chưa commit.
- npm.cmd run check đạt; npm.cmd test có 177 ca, 176 đạt, 1 bỏ qua symlink Windows, 0 lỗi. Bao gồm ca chặn mở rộng sang reset: stub main trả 501; chưa có route xác nhận hoặc trang quên mật khẩu, trả 404.
- npm.cmd run test:auth-sql: 15/15 đạt trên 127.0.0.1:14333/MemoriaLab_AuthTest, dùng hai Customer/một Admin và chỉ phụ thuộc ba bảng auth. auth-verify.sql chỉ đọc: 19 cột khớp, ràng buộc đang bật/trusted. npm.cmd run build đạt: 172 file công khai.
- Bằng chứng: docs/kiem-thu/bang-chung/auth-18h-scope-2026-12-09.json; kết quả Node/SQL riêng ghi tách tại docs/kiem-thu/ket-qua.csv. Chưa chạy nghiệm thu Azure/Render/Vercel; chưa gửi mail thật.
