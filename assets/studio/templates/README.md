# Template Studio

Bộ bàn giao gồm 7 template phiên bản 1 và 9 liên kết sản phẩm–thành phần cho SP1–SP8. Danh mục đầy đủ nằm trong [manifest.json](../manifest.json). [manifest.example.json](../manifest.example.json) minh họa cấu trúc bằng một mẫu và một tài nguyên mỗi loại.

Mỗi template có tệp JSON cấu hình chỉnh sửa và tệp PNG xem trước. Với nền màu, trường background.value chứa mã màu HEX, ví dụ #F7EEE8.

Ảnh xem trước cho màn chọn mẫu ghép ảnh minh họa do AI tạo vào đúng các ô ảnh trong cấu hình. Mẫu SP7 đánh dấu vùng dành cho QR bằng nhãn minh họa. Các ảnh PNG dùng để hiển thị trong danh mục. Studio dùng tệp JSON để khởi tạo bố cục chỉnh sửa.

Các khổ 5 × 15 cm, 10 × 15 cm và A5 dùng thông số canvas 300 ppi trong manifest. Dữ liệu SQL được khởi tạo bởi migration 007. Migration 008 chuẩn hóa giá trị nền cũ của 7 template phiên bản 1.
