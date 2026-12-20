# Cải tiến giao diện quản lý đánh giá

Phạm vi: nhánh `feature/admin-improvements`; chỉ module Đánh giá, kiểm thử và hồ sơ liên quan. Không đổi API, SQL, phân quyền hoặc dữ liệu thật. Khai báo AI và kết quả kiểm chứng nằm trong hồ sơ riêng của trang này theo giới hạn người dùng.

Thiết kế: bốn thẻ thống kê trên cùng; bộ lọc gọn; danh sách có avatar chữ từ tên thật, ngày, sao, trạng thái hiển thị và phản hồi; chi tiết có ảnh bảo vệ bởi API, nội dung, bộ đếm ký tự và thao tác cũ. Desktop dùng hai cột kéo giãn bằng nhau, tablet/mobile dùng luồng chọn đánh giá và quay lại danh sách hiện có.

Nguồn thống kê: tận dụng lượt duyệt phân trang Admin hiện có để lập bộ lọc sản phẩm. Chỉ tính khi thu thập đủ các review_id duy nhất khớp tổng API. Tổng/đã phản hồi/chưa phản hồi tính toàn bộ đánh giá; điểm trung bình chỉ tính đánh giá hiển thị theo quy tắc hiện hành, ghi rõ ngay trên thẻ. Thiếu trường phản hồi, điểm hoặc dữ liệu phân trang không đầy đủ thì hiển thị chưa khả dụng; không dùng tổng của trang hiện tại thay tổng toàn bộ. Không chặn danh sách khi chỉ phần tổng hợp gặp lỗi mạng.

Các bước:

- [x] Kiểm thử thống kê nhiều trang, dữ liệu thiếu, rỗng, lỗi, cập nhật phản hồi và trạng thái.
- [x] Cập nhật `js/admin/reviews.js`: thống kê, markup, phản hồi và ảnh; giữ endpoint và payload hiện có.
- [x] Cập nhật `css/admin-reviews.css`: Velvet Bloom, hai cột, trạng thái chọn/hover/focus, responsive và reduced motion.
- [x] Kiểm tra bằng trình duyệt với API mock tại desktop/tablet/mobile, gồm Loading/Empty/Error; không dùng phiên hoặc DB thật.
- [x] Chạy lại test/check/build, rà diff/status và ghi kết quả, giới hạn; cung cấp lệnh stage cụ thể và commit message người dùng yêu cầu.

Kết quả và lỗi ngoài phạm vi: [hồ sơ kiểm thử](admin-reviews-improvements.md).
