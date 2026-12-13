# Khai báo sử dụng AI – Sửa lỗi nghiệm thu giỏ hàng và thanh toán (GĐ6)

- Người thực hiện: Nguyễn Ngọc Thùy Quyên
- Công cụ hỗ trợ: Claude, ChatGPT, ngày 14/12/2026.
- Phạm vi: sửa các lỗi phát hiện khi nghiệm thu giỏ hàng, checkout và trang kết quả đặt hàng.
- Cách kiểm tra: Quyên thử lại trên website và chụp ảnh trước/sau sửa; chạy `npm test`, `npm run check`, `npm run build`.
- Phần do Quyên quyết định: mức tối đa 99 sản phẩm mỗi dòng giỏ; dòng thiếu lựa chọn hiện trong giỏ và bị chặn ở bước thanh toán; gợi ý mua kèm thêm thẳng vào giỏ với lựa chọn không thêm tiền; icon giỏ đếm số dòng ở mọi trang; nút Thêm ảnh của SP1/2/3/5 mở Studio đúng dòng giỏ.
