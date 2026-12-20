# Nhãn bộ lọc vận chuyển Admin — 18/12/2026

- Đổi lựa chọn rỗng “Tất cả” thành “Trạng thái giao”; vẫn có nghĩa không giới hạn trạng thái.
- Chuyển hướng dẫn tìm mã đơn, mã vận đơn hoặc số điện thoại thành placeholder mờ, tự ẩn khi nhập. Ô từ khóa rộng tối đa 400 px, co theo chiều rộng khả dụng.
- Bỏ nhãn phía trên hai ô, giữ `aria-label`. Giữ nút Lọc, quy tắc kiểm tra từ khóa và hợp đồng API.
- Môi trường: Windows, Node.js v26.13.1, JSDOM/API mock; không gọi SQL/Azure hoặc ghi dữ liệu thật.
- `node --test backend/tests/admin-payments-shipping-ui.test.js backend/tests/admin-payments-shipping-mount.test.js`: 25/25 đạt. Đã rà `git status`, `git diff`; `git diff --check` đạt.
- Chưa kiểm tra trực quan trên trình duyệt.

AI hỗ trợ: Codex sửa giao diện, chạy kiểm tra và ghi hồ sơ theo yêu cầu người dùng. Thành viên phụ trách rà trước khi nghiệm thu.

## Tự lọc khi chọn trạng thái giao

- Theo yêu cầu bổ sung, bỏ nút Lọc. Chọn trạng thái sẽ kiểm tra từ khóa rồi tải trang 1 với bộ lọc mới; chọn lại “Trạng thái giao” bỏ điều kiện trạng thái.
- Ô từ khóa tìm bằng Enter. Tạm khóa ô trạng thái khi tải và mở lại khi hoàn tất, kể cả lỗi. Giữ cơ chế tải lại sau cập nhật vận chuyển.
- `node --test backend/tests/admin-payments-shipping-ui.test.js backend/tests/admin-payments-shipping-mount.test.js backend/tests/admin-payments-shipping.test.js`: 38/38 đạt. Kiểm tra JSDOM bổ sung đạt: không có nút Lọc; chọn trạng thái từ trang 2 tự tải trang 1; khóa/mở lựa chọn khi tải; xóa điều kiện trạng thái; submit tìm từ khóa. API mock, không gọi Azure.
- Chưa kiểm tra trực quan trên trình duyệt.

## Vị trí bộ lọc

- Đưa ô tìm kiếm lên trước ô trạng thái trong DOM để thứ tự bàn phím khớp bố cục.
- Dùng `justify-content: space-between` cho riêng bộ lọc vận chuyển: từ khóa ở mép trái, trạng thái giao ở mép phải. Giữ cách xếp cột trên màn nhỏ và xử lý lọc hiện hành.
- `node --test backend/tests/admin-payments-shipping-ui.test.js backend/tests/admin-payments-shipping-mount.test.js`: 25/25 đạt trên Node.js v26.13.1, API mock/JSDOM. Đã rà `git status`, `git diff`; `git diff --check` đạt.
- Chưa kiểm tra trực quan trên trình duyệt.

## Icon tìm kiếm vận chuyển

- Thêm nút submit dạng icon kính lúp ở mép phải ô từ khóa; dùng cùng kiểu icon tìm kiếm thanh toán. Chừa khoảng trống bên phải nội dung nhập và giữ tên truy cập, tooltip, viền focus.
- Bấm icon hoặc Enter dùng xử lý tìm kiếm hiện hành; giữ tự lọc trạng thái. Tạm khóa icon trong lúc tải, cùng ô trạng thái.
- `node --test backend/tests/admin-payments-shipping-ui.test.js backend/tests/admin-payments-shipping-mount.test.js`: 25/25 đạt (Node.js v26.13.1, JSDOM/API mock). Kiểm tra JSDOM bổ sung đạt: click icon gửi từ khóa, khóa/mở nút khi tải, tìm rỗng, chặn từ khóa sai và tự lọc trạng thái. Không gọi Azure. Đã rà `git status`, `git diff`; `git diff --check` đạt.
- Chưa kiểm tra trực quan trên trình duyệt.

## Căn đều nút Cập nhật và Lịch sử

- Hai nút trong cột thao tác vận chuyển dùng cùng chiều rộng 88 px (gồm padding và border), căn giữa nội dung theo hai chiều. Giữ khoảng cách dọc 8 px và sự kiện click hiện có.
- `node --test backend/tests/admin-payments-shipping-ui.test.js backend/tests/admin-payments-shipping-mount.test.js`: 25/25 đạt trên Node.js v26.13.1, JSDOM/API mock; gồm cập nhật và xem lịch sử vận chuyển. Đã rà `git status`, `git diff`; `git diff --check` đạt.
- Chưa kiểm tra trực quan trên trình duyệt.

## Nền hàng tiêu đề vận chuyển

- Tô nền hồng nhạt `#fcf2f4` cho các ô trong `thead` của bảng vận chuyển, cùng màu bảng thanh toán và đơn hàng. Thay đổi chỉ áp dụng cho tiêu đề bảng.
- `node --test backend/tests/admin-payments-shipping-ui.test.js backend/tests/admin-payments-shipping-mount.test.js`: 25/25 đạt trên Node.js v26.13.1 với JSDOM/API mock. Đã rà `git status`, `git diff`; `git diff --check` đạt.
- Chưa kiểm tra trực quan trên trình duyệt.

## Tăng chiều cao hàng tiêu đề vận chuyển — 18/12/2026

- Tăng padding dọc của ô tiêu đề từ 8px lên 12px, giúp hàng cao hơn 8px; chỉ áp dụng `thead` của bảng Vận chuyển. Giữ chữ, nền, padding ngang và các hàng dữ liệu.
- Node.js 24.24.0; 25/25 test `admin-payments-shipping-ui.test.js` và `admin-payments-shipping-mount.test.js` đạt. `npm run check`, `npm run build` và `git diff --check` đạt; đã rà status/diff/cached, chưa stage.
- Edge headless với fixture tại 1366, 768 và 390px xác nhận padding dọc tiêu đề Vận chuyển tăng 8px → 12px; kiểu chữ, nền, padding ngang, thân bảng và các bảng khác không đổi. Minh chứng: `D:/Temp/memoria-table-headers-kbU0IE/verification.json`. Không dùng phiên thật hoặc ghi SQL/Azure.
- Codex hỗ trợ chỉnh CSS và kiểm tra; khai báo tại hồ sơ này để không trộn vào `AI_USAGE_LOG.md` đang có thay đổi riêng chưa commit. Người dùng tự stage/commit.
