# Đơn hàng của tôi — Kế hoạch thực hiện

> Thực hiện trong phiên hiện tại bằng executing-plans, theo thiết kế người dùng đã duyệt.

**Mục tiêu:** danh sách/chi tiết đơn trong account.html theo phiên Customer.
**Kiến trúc:** component order-history đọc API nhóm, giữ shell tài khoản, snapshot và trạng thái của backend.
**Công nghệ:** HTML/CSS/JavaScript, Express/mssql hiện có.
**Thiết kế:** [Bản đã duyệt](../specs/2026-12-11-account-orders-design.md).

## Ràng buộc và rà soát

Giữ tệp khung Admin, schema, API ghi trạng thái và phần việc chưa commit trước lượt này. Mọi giá lấy từ snapshot API. Review cấp đơn chưa có quy tắc. Chốt quyền ở backend. Đặc biệt kiểm tra request đến muộn sau đổi phiên, đơn không thuộc khách, lỗi một phần khi tải chi tiết/vận chuyển, mã đơn sai và dữ liệu HTML trong tên sản phẩm.

## Các phần thực hiện

- [x] 1. Chạy test đỏ account-orders.test.js; viết presentation.js ánh xạ trạng thái, list.js/detail.js gọi API hiện có với signal và kiểm tra response.
- [x] 2. Viết render.js dựng DOM an toàn cho thẻ, tiến trình và chi tiết; account.js quản lý hash orders/<id>, tải tối đa 4 đơn cùng lúc và hiển thị từng đợt 6 đơn, hủy request khi đổi phiên/trang.
- [x] 3. Tích hợp account.html, menu/header/sidebar và CSS riêng; tạo review.html trống với link quay về đơn. Review chỉ hiển thị Đã đánh giá khi backend có bằng chứng theo dòng. Ghi rõ thiếu trường cho Quyên.
- [x] 4. Chạy test xanh và bổ sung ca lỗi/rỗng/đổi phiên/request cũ. Kiểm tra API SQL local và ba viewport bằng Edge với fixture tách biệt.
- [x] 5. Chạy integrity/check/build/test; ghi kết quả và đầu vào thiếu tại docs/api, khai báo AI GĐ3. Xem diff tệp Admin vẫn khớp HEAD. Người dùng tự thao tác GitHub.

## Quyết định khi thực hiện

API danh sách chưa có dòng sản phẩm nên tải chi tiết theo đợt; chưa sửa hợp đồng của Quyên. has_review/review_id là đầu vào mong đợi, cần xác minh từ API triển khai; khi thiếu trường, chỉ mở trang đánh giá cho đơn hoàn thành và không xác nhận khách chưa đánh giá. Chưa có bộ lọc Đã đánh giá cấp toàn đơn.
