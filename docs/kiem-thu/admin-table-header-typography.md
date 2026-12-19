# Đồng bộ chữ tiêu đề bảng Admin — 18/12/2026

- Phạm vi: Thanh toán, Vận chuyển, Khuyến mãi, Danh mục sản phẩm, Sản phẩm, Người dùng, Tài nguyên, Thiết kế và file sản xuất. Chỉ sửa `css/admin.css` và hồ sơ này.
- Lấy chữ tiêu đề bảng Đơn hàng làm chuẩn: Poppins/Arial/sans-serif, độ đậm 600, màu `#664550`, cỡ 13px; tại viewport 768–1212px dùng 12px theo CSS Đơn hàng. Đồng bộ line-height 1.5, giãn chữ thường và không ép chữ hoa.
- Quy tắc chỉ áp dụng `thead > tr > th` trong tám panel được chọn. Không đổi nền, padding, bo góc, nội dung hoặc chữ thân bảng; không đổi Đơn hàng, Dashboard hoặc Voucher.
- Working tree lúc bắt đầu đã có bốn file của đầu việc tìm kiếm Khuyến mãi chưa commit: `admin.html`, `css/admin-promotions.css`, `AI_USAGE_LOG.md`, `docs/kiem-thu/admin-promotion-search-icon.md`. Không sửa thêm hoặc gộp chúng vào commit này.

## Kiểm chứng

Windows PowerShell, Node.js 24.24.0. Edge headless tải CSS thật từ repo qua server fixture riêng; bảng dùng markup đại diện cho từng module, không gọi API/SQL hoặc dùng phiên đăng nhập thật. Bỏ tải Google Fonts từ mạng trong fixture; kiểm tra font-family được tính bởi trình duyệt, không kết luận việc tải font từ CDN ở môi trường triển khai.

- Edge tại 1366, 768 và 390px: cả tám bảng khớp font-family, font-size, font-weight, color, line-height, letter-spacing và text-transform của Đơn hàng tại cùng viewport.
- Đối chiếu trước/sau bằng `HEAD:css/admin.css`: nền, padding, bo góc, display của ô tiêu đề và font/màu/padding/nền thân bảng giữ nguyên; Đơn hàng, Dashboard, Voucher không đổi.
- Minh chứng local: `D:/Temp/memoria-table-headers-E8pgUc/verification.json`. Đây là fixture kiểm tra CSS, không phải dữ liệu kinh doanh.
- `node --test backend/tests/admin-shell.test.js backend/tests/admin-header.test.js backend/tests/admin-print-ui.test.js backend/tests/admin-users-ui.test.js backend/tests/admin-assets-ui.test.js backend/tests/admin-products.test.js backend/tests/admin-categories.test.js backend/tests/admin-payments-shipping-ui.test.js backend/tests/product-promotions.test.js`: 94/94 đạt, không bỏ qua.
- `npm run check`: đạt (639 JS, 1479 liên kết, 368 file trách nhiệm). `npm run build`: đạt (403 file công khai). `git diff --check`: đạt. Không chạy lại toàn bộ suite cho thay đổi CSS này.
- Đã rà `git status`, `git diff`, `git diff --cached`: vùng stage trống, các thay đổi tìm kiếm Khuyến mãi trước đó giữ riêng.

Codex hỗ trợ rà CSS, đồng bộ kiểu chữ và chạy kiểm tra. Khai báo AI nằm tại hồ sơ riêng này để không trộn vào `AI_USAGE_LOG.md` đang có thay đổi độc lập chưa commit. Người dùng tự stage/commit; không stage, commit, push hoặc tạo PR trong lượt này.
