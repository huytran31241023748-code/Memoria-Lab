# Sửa PR48 và điểm nối tùy chỉnh sản phẩm

- Công cụ: Codex; yêu cầu Huy: sửa PR48, giữ 8 nút Tùy chỉnh thiết kế, tách SP1/2/3/5 sang Sáng tạo và SP4/6/7/8 sang upload riêng, chuẩn bị điểm nối cho người nhận.
- Theo chỉ dẫn mới này, trang sản phẩm giữ phần thông tin/lựa chọn và nút tùy chỉnh; không khôi phục bộ upload ngay tại chi tiết sản phẩm.
- Đồng bộ main, giải quyết xung đột số ảnh và bài kiểm thử. Giữ SP4 một ảnh, SP6 ba ảnh/stack-3, SP8 3+1. Bỏ migration 012-product-photo-counts trùng; kế thừa 012-product-photo-scope, không yêu cầu chạy thêm SQL.
- Điểm nối nằm ở js/product-detail/customization-routing.js. SP1/2/3/5 dùng studio.html; SP4/6/7/8 chừa photo-upload.html. PHOTO_UPLOAD_READY=false cho tới khi bàn giao trang thật: giữ ngữ cảnh và báo chờ hoàn thiện thay vì dẫn tới 404.
- Ngữ cảnh nằm tại sessionStorage memoria:customization-entry: product_id, flow, quantity, options, personal_note, cart_item_id, guest_cart_item_id, source. URL mang product_id/source và mã dòng giỏ nếu có. Đây là điểm nối; trang nhận cần đọc/kiểm tra dữ liệu và lấy quy cách từ API, không coi trình duyệt là nguồn giá/quyền.
- Sửa lỗi chọn nhiều select bằng $$; lỗi lưu sessionStorage dừng điều hướng để không làm mất ngữ cảnh.
- Giữ các thay đổi gallery, bộ lọc và hiệu ứng của Kim Anh. Không sửa PR46/49, không merge main, không chạy SQL Azure.
- Giới hạn: chưa nghiệm thu công cụ nhận ngữ cảnh ở Studio/trang upload; PHOTO_UPLOAD_READY chỉ bật sau khi có trang thật và kiểm thử. Không tự coi điểm nối là hoàn tất luồng thiết kế/checkout.
