# Giai đoạn 3 · Giỏ hàng và giá bản in

- Codex hỗ trợ làm rõ số bản in của từng thiết kế, đồng bộ giá từ xem trước đến giỏ và đơn hàng, cập nhật tùy chọn trên đúng dòng giỏ và nối biểu tượng giỏ trên bốn màn Sáng tạo. Ảnh nguồn được tải song song, sau đó bản xem trước và file in được tải song song trước khi xác nhận lưu.
- Kiểm thử trên Chrome ở 390 px và 1366 px với dữ liệu mô phỏng. Đã thử giá một và hai bản cho cả tám sản phẩm, đổi phong bì trên dòng đã có, dùng thiết kế đã lưu và tải lại riêng ảnh nguồn lỗi. Bộ kiểm thử của dự án có 959 bài đạt, 3 bài bỏ qua.
- Đã chạy migration 029 hai lần và chạy script xác minh trên SQL Server 16.0.1000.6, dùng bảng thử trong `tempdb` và hoàn tác toàn bộ giao dịch. Kết quả `inconsistent_amounts = 0`, bản ghi cũ giữ đúng tổng tiền và bản ghi sai công thức bị từ chối. Azure SQL và thời gian tải trên R2 thật chưa được kiểm thử trong lượt này.
- Codex bổ sung cách thêm lại bản in khi API báo dòng giỏ cũ không còn. Kiểm thử Chrome với dữ liệu mô phỏng ở 390 px và 1366 px xác nhận 5 bản SP1 giữ giá 209.000đ sau khi tải lại trang. Chỉ khi khách xác nhận mới tạo dòng mới và dùng lại phiên bản thiết kế đã lưu.
