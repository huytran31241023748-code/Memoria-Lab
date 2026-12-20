# Kiểm thử giao diện gợi ý, FAQ và tiêu đề tab

Bản tích hợp dựa trên `main` tại commit `10346d8`.

| Hạng mục | Kết quả |
| --- | --- |
| Khối gợi ý trang chủ | Chrome ở 1440, 1080, 820, 390 và 320 px, mỗi kích thước chạy với khách chưa đăng nhập và khách đã đăng nhập. Ảnh, tên, lý do, giá và nút cân theo hàng. Đã thử tên và lý do dài, giá khuyến mãi, liên kết Xem chi tiết và chuyển tiếp thao tác Thêm vào giỏ. |
| Hướng dẫn và FAQ | Kiểm tra mở bằng bàn phím, tìm từ khóa không dấu, trạng thái rỗng, xóa tìm kiếm, mở câu hỏi theo liên kết, bảng phí ở màn nhỏ và liên kết hỗ trợ. Khi tắt JavaScript, 16 câu trả lời vẫn hiển thị. |
| Tiêu đề tab | Kiểm tra tự động 29 trang HTML gốc. Chrome kiểm tra tên sản phẩm, sản phẩm không tìm thấy, Photobooth, đặt lại mật khẩu, tiêu đề trang kỷ niệm và cửa sổ xác thực Google. |
| Kiểm thử hồi quy | Node.js 24 có 1.050 ca đạt, 0 ca lỗi, 3 ca tích hợp SQL được bỏ qua do thiếu cấu hình môi trường thử. |

Chrome chạy local, dùng dữ liệu và phản hồi API mô phỏng. Lượt kiểm thử cửa sổ Google kiểm tra tên tab trước lúc chuyển sang trang xác thực.
