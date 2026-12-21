# OTP và đăng nhập nhanh

Bản hiện hành hỗ trợ OTP đăng ký, Google và thao tác hủy liên kết hoặc xóa tài khoản của Customer. Ghi chép thử Facebook dưới đây thuộc giai đoạn phát triển trước khi gỡ tích hợp. [Nhật ký thay đổi](../../../CHANGELOG.md) · [Hợp đồng xác thực](../../api/account-otp-social.md).

Codex hỗ trợ dùng chung mẫu thư đăng ký và xóa tài khoản, bổ sung chú thích tiếng Việt theo từng khối xử lý và kiểm thử nội dung HTML, văn bản thuần với Brevo mô phỏng.

Codex hỗ trợ bổ sung giao diện hồ sơ, xác nhận email Brevo, đăng ký Google, liên kết Google và Facebook, migration và kiểm thử. Yêu cầu là tích hợp với phiên hiện có và hướng dẫn cấu hình khi chưa có khóa. Phạm vi kiểm chứng ghi tại [hồ sơ kiểm thử](../../kiem-thu/account-otp-social.md).
Codex hỗ trợ cửa sổ xác thực, hướng dẫn khi chưa liên kết, thao tác gỡ ảnh đại diện theo phiên và kiểm thử Chrome bằng API mô phỏng.

Codex hỗ trợ thiết kế email OTP theo nhận diện Memoria Lab, giữ nội dung văn bản thuần và kiểm tra dữ liệu gửi Brevo bằng API giả lập.

Ngày 20/12/2026, Codex hỗ trợ bổ sung popup, kiểm tra mật khẩu khi gỡ Google, xác nhận xóa bằng OTP, giao dịch ẩn danh hồ sơ và kiểm thử. Phạm vi xác minh ghi tại [hồ sơ kiểm thử](../../kiem-thu/account-otp-social.md).

Codex hỗ trợ loại hồ sơ đã xóa khỏi danh sách, tìm kiếm và thống kê người dùng. Trang quản trị đọc lại danh sách từ API hiện có.

Codex hỗ trợ đối chiếu mẫu thư OTP cũ, kiểm tra bố cục thư xóa tài khoản và bổ sung chú thích tiếng Việt theo từng khối xử lý của nhánh.
