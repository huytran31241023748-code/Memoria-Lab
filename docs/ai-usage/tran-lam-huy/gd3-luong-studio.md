# Giai đoạn 3 · Luồng Sáng tạo và Studio

- Codex hỗ trợ bổ sung bước chọn khung trước Photobooth cho SP1, SP2, SP3 và SP5. Khung và ảnh theo người dùng từ Photobooth sang Studio. Từ chi tiết sản phẩm, Studio mở ở bước tải ảnh có sẵn.
- AI hỗ trợ gom thao tác ảnh, tải nhiều ảnh vào các ô trống, thu phóng từng ảnh và toàn khung xem, đưa nút hoàn tất xuống cuối giao diện điện thoại. Hiệu ứng nút và thanh trượt được tham khảo từ Uiverse và chỉnh theo màu của Memoria Lab.
- Kiểm tra giao diện trên Chrome ở kích thước desktop và điện thoại. Dùng ảnh mẫu để thử tải từng ảnh, tải nhiều ảnh, đổi ô, thu nhỏ từng ảnh và mở bản xem trước. Kiểm tra Photobooth bằng camera mô phỏng. Đồng bộ R2 và ghi giỏ trên SQL thật chưa được kiểm thử trong lượt này.
- Codex hỗ trợ lọc thiết kế đã lưu theo sản phẩm khi mở Studio từ giỏ. Kiểm thử trên Chrome với API giả lập xác nhận dòng SP1 chặn mẫu SP3, cập nhật được bằng mẫu SP1 và Studio mở độc lập vẫn cho chọn mẫu SP3. Chưa ghi dữ liệu lên Azure hay R2.
