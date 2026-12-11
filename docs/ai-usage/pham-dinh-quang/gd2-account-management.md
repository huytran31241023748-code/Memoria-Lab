# Khai báo sử dụng AI — GĐ2: Quản lý tài khoản

**Thành viên:** Phạm Đình Quang. **Công cụ:** ChatGPT/Codex. **Thời gian:** 10–11/12/2026.

- **Yêu cầu:** hoàn thiện hồ sơ, sổ địa chỉ, đổi và khôi phục mật khẩu; nối dịch vụ Brevo dùng chung theo Doc nhóm.
- **AI hỗ trợ:** giao diện responsive và avatar mặc định; API chính chủ; ngày sinh/giới tính tùy chọn; migration số nhà/tên đường; quận/huyện và phường/xã bắt buộc; chọn địa chỉ mặc định thay thế khi xóa. Đổi mật khẩu thu hồi phiên; khôi phục bằng token một lần và hàng đợi SQL gửi email qua dịch vụ của Yến.
- **Kiểm chứng:** check và build đạt; npm test đạt 197 ca và bỏ qua 2 ca phụ thuộc môi trường. Bộ auth trên SQL riêng đã đạt 16/16 ca. Đã thử CRUD địa chỉ, truy cập chéo và chạy lại migration. Bộ khôi phục mật khẩu trên SQL riêng đạt: token hết hạn/đã dùng, xác nhận đồng thời, thu hồi phiên và lỗi gửi được thử lại; HTTP Brevo giả lập, không gửi email thật. Chi tiết tại docs/kiem-thu/ket-qua.csv và các tệp kiểm thử.
- **Email thật:** Brevo đã tiếp nhận thư thử và email khôi phục. Người dùng xác nhận luồng local hoạt động: nhận/mở link email, đặt mật khẩu mới, mật khẩu cũ bị từ chối, link đã dùng bị từ chối và nhận thông báo đổi mật khẩu. Đây là kết quả người dùng tự thử; chưa có ảnh bằng chứng, chưa nghiệm thu môi trường chung.
- **Avatar:** AI hỗ trợ popup chọn/kéo thả ảnh, preview và gắn file riêng theo chủ phiên; tái sử dụng xác minh nội dung ảnh và URL R2 có hạn. Đã đạt một bài tích hợp SQL với kho giả lập và hai ca DOM; bộ npm test sau bổ sung đạt 199 ca và bỏ qua 2. Đối chiếu lại cặp khóa trong Doc nhóm: thử R2 thật đã tải, đọc và xóa ảnh mẫu thành công. CORS của bucket trả 403 cho localhost và Vercel, nên trình duyệt chưa tải trực tiếp được. Google Drive phụ thuộc trình chọn tệp của thiết bị.
- **Giới hạn:** chưa nghiệm thu Azure/Render hoặc bố cục trên thiết bị thật. Môi trường chạy kiểm tra hiện dùng Node 26, khác Node 24 khai báo của repo.
- **Điều hướng Admin:** AI hỗ trợ nối liên kết tới khung quản trị theo vai trò do SQL trả về; 21/21 ca thử giao diện liên quan và `npm run check` đạt. Chưa kiểm thử thủ công bằng tài khoản Admin trên trình duyệt.
