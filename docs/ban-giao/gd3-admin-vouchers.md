# Bàn giao giao diện Voucher — GĐ3

Ngày 13/12/2026; nhánh feature/admin-assets-gd3, base b6bc440. Giữ commit Tài nguyên 4c3f9c9 và #print b6bc440 (đã xác nhận cả hai là tổ tiên của HEAD). Người dùng đã giao rà/commit riêng Voucher và điều hướng, sau đó đồng bộ origin/main; dừng trước push/PR. URL: http://127.0.0.1:3114/admin.html#vouchers.

Theo yêu cầu commit mới nhất: Bán hàng gồm Đơn hàng/Thanh toán/Vận chuyển/Khuyến mãi; mục Khuyến mãi là Voucher, giữ href="#vouchers" và data-admin-link="vouchers". Danh mục sản phẩm gồm Danh mục/Sản phẩm/Sản phẩm khuyến mãi; Khách hàng gồm Người dùng/Đánh giá. Danh mục mở #categories, Sản phẩm khuyến mãi mở #promotions: hai panel riêng hiện “Chức năng đang được hoàn thiện.”, không thêm chức năng/API. Không dùng nút Sắp có/disabled.

## Thay đổi

Tiếp nối yêu cầu đồng bộ tiêu đề/breadcrumb toàn Admin: `js/admin/shell.js` thêm breadcrumb ngoài root module để không mất khi render; giữ breadcrumb danh sách/chi tiết Sản phẩm, bỏ breadcrumb trùng trong module Voucher. `css/admin.css` dùng màu nhấn thương hiệu var(--accent) cho tiêu đề chính và định dạng breadcrumb chung. Không đổi API/nghiệp vụ. Kiểm tra mới:47 ca shell/header/Voucher/print/Assets/Orders và12 ca Admin Sản phẩm đạt; Edge headless1366/768/390 xác nhận14 tiêu đề h1 đúng màu và mọi panel có breadcrumb, Voucher vẫn3/2/1cột và không tràn ngang. Chưa thiết bị thật. Chưa stage/commit.

- `admin.html`: panel/CSS Voucher, nhóm và nhãn sidebar, hai panel placeholder được giao và ngữ nghĩa breadcrumb Sản phẩm.
- `js/admin/shell.js`, `css/admin.css`, `backend/tests/admin-shell.test.js`: breadcrumb/tiêu đề chung, thứ tự nhóm, URL và điều hướng desktop/mobile.
- `js/admin/vouchers.js`: danh sách thẻ, tìm mã, lọc trạng thái/loại/thời gian, xem chi tiết, tạo/sửa, xác nhận tạm ngừng/kích hoạt/xóa; skeleton, rỗng, lỗi và retry. Dữ liệu lỗi lưu giữ nguyên, nút bị khóa khi gửi, 401/403 ẩn dữ liệu và thao tác. Đổi panel loại phản hồi cũ và đóng dialog.
- `css/admin-vouchers.css`: thẻ 3/2/1 cột; palette theo ảnh, font local, dialog/form responsive, focus/giảm chuyển động; chỉ scope Voucher.
- `backend/tests/admin-vouchers-ui.test.js`: test Node/jsdom, không SQL.
- `backend/tests/admin-vouchers-browser.cjs`: kiểm tra Edge headless trên server loopback riêng với dữ liệu tổng hợp; chỉ GET mô phỏng, không đọc session/profile thật hay sửa dữ liệu thử hiện có. Chạy `node backend/tests/admin-vouchers-browser.cjs`; ảnh và profile tạm nằm ngoài repository, đường dẫn được in khi chạy. Có thể cần quyền thực thi browser ngoài sandbox.
- Kế hoạch và AI log tại `docs/superpowers/plans/2026-12-13-admin-vouchers.md`, `docs/ai-usage/lam-phu-cuong/gd3-admin-vouchers.md`.

API không có tên chương trình, người tạo, cập nhật cuối hoặc giảm vận chuyển nên UI không tạo dữ liệu giả theo các trường đó trong ảnh. Kích hoạt lại dùng PUT hiện có và giữ đầy đủ điều kiện voucher. Hết hạn/chưa hiệu lực/hết lượt là trạng thái hiển thị/lọc; công tắc phản ánh thiết lập active/paused, không tự gia hạn hay tăng giới hạn. Backend vẫn quyết định voucher hợp lệ và chặn xóa mã đã sử dụng. Không sửa backend/SQL/schema.

## Kiểm chứng và giới hạn

44/44 ca Node/jsdom/HTTP mock đạt: 10 ca Voucher, 11 shell và hồi quy header/Orders/Assets/print. Các ca mới kiểm tra hiển thị an toàn, số lượt/không giới hạn, lọc, chi tiết, body kích hoạt, POST/PUT, giờ Việt Nam sang UTC, ngày không hợp lệ, trùng mã, xóa409, xác nhận/hủy, chặn gửi lặp, mất quyền, phản hồi chậm và retry chỉ đọc sau mutation đã thành công.

Edge headless với dữ liệu tổng hợp đạt 1366px=3 cột, 768px=2 cột, 390px=1 cột; không tràn ngang. Ba loại dialog là native modal, không tràn chiều ngang trên ba viewport. Đã xem ảnh desktop và form390. jsdom chỉ mô phỏng open/close do thiếu dialog API; phép thử Edge bổ sung kiểm tra modality thật. Lần chạy browser trong sandbox timeout; chạy cùng phép thử với quyền đã cấp đạt. Không kiểm thử bằng iPad/điện thoại thật; không ghi SQL/R2, không kiểm chứng mutation bằng API/DB thật trong lượt UI này. Không chạy toàn suite, chưa dùng Node24 (runtime local Node26).

## Tự thử

1. Đăng nhập Admin hiện có, vào URL local. Kiểm tra desktop/iPad/điện thoại; chuyển Voucher/Assets/print/Orders để kiểm tra shell giữ nguyên.
2. Tìm mã, kết hợp bộ lọc và đặt lại; tìm không có kết quả. Với danh sách trống, thử nút tạo ở trạng thái rỗng.
3. Chi tiết: trần giảm, phạm vi sản phẩm, giới hạn tài khoản, tổng lượt/còn lại và thời gian theo giờ Việt Nam. Mở menu ba chấm, sửa rồi hủy; Escape đóng và trả focus.
4. Nếu muốn ghi dữ liệu thử: tạo mã riêng, sửa giá trị/thời gian/giới hạn, tạm ngừng/kích hoạt có xác nhận; kiểm tra tải lại vẫn đúng. Xóa chỉ mã chưa sử dụng; mã đã sử dụng phải hiển thị lỗi và giữ nguyên thẻ.
5. Thử trùng mã, ngày kết thúc trước bắt đầu, phạm vi sản phẩm không hợp lệ; lỗi lưu giữ nội dung form. Thử offline rồi retry; nếu ghi đã thành công nhưng tải lại lỗi thì retry chỉ tải danh sách.

## Phạm vi commit đã rà

Đúng11 đường dẫn: admin.html; js/admin/vouchers.js; js/admin/shell.js; css/admin-vouchers.css; css/admin.css; backend/tests/admin-vouchers-ui.test.js; backend/tests/admin-vouchers-browser.cjs; backend/tests/admin-shell.test.js; docs/ban-giao/gd3-admin-vouchers.md; docs/ai-usage/lam-phu-cuong/gd3-admin-vouchers.md; docs/superpowers/plans/2026-12-13-admin-vouchers.md.

Tên commit được giao: feat(admin): refresh voucher UI and reorganize navigation.

Kiểm tra trước commit:59/59 ca Voucher/shell/header/print/Assets/Orders/Sản phẩm đạt, check564JS/1048liên kết đạt, build357file, git diff --check đạt. Rà11đường dẫn không thấy giá trị secret cấu hình local trong nội dung đề xuất. Kết quả đồng bộ main được ghi tiếp sau khi hoàn tất.

Giữ ngoài commit và không xóa: backend/.env.auth-local; backend/database/migrations/admin-assets-local-login.sql; ba script Assets local capture/inspect/probe; ảnh docs/kiem-thu/bang-chung/admin-assets/; docs/kiem-thu/bang-chung/admin-print/local-api-results.json; docs/superpowers/plans/2026-12-12-admin-assets.md; đầu ra build, ảnh/profile browser trong TEMP và dữ liệu thử hiện có. Không chạy SQL/migration, không ghi DB/R2 trong lượt commit/tích hợp này.

## Đồng bộ main sau commit Voucher

Commit Voucher:6edc14d6c7a3f9e565eb90f23e87a99a6be28259, đúng11đường dẫn đã rà; cached check đạt. Sau đó fetch origin/main tại ccaac2cf1e16a166409047e5d310d88aa3dc7ff9 và merge vào nhánh hiện tại, giữ lịch sử hai commit Tài nguyên/#print. Git tự hợp nhất, không có file unmerged. Hai file từng báo nguy cơ đã được rà riêng:

- backend/src/models/designs/design.model.js giữ combo_group_id của main ở listOwnedDesigns và điều kiện license_status=confirmed của Tài nguyên.
- js/studio/page.js giữ luồng Photobooth/preview/chỉnh sửa SP8 của main; diff so main chỉ còn phần loadStudioCatalog/font/sticker và registerHistoricalStickers của Tài nguyên.

Kiểm tra tích hợp phát hiện js/admin/index.js vẫn re-export downloadApprovedPrint placeholder đã bị thay ở commit #print. Đối chiếu toàn bộ tham chiếu không có nơi khác gọi hàm cũ; sửa đúng dòng export sang mountAdminPrint. Ca import frontend từ thất bại thành đạt, không thay hành vi tải PNG.

Sau sửa:230ca gồm228đạt/0lỗi/2TODO sẵn có ở studio-workflow (ca giỏ hàng cần môi trường/phụ thuộc SQL, không nạp cấu hình thật để chạy). Phạm vi: Admin Voucher/shell/header/Orders/products/assets/print; Studio page/workflow/scope/prototype/assets; designs persistence/export; product handoff/account designs/frontend. Check568JS/1048liên kết đạt; build367file; diff/cached whitespace check đạt.14file local/cấu hình đã so SHA-256 trước và sau merge, không đổi. Chưa chạy toàn suite hoặc SQL/Azure/R2/thiết bị thật.

PR49 được kiểm tra lại qua GitHub API công khai sau fetch:open, merged=false, head07879035cc6b1e924d56c09e85bd1e2b7f185eaa. origin/main và nhánh local chưa có route print-files; tải PNG sản xuất vẫn chờ PR49. Không lấy preview hay đọc object R2 thay cho nghiệm thu tải file. SP7 vẫn chờ PNG có QR; chưa API bắt đầu sản xuất/retry. Không push/mở PR trong lượt này.


## UI cuối và bản chuẩn bị commit — 13/12/2026

URL nghiệm thu cuối: http://127.0.0.1:3119/admin.html#dashboard, dùng sidebar đến màn tương ứng. Giữ Voucher thuộc Bán hàng, nhãn Voucher/#vouchers, không breadcrumb; tiêu đề đồng bộ font/màu/cỡ/vị trí theo Voucher. Tài nguyên có thống kê gọn/cách mô tả; các nút Voucher và tiêu đề dialog dùng màu đậm đã duyệt. Bản sạch, cách tách PR phụ thuộc và bằng chứng cuối: [bàn giao tích hợp](gd3-admin-integration-ready.md). Chưa stage/commit/push.
