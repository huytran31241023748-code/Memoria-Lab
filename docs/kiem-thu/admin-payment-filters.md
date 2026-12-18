# Kiểm tra bộ lọc thanh toán Admin — 18/12/2026

- Yêu cầu đã điều chỉnh: đặt ô từ khóa ở mép trái, hai ô Trạng thái thanh toán và Lần thử gần nhất sát mép phải, bỏ nút Lọc và tự lọc khi chọn trạng thái.
- Tệp mã: `js/admin/payments.js`, `css/admin-payments-shipping.css`. CSS chỉ áp dụng cho biểu mẫu thanh toán; ở màn nhỏ, các ô xuống hàng và chiếm đủ chiều rộng.
- Hai lựa chọn tự tải lại từ trang 1, giữ các tham số lọc còn lại. Ô từ khóa tìm bằng Enter, giữ giới hạn và kiểm tra ký tự hiện hành.
- Theo yêu cầu bổ sung, chuyển nhãn từ khóa thành placeholder mờ, tự ẩn khi nhập; hai lựa chọn rỗng hiển thị tên bộ lọc thay “Tất cả”. Bỏ nhãn phía trên, giữ tên truy cập qua `aria-label`; giá trị rỗng tiếp tục có nghĩa là không giới hạn trạng thái.
- Cho phép đổi lựa chọn trong khi đang tải và bỏ qua phản hồi danh sách cũ.
- Môi trường: Windows PowerShell, Node.js v26.13.1; API mock và JSDOM, không gọi SQL/Azure/VNPay trong các ca kiểm thử.
- `node --test backend/tests/admin-payments-shipping-ui.test.js backend/tests/admin-payments-shipping-mount.test.js backend/tests/admin-payments-shipping.test.js`: 38/38 đạt.
- Kiểm tra trực tiếp bằng JSDOM đạt: biểu mẫu không còn nút Lọc; đổi cả hai lựa chọn tự gửi đúng tham số và trang 1; phản hồi cũ không ghi đè; submit tìm theo từ khóa; từ khóa sai bị chặn.
- Sau điều chỉnh vị trí, chạy lại 38/38 ca đạt; kiểm tra JSDOM xác nhận thứ tự DOM/bàn phím là từ khóa → trạng thái thanh toán → lần thử gần nhất. CSS dùng khoảng trống tự động sau ô từ khóa để đẩy hai ô trạng thái sang phải.
- `npm.cmd run check`: đạt (644 tệp JavaScript, 1453 liên kết). Đã rà `git status`, `git diff`; `git diff --check` đạt. Server local cổng 3000 phục vụ JS/CSS mới.
- Chưa kiểm tra bố cục trực quan hoặc thao tác bằng trình duyệt với dữ liệu Azure.

AI hỗ trợ: Codex sửa giao diện và xử lý lọc, chạy kiểm tra, ghi hồ sơ theo yêu cầu người dùng. Thành viên phụ trách rà kết quả trước khi nghiệm thu.
