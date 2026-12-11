# Cách đóng góp

1. Đọc đúng giai đoạn, bản đồ file và đầu vào cần nhận trước khi sửa.
2. Cập nhật `main` rồi tạo nhánh theo chức năng/nội dung. Ví dụ: `feature/account-auth`,
   `feature/studio-editor`, `fix/cart-design-identity`, `docs/order-specification`, `test/payment-callbacks`.
3. Không đặt nhánh theo tên người, mã nhiệm vụ hoặc giai đoạn. Không sửa trực tiếp `main`.
4. Trên nhánh có README ở gốc: thêm phần ngắn mục tiêu, file thay đổi, cách chạy, kiểm tra và phần còn thiếu.
   Trước khi merge, chuyển hướng dẫn cần giữ vào tài liệu module và giữ README tổng quan phù hợp với `main`.
5. Commit theo thay đổi có ý nghĩa, chạy `npm run check` và `npm test` khi chạm nền tảng/backend.
6. Push nhánh, mở PR có base `main`; điền mẫu PR, gắn đầu vào và người nhận. Không đánh dấu kiểm tra chưa chạy.
7. Nếu đổi trường dữ liệu/API/SQL, cập nhật bên gọi và báo chủ phần việc. Yến quản lý SQL, không tạo DB riêng lệch bản chung.
8. Sau review và kiểm tra, người được giao quyền merge gộp PR. Thành viên khác cập nhật từ `main` trước khi làm tiếp.

Giai đoạn này người dùng đã giao quyền tạo nhánh, mở PR và tự merge phần tổ chức nền tảng sau kiểm tra.
Quyền đó không thay cho nghiệm thu các chức năng được phát triển về sau.

Không tạo hàng loạt nhánh rỗng để thay cho nhiệm vụ; tạo nhánh khi thực sự làm chức năng đó.
Nhánh lịch sử giữ nguyên. Ghi hỗ trợ AI theo `docs/ai-usage/<ten-thanh-vien>/<ten-phan-viec>.md`; không thay tác giả bằng tên thành viên không thực hiện.

[Quy trình thao tác chi tiết](docs/branch-workflow.md) · [Cách bàn giao](docs/ban-giao/README.md)
