# GĐ3 — Thiết kế của tôi

- Công cụ: OpenAI Codex. Yêu cầu: làm mục thiết kế trong tài khoản theo Figma và quy ước nhóm, cập nhật lối vào tài khoản bằng avatar và tên.
- AI hỗ trợ đối chiếu quy tắc hai nhãn, bổ sung API danh sách theo phiên đăng nhập, nối các thẻ với Studio/đơn/kỷ niệm, làm bố cục responsive và kiểm thử.
- Đã kiểm tra quyền theo phiên, nhóm file combo, bộ lọc trong DOM và cập nhật lối vào tài khoản bằng bộ test tự động.
- Nút tài khoản khách mở danh mục hồ sơ, địa chỉ, thiết kế và đổi mật khẩu; đã bổ sung ca thử đóng menu bằng chuột và bàn phím.
- Đã kiểm tra luồng đăng nhập Admin từ trang tài khoản. Khi đích quay lại là trang tài khoản khách, phiên Admin chuyển vào khung quản trị.
- Bổ sung trang Tài khoản Admin và chốt vai trò riêng cho API khách, đối chiếu mục 3 trong ma trận quyền tài khoản.
- Giới hạn: kiểm thử tích hợp cần SQL có dữ liệu thiết kế và đơn đã thanh toán, cùng R2 để xác nhận ảnh và tải file thật.
Codex hỗ trợ căn khung ảnh, mở ảnh lớn, giữ ảnh khi lọc và bổ sung mã thiết kế, phiên bản để dựng nháp SP1–SP8 độc lập với liên kết chỉnh sửa. Đã thử trên Chrome ở chiều rộng 390 và 1.440 px với API mô phỏng, gồm hai thành phần SP8 và trường hợp đường dẫn ảnh lỗi. Chưa nghiệm thu dữ liệu Azure và tốc độ R2 thực tế.

# Bổ sung xác nhận đăng xuất

Codex hỗ trợ thêm hộp xác nhận trước khi đăng xuất ở menu tài khoản và trang tài khoản quản trị. Chọn Không giữ phiên hiện tại; chọn Có thực hiện đăng xuất.
