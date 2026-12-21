# Cuộn trang và danh sách sản phẩm ở bước thanh toán

Khung đơn hàng cuộn cùng trang. Danh sách hiện tối đa hai dòng lúc mở trang. Khách có thể mở và thu gọn các dòng còn lại tại cùng vị trí. Khi đổi địa chỉ hoặc kiểm tra mã giảm giá, danh sách giữ trạng thái đang mở.

Kiểm tra bằng Chrome trên bản build cục bộ với dữ liệu API giả lập.

| Màn hình | Bố cục | 1 dòng | 24 dòng |
| --- | --- | --- | --- |
| Máy tính 1440 × 900 | Hai cột | Đạt | Đạt |
| Máy tính bảng 820 × 1024 | Hai cột | Đạt | Đạt |
| Điện thoại 390 × 844 | Một cột | Đạt | Đạt |

- Con lăn ở ngoài khung đưa khách đến Tổng thanh toán và Đặt hàng. Khung tự giãn khi mở danh sách và không phát sinh thanh cuộn riêng hay cuộn ngang.
- Nút Xem thêm thao tác được bằng bàn phím. Danh sách đủ 24 dòng khi mở và trở về hai dòng khi thu gọn.
- Đổi địa chỉ, áp mã và xác nhận thông tin vẫn cập nhật tiền và điều kiện bật nút. Yêu cầu đặt hàng vẫn chứa đủ 24 mã dòng khi danh sách thu gọn, tổng tiền sau giảm và phương thức VNPay.
- Luồng tạo đơn và nhận liên kết VNPay chạy qua phản hồi giả lập, không sử dụng đơn hoặc giao dịch thật.

## Điểm dừng của khung đơn hàng và thao tác chọn mã

Kiểm tra trên Chrome với 1 và 24 dòng, có phí vận chuyển và mã giảm giá. Ở 1920 × 912, 1366 × 768 và 820 × 1024, khung bên phải bám dưới đầu trang khi còn chỗ và dừng ngang đáy khung VNPay. Cuộn tiếp làm hai khung đi lên cùng nhau. Khi mở danh sách mã, cả khung đơn hàng cuộn cùng trang. Đóng danh sách mã thì khung bám lại nếu vừa vùng nhìn. Khi mở hết 24 dòng hoặc thu cửa sổ xuống 465 px, toàn bộ khung trở về luồng cuộn của trang. Điện thoại 390 × 844 vẫn hiển thị một cột.
