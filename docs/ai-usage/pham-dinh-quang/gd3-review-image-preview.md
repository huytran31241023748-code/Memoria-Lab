# GĐ3 — Xem trước và chụp ảnh đánh giá

- Công cụ: Codex hỗ trợ bổ sung xem trước, xóa ảnh đã chọn và chụp ảnh từ camera trong popup đánh giá.
- Giữ giới hạn ba ảnh JPEG/PNG, tối đa 10 MB mỗi ảnh và luồng upload hiện có. Camera chỉ mở sau thao tác của khách và dừng khi đóng popup.
- Kiểm thử DOM dùng file và camera giả lập. Chưa nghiệm thu camera trên thiết bị thật hoặc upload ảnh lên R2 trong lượt này.
- Đã kiểm thử trường hợp cấp quyền camera muộn trong lúc gửi đánh giá. Nút chụp giữ trạng thái khóa đến khi yêu cầu kết thúc.
