# Nhật ký sử dụng AI — Memoria Lab

## Điều chỉnh khung đơn hàng khi thanh toán

- Codex hỗ trợ bỏ vùng cuộn riêng, thống nhất cách xem thêm sản phẩm và kiểm tra hồi quy trên ba kích thước bằng Chrome. [Hồ sơ kiểm thử](docs/kiem-thu/checkout-order-summary.md).
- Codex hỗ trợ giữ khung đơn hàng bên phải khi cuộn xuống VNPay. Kiểm tra cả trường hợp khung vừa màn hình, mở danh sách dài và thay đổi chiều cao cửa sổ. [Kết quả kiểm tra tại bước VNPay](docs/kiem-thu/checkout-order-summary.md#giữ-toàn-bộ-khung-đơn-hàng-khi-cuộn-đến-vnpay).

## Sắp xếp hồ sơ GitHub theo repo mẫu

- Codex đối chiếu repo mẫu, sắp xếp lại README, gom bộ hướng dẫn vào `docs/ai-development-skills/` và chuyển các bản sao dùng để nhận diện skill sang cách tạo local. Bản nguồn, giấy phép và nội dung khai báo AI được dẫn từ tài liệu nhóm. Phạm vi kiểm tra gồm cây tệp Git, liên kết tài liệu, đầu ra build và kiểm thử hồi quy.

## Đồng bộ tài liệu bàn giao sau PR #113

- Codex đối chiếu tài liệu repo với bản đã merge, ảnh xác minh Azure, hồ sơ kiểm thử và bảng phân công Word. Cập nhật danh mục khai báo và prompt đại diện theo các bản ghi có sẵn.

## 20/12/2026 — Rà và sửa luồng xóa tài khoản

- Codex rà PR #113, bổ sung kiểm tra đơn chưa kết thúc và trang kỷ niệm còn chia sẻ, tách hạn OTP khỏi thời gian chờ gửi lại và kiểm tra hồi quy. [Hồ sơ kiểm thử](docs/kiem-thu/account-otp-social.md#điều-kiện-xóa-tài-khoản-trong-pr-113).

## 20/12/2026 — Bổ sung và Việt hóa chú giải mã nguồn

- Codex hỗ trợ rà 842 tệp mã, bổ sung hoặc Việt hóa chú giải ở 120 tệp và đối chiếu mã trước/sau để giữ nguyên xử lý. [Danh sách tệp và hồ sơ kiểm tra](docs/kiem-thu/vietnamese-source-comments.md).

## 20/12/2026 — Chỉnh khối gợi ý, FAQ và tiêu đề tab

- Codex hỗ trợ rà và sửa bố cục với lý do gợi ý dài, làm nổi bật nút Xem chi tiết, sắp xếp lại FAQ, Việt hóa chú thích và chuẩn hóa thứ tự tiêu đề tab. [Hồ sơ kiểm thử](docs/kiem-thu/home-recommendations-faq-titles.md).

## 20/12/2026 — Tích hợp chân trang dùng chung trong PR #108

- Codex hỗ trợ xử lý xung đột với main, ghép chân trang vào HTML khi build hoặc chạy local và kiểm tra các liên kết dự phòng khi API lỗi. [Hồ sơ kiểm thử](docs/kiem-thu/site-brand-consistency-2026-12-13.md#kiểm-tra-tích-hợp-pr-108-ngày-20122026).

## 20/12/2026 — Sửa kiểm thử HTML của PR #109

- Codex cập nhật nhánh Sáng tạo từ `main`, sửa bộ so sánh HTML để bỏ qua chú thích ở bốn trang, và chạy kiểm tra đối chứng khi đổi tiêu đề thật. [Hồ sơ kiểm thử](docs/kiem-thu/nghiem-thu/vanh-thiet-ke-studio.md#kiểm-tra-tích-hợp-pr-109-ngày-20122026).

## 20/12/2026 — Tích hợp PR #107 với main

- Codex hỗ trợ xử lý hai tệp xung đột và chạy kiểm thử hồi quy Giỏ hàng, Checkout, voucher và Dashboard. [Hồ sơ kiểm thử](docs/kiem-thu/nghiem-thu/quyen-gio-hang-don-hang.md#kiểm-tra-tích-hợp-pr-107-ngày-20122026).

## 20/12/2026 — Gỡ đăng nhập và liên kết Facebook

- Codex rà các bên gọi OAuth, gỡ cấu hình và xử lý Facebook, rồi kiểm tra lại API cùng giao diện Google và OTP. Phạm vi và kết quả kiểm thử được ghi trong [hồ sơ xác thực](docs/kiem-thu/account-otp-social.md#gỡ-đăng-nhập-facebook-ngày-20122026).

## 18/12/2026 — Đối chiếu đầy đủ nhánh cải tiến Admin của Lâm Phú Cường

- [Bản khai báo và bảng đối chiếu 30 commit](docs/ai-usage/lam-phu-cuong/admin-improvements-2026-12-18.md) dẫn tới các khai báo đã có, bổ sung phần Việt hóa chú thích và ổn định kiểm thử Dashboard còn thiếu hồ sơ trong repo; không khai báo lặp các cải tiến đã ghi đầy đủ.
- [Rà cuối nhánh](docs/kiem-thu/admin-improvements-final-review.md) phân biệt kết quả từng mốc, kiểm tra mới trên Node 24, sáu file local ban đầu và xung đột với main. Codex hỗ trợ rà Git/mã/tài liệu và chạy kiểm tra; không sửa lịch sử, khai báo thành viên khác hoặc ghi database production.

## 18/12/2026 — Icon tìm kiếm Khuyến mãi Admin

- Codex hỗ trợ thu ngắn ô tìm kiếm, chuyển icon sang mép phải thành nút submit, dùng handler tìm kiếm sẵn có.
- Tệp mã: `admin.html`, `css/admin-promotions.css`. Kết quả và giới hạn tại [hồ sơ kiểm thử](docs/kiem-thu/admin-promotion-search-icon.md).

## 18/12/2026 — Dọn API duyệt thiết kế đã lỗi thời

- Codex hỗ trợ rà bên gọi, gỡ ba route 501 cùng sáu file khung backend và một module khung frontend không dùng, dọn import/export, module-manifest và tài liệu tham chiếu. Giữ schema, trạng thái lịch sử và các luồng hủy/thanh toán/sản xuất/tải file.
- Kiểm thử dùng mock/local HTTP, không ghi Azure hoặc production. Kết quả và giới hạn tại [hồ sơ kiểm thử](docs/kiem-thu/obsolete-design-endpoints.md).

## 18/12/2026 — Viền focus tìm kiếm sản xuất

- Codex hỗ trợ bỏ khung focus riêng quanh phần nhập chữ và chuyển viền focus sang toàn bộ ô tìm kiếm sản xuất, gồm icon, bằng `:focus-within`.
- Tệp mã: `css/admin-print.css`. Kiểm chứng tại [hồ sơ kiểm thử](docs/kiem-thu/admin-print-search-icon.md).

## 18/12/2026 — Icon tìm kiếm công việc sản xuất

- Codex hỗ trợ bỏ nút chữ Tìm kiếm, đặt icon kính lúp ở mép phải trong ô tìm kiếm sản xuất và dùng lại submit hiện có để áp dụng từ khóa khi click hoặc Enter.
- Tệp mã: `js/admin/print.js`, `css/admin-print.css`. Kiểm chứng tại [hồ sơ kiểm thử](docs/kiem-thu/admin-print-search-icon.md).

## 18/12/2026 — Đậm chữ tiêu đề bảng sản xuất

- Codex hỗ trợ tăng font-weight của hàng tên cột trong bảng công việc sản xuất từ 500 lên 700.
- Tệp mã: `css/admin-print.css`. Kiểm chứng tại [hồ sơ kiểm thử](docs/kiem-thu/admin-print-stat-layout.md).

## 18/12/2026 — Thẻ thống kê thiết kế và sản xuất

- Codex hỗ trợ đổi bốn thẻ thống kê sản xuất sang nền trắng, số màu đen cùng trang Tài nguyên, căn số bên phải và tăng nhẹ cỡ chữ; màn nhỏ dùng số căn phải trên dòng riêng.
- Tệp mã: `css/admin-print.css`. Kiểm chứng tại [hồ sơ kiểm thử](docs/kiem-thu/admin-print-stat-layout.md).

## 18/12/2026 — Căn số và tăng chữ thẻ thống kê tài nguyên

- Codex hỗ trợ căn số bên phải ba thẻ thống kê Tài nguyên, tăng nhẹ cỡ nhãn và số. Màn nhỏ giữ số ở mép phải trên dòng riêng để tránh chật nội dung.
- Tệp mã: `css/admin-assets.css`. Kiểm chứng tại [hồ sơ kiểm thử](docs/kiem-thu/admin-assets-stat-layout.md).

## 18/12/2026 — Vị trí tìm kiếm và tổng tài khoản

- Codex hỗ trợ đưa ô tìm kiếm người dùng sang mép trái và ô Tổng tài khoản sang mép phải, giữ kích thước hiện có và thứ tự tìm kiếm trước thống kê trên màn nhỏ.
- Tệp mã: `js/admin/users.js`, `css/admin-users.css`. Kiểm chứng tại [hồ sơ kiểm thử](docs/kiem-thu/admin-user-toolbar-layout.md).

## 18/12/2026 — Đồng bộ nút quay lại danh sách sản phẩm

- Codex hỗ trợ dùng chung kiểu nút đỏ theo màu tiêu đề, chữ trắng và khoảng cách dưới 1rem cho cả Quay lại danh sách và Quay lại chi tiết; bỏ dấu ‹ khỏi markup chung.
- Tệp mã: `admin.html`, `js/admin/product-detail.js`, `css/admin-product-detail.css`. Kiểm chứng tại [hồ sơ kiểm thử](docs/kiem-thu/admin-product-edit-back-button.md).

## 18/12/2026 — Nút quay lại trên trang sửa sản phẩm

- Codex hỗ trợ ẩn dấu ‹ trong trang sửa sản phẩm, đổi “Quay lại chi tiết” thành nút có nền/viền cùng biến màu tiêu đề, chữ trắng và cách nội dung bên dưới 1rem. Giữ đường dẫn quay lại đúng sản phẩm.
- Tệp mã: `js/admin/product-detail.js`, `css/admin-product-detail.css`. Kiểm chứng tại [hồ sơ kiểm thử](docs/kiem-thu/admin-product-edit-back-button.md).

## 18/12/2026 — Icon tìm kiếm sản phẩm

- Codex hỗ trợ chuyển icon tìm kiếm sản phẩm sang mép phải và đổi thành nút submit; click áp dụng tìm kiếm qua xử lý hiện có, về trang 1 và hủy lượt tìm đang chờ.
- Tệp mã: `admin.html`, `css/admin-products.css`. Kiểm chứng tại [hồ sơ kiểm thử](docs/kiem-thu/admin-product-search-icon.md).

## 18/12/2026 — Viền focus ô tìm voucher

- Codex hỗ trợ bỏ viền focus riêng của input và chuyển hiệu ứng sang toàn bộ ô tìm voucher bằng `:focus-within`, gồm phần icon; viền nằm trong đúng khung ô tìm kiếm.
- Tệp mã: `css/admin-vouchers.css`. Kiểm chứng tại [hồ sơ kiểm thử](docs/kiem-thu/admin-voucher-search-focus.md).

## 18/12/2026 — Icon tìm kiếm danh mục

- Codex hỗ trợ chuyển icon tìm kiếm danh mục sang mép phải, đổi thành nút submit để áp dụng từ khóa khi click hoặc Enter; giữ lọc khi nhập và tên truy cập của ô tìm kiếm.
- Tệp mã: `admin.html`, `css/admin-categories.css`, `js/admin/categories.js`. Kiểm chứng tại [hồ sơ kiểm thử](docs/kiem-thu/admin-category-search-icon.md).

## 18/12/2026 — Bỏ dấu đóng thẻ chỉnh sửa voucher

- Codex hỗ trợ ẩn dấu × ở góc phải biểu mẫu khi chỉnh sửa voucher; giữ nút Hủy phía dưới và nút đóng khi tạo mới.
- Tệp mã: `js/admin/vouchers.js`. Kiểm chứng tại [hồ sơ kiểm thử](docs/kiem-thu/admin-voucher-edit-close.md).

## 18/12/2026 — Nền hàng tiêu đề vận chuyển

- Codex hỗ trợ tô nền hồng nhạt `#fcf2f4` cho hàng tiêu đề bảng vận chuyển, cùng màu bảng thanh toán và đơn hàng.
- Tệp mã: `css/admin-payments-shipping.css`. Kiểm chứng tại [hồ sơ kiểm thử](docs/kiem-thu/admin-shipping-filters.md).

## 18/12/2026 — Căn đều nút thao tác vận chuyển

- Codex hỗ trợ đặt hai nút “Cập nhật” và “Lịch sử” cùng chiều rộng 88 px, căn giữa nội dung và giữ khoảng cách giữa các nút.
- Tệp mã: `css/admin-payments-shipping.css`. Kiểm chứng tại [hồ sơ kiểm thử](docs/kiem-thu/admin-shipping-filters.md).

## 18/12/2026 — Icon tìm kiếm vận chuyển

- Codex hỗ trợ thêm icon tìm kiếm ở mép phải ô từ khóa vận chuyển; bấm icon dùng submit hiện có, giữ tìm bằng Enter và tự lọc trạng thái.
- Tệp mã: `js/admin/shipping.js`, `css/admin-payments-shipping.css`. Kiểm chứng tại [hồ sơ kiểm thử](docs/kiem-thu/admin-shipping-filters.md).

## 18/12/2026 — Vị trí bộ lọc vận chuyển

- Codex hỗ trợ đưa ô từ khóa sang mép trái và ô trạng thái giao sang mép phải, đồng bộ thứ tự DOM/bàn phím với bố cục. Giữ cơ chế lọc hiện có.
- Tệp mã: `js/admin/shipping.js`, `css/admin-payments-shipping.css`. Kiểm chứng tại [hồ sơ kiểm thử](docs/kiem-thu/admin-shipping-filters.md).

## 18/12/2026 — Tự lọc trạng thái giao

- Codex hỗ trợ bỏ nút Lọc, áp dụng bộ lọc vận chuyển từ trang 1 ngay khi chọn trạng thái. Ô từ khóa tiếp tục tìm bằng Enter; tạm khóa lựa chọn trong lúc tải để tránh bỏ sót thao tác đổi trạng thái.
- Tệp mã: `js/admin/shipping.js`. Kiểm chứng tại [hồ sơ kiểm thử](docs/kiem-thu/admin-shipping-filters.md).

## 18/12/2026 — Nhãn bộ lọc vận chuyển

- Codex hỗ trợ thay “Tất cả” bằng “Trạng thái giao”, đưa hướng dẫn tìm kiếm vào placeholder mờ và giữ tên truy cập cho các ô. Giá trị lọc và xử lý tìm kiếm giữ nguyên.
- Tệp mã: `js/admin/shipping.js`, `css/admin-payments-shipping.css`. Kiểm chứng tại [hồ sơ kiểm thử](docs/kiem-thu/admin-shipping-filters.md).

## 18/12/2026 — Nền hover icon chi tiết thanh toán

- Codex hỗ trợ sửa độ ưu tiên CSS của nút chi tiết thanh toán để hover/focus dùng nền hồng nhạt, giữ icon màu nhấn và không bị kiểu nút dùng chung ghi đè.
- Tệp mã: `css/admin-payments-shipping.css`. Kiểm chứng và giới hạn tại [hồ sơ kiểm thử](docs/kiem-thu/admin-payment-filters.md).

## 18/12/2026 — Icon chi tiết thanh toán

- Codex hỗ trợ thay chữ trên nút xem chi tiết thanh toán bằng icon mắt cùng hình và kích thước với bảng đơn hàng; giữ tên truy cập, tooltip và sự kiện mở chi tiết cũ.
- Tệp mã: `js/admin/payments.js`, `css/admin-payments-shipping.css`. Kiểm chứng tại [hồ sơ kiểm thử](docs/kiem-thu/admin-payment-filters.md).

## 18/12/2026 — Hàng tiêu đề bảng thanh toán

- Codex hỗ trợ đổi tên cột “Thao tác” thành “Chi tiết” và tô nền hồng nhạt `#fcf2f4` cho hàng tiêu đề bảng thanh toán, cùng màu bảng đơn hàng.
- Tệp mã: `js/admin/payments.js`, `css/admin-payments-shipping.css`. Kiểm tra và giới hạn tại [hồ sơ kiểm thử](docs/kiem-thu/admin-payment-filters.md).

## 18/12/2026 — Khoảng cách và icon tìm kiếm thanh toán

- Codex hỗ trợ tách hàng bộ lọc khỏi khung vàng 20 px, thêm icon tìm kiếm bên phải ô từ khóa và nối thao tác click qua submit biểu mẫu hiện có.
- Tệp mã: `js/admin/payments.js`, `css/admin-payments-shipping.css`. Kiểm tra 38 ca mock và thao tác icon qua JSDOM; giới hạn tại [hồ sơ kiểm thử](docs/kiem-thu/admin-payment-filters.md).

## 18/12/2026 — Căn phải và tự lọc thanh toán Admin

- Codex hỗ trợ đặt ô tìm kiếm ở mép trái, hai ô trạng thái sát mép phải theo yêu cầu điều chỉnh; bỏ nút Lọc, tự lọc khi đổi lựa chọn và bỏ qua phản hồi cũ khi đổi liên tiếp.
- Đưa hướng dẫn tìm kiếm vào placeholder mờ, chuyển tên hai bộ lọc vào lựa chọn mặc định và giữ tên truy cập cho các ô.
- Tệp mã: `js/admin/payments.js`, `css/admin-payments-shipping.css`. Kiểm tra và giới hạn ghi tại [hồ sơ kiểm thử](docs/kiem-thu/admin-payment-filters.md).

## 18/12/2026 — Rút ngắn ô tìm kiếm và tìm bằng icon

- Codex hỗ trợ giới hạn chiều rộng ô tìm kiếm đơn hàng, chuyển icon sang mép phải và áp dụng tìm kiếm khi bấm icon hoặc Enter theo yêu cầu mới.
- Bỏ tự tìm sau 300 ms; giữ lọc trạng thái/ngày khi thay đổi. Kiểm tra bằng API giả lập và JSDOM, kết quả tại [hồ sơ kiểm thử](docs/kiem-thu/admin-order-filter-layout.md#điều-chỉnh-tiếp-theo--tìm-bằng-icon).

## 18/12/2026 — Điều chỉnh bộ lọc đơn hàng Admin

- Codex hỗ trợ bỏ nút Tìm kiếm, căn hai ô trạng thái sang phải và cho ô từ khóa tự lọc sau 300 ms theo yêu cầu người dùng.
- Tệp mã: `js/admin/orders.js`, `css/admin-orders.css`. Kết quả và giới hạn kiểm chứng: [hồ sơ kiểm thử](docs/kiem-thu/admin-order-filter-layout.md).

Tổng hợp từ 65 bản khai báo của 8 thành viên tại [docs/ai-usage](docs/ai-usage/), gồm các giai đoạn đã nộp và bản đối chiếu bổ sung của Cường ngày 18/12/2026. Kết quả bên dưới phản ánh môi trường và thời điểm ghi trong từng bản khai báo. Link nguồn dẫn tới phần yêu cầu, công cụ, kết quả và giới hạn mà thành viên đã ghi.

## Tổng hợp theo thành viên

| Thành viên | Công việc có AI hỗ trợ | Ví dụ về kiểm chứng hoặc giới hạn đã ghi | Số bản khai báo |
| --- | --- | --- | --- |
| Trần Lâm Huy | ERD, giao diện cửa hàng, Liên hệ, QR SP7, quy cách ảnh, giá bản in và điều phối tích hợp các PR. | Kiểm tra cấu trúc XML và đối chiếu ERD với metadata SQL. [Bản ghi](docs/ai-usage/tran-lam-huy/gd2-database-erd.md) | 25 |
| Nguyễn Hoàng Kim Anh | Dữ liệu tám sản phẩm, API và giao diện sản phẩm, luồng chuyển ảnh tới Studio. | Ghi nhận 10/10 ca chuyển luồng đạt. Một số ca tích hợp giỏ và SQL chưa xác minh tại mốc đó. [Bản ghi](docs/ai-usage/nguyen-hoang-kim-anh/gd3-tich-hop-va-kiem-thu.md) | 3 |
| Vương Thị Anh (Vanh) | Lưu phiên bản thiết kế, Studio, Photobooth, xem trước và luồng SP8. | Ghi nhận kiểm tra camera và thao tác thêm giỏ trên trình duyệt thử. Môi trường tĩnh dùng lưu tạm cho giỏ và bản nháp. [Bản ghi](docs/ai-usage/vuong-thi-anh/gd3-sang-tao-photobooth.md) | 13 |
| Nguyễn Ngọc Thuý Quyên | Figma, giỏ hàng, checkout, tạo đơn, nâng cấp giao diện giỏ và thao tác sau mua. | Thử các thao tác sau mua bằng dữ liệu mô phỏng và ghi phạm vi nâng cấp giao diện giỏ. [Sau mua](docs/ai-usage/nguyen-ngoc-thuy-quyen/gd3-noi-luong-don-hang.md) · [Nâng cấp giỏ](docs/ai-usage/nguyen-ngoc-thuy-quyen/nang-cap-giao-dien-gio-hang.md). | 7 |
| Phạm Đình Quang | Xác thực, quản lý tài khoản, OTP, Google, đóng tài khoản, Wishlist, đánh giá và người dùng trong Admin. | Kiểm tra gỡ Google, mã OTP, phiên và ẩn danh hồ sơ trên local. [Khai báo xác thực](docs/ai-usage/pham-dinh-quang/account-otp-social.md). | 15 |
| Vũ Hà Phi Yến | Email Brevo, tệp R2, ảnh, quyền tải thành phẩm QR SP7, kiểm thử triển khai và cải tiến chân trang. | Bản ghi nêu kiểm thử backend và đối chiếu route với tài liệu API. Lượt rà tài liệu SP7 không chạy migration hay gọi lại Azure, R2, Brevo. [Bản ghi](docs/ai-usage/vu-ha-phi-yen/gd3-bo-sung-metada-upload-file-email-R2.md) | 6 |
| Vũ Trọng Huy (Vũ Huy) | FAQ, gợi ý sản phẩm cá nhân hóa, vận chuyển, VNPay Sandbox, kết quả thanh toán và màn quản trị liên quan. | Đối chiếu thuật toán, API và dữ liệu gợi ý theo hành vi. [Backend gợi ý](docs/ai-usage/vu-trong-huy/gd6-de-xuat-ca-nhan-hoa-backend.md) · [Thiết kế dữ liệu](docs/ai-usage/vu-trong-huy/gd6-de-xuat-ca-nhan-hoa-database.md). | 6 |
| Lâm Phú Cường | Admin, voucher, Dashboard, tài nguyên Studio và bàn giao thành phẩm. | Verifier ghi nhận 7 mẫu, 29 tài nguyên và 9 liên kết. SQL chạy trong cơ sở dữ liệu thử riêng. [Bản ghi](docs/ai-usage/lam-phu-cuong/gd3-studio-asset-verify.md). [Đối chiếu 30 commit Admin ngày 18/12](docs/ai-usage/lam-phu-cuong/admin-improvements-2026-12-18.md). | 13 |

## Danh mục bản khai báo

Mở từng nhóm để xem đủ bản ghi. Các ví dụ prompt và yêu cầu tiêu biểu được dẫn tại [AGENTS.md](AGENTS.md#ví-dụ-prompt-và-yêu-cầu-đã-khai-báo).

<details>
<summary>Trần Lâm Huy (25 bản)</summary>

- [Nhật ký sử dụng AI — Hoàn thiện ERD cơ sở dữ liệu](docs/ai-usage/tran-lam-huy/gd2-database-erd.md)
- [Khai báo AI — Trần Lâm Huy](docs/ai-usage/tran-lam-huy/gd2-sql-readiness-logging.md)
- [Sửa PR nền GĐ2 theo phạm vi Huy điều chỉnh — 11/12/2026](docs/ai-usage/tran-lam-huy/gd2-sua-nen-pr-11-12.md)
- [Khai báo sử dụng AI — Trần Lâm Huy](docs/ai-usage/tran-lam-huy/gd2-upload-schema-compatibility.md)
- [Sử dụng AI cho quản lý danh mục sản phẩm](docs/ai-usage/tran-lam-huy/gd3-admin-danh-muc-san-pham.md)
- [Sử dụng AI cho khuyến mãi trực tiếp trên sản phẩm](docs/ai-usage/tran-lam-huy/gd3-admin-khuyen-mai-san-pham.md)
- [Khai báo hỗ trợ AI · Admin Sản phẩm · Giai đoạn 3](docs/ai-usage/tran-lam-huy/gd3-admin-san-pham.md)
- [GĐ3 — Bộ AI Development Skills](docs/ai-usage/tran-lam-huy/gd3-ai-development-skills.md)
- [Sửa PR48 và điểm nối tùy chỉnh sản phẩm](docs/ai-usage/tran-lam-huy/gd3-fix-pr48-product-routing.md)
- [Giai đoạn 3 · Giỏ hàng và giá bản in](docs/ai-usage/tran-lam-huy/gd3-gio-hang-gia-ban-in.md)
- [Giai đoạn 3 · Luồng Sáng tạo và Studio](docs/ai-usage/tran-lam-huy/gd3-luong-studio.md)
- [Giai đoạn 3 · Thanh điều hướng trên điện thoại](docs/ai-usage/tran-lam-huy/gd3-mobile-header.md)
- [Nhận diện favicon Memoria Lab](docs/ai-usage/tran-lam-huy/gd3-nhan-dien-favicon.md)
- [Cập nhật Wishlist cho khách chưa đăng nhập](docs/ai-usage/tran-lam-huy/gd3-pr55-wishlist-khach.md)
- [Điều chỉnh scope ảnh SP4/SP6](docs/ai-usage/tran-lam-huy/gd3-product-photo-scope.md)
- [Rà soát và xử lý xung đột PR #39](docs/ai-usage/tran-lam-huy/gd3-ra-soat-pr39.md)
- [GĐ3 — Rà soát tích hợp PR #47](docs/ai-usage/tran-lam-huy/gd3-ra-soat-pr47.md)
- [GĐ3 — Sửa PR #45: ảnh sản phẩm và dòng giỏ](docs/ai-usage/tran-lam-huy/gd3-sua-pr45-upload-gio.md)
- [Bàn giao trang chi tiết sản phẩm](docs/ai-usage/tran-lam-huy/gd3-trang-chi-tiet-san-pham.md)
- [Giai đoạn 3 · Trang chủ](docs/ai-usage/tran-lam-huy/gd3-trang-chu.md)
- [Giai đoạn 3 · Trang Liên hệ](docs/ai-usage/tran-lam-huy/gd3-trang-lien-he.md)
- [Giai đoạn 3 · Trang Sản phẩm](docs/ai-usage/tran-lam-huy/gd3-trang-san-pham.md)
- [Giai đoạn 3 · Trang tạo kỷ niệm SP7](docs/ai-usage/tran-lam-huy/gd3-trang-tao-ky-niem.md)
- [Giai đoạn 6 · Địa giới trên trang thanh toán](docs/ai-usage/tran-lam-huy/gd6-checkout-dia-gioi.md)
- [Sửa PR #56 theo quy tắc giỏ hàng và checkout](docs/ai-usage/tran-lam-huy/gd6-sua-pr56-voucher-checkout.md)

</details>

<details>
<summary>Nguyễn Hoàng Kim Anh (3 bản)</summary>

- [AI Usage Declaration – Giai đoạn 1](docs/ai-usage/nguyen-hoang-kim-anh/gd1-phan-tich-va-xay-dung-giao-dien.md)
- [AI Usage Declaration – Giai đoạn 2](docs/ai-usage/nguyen-hoang-kim-anh/gd2-api-va-giao-dien-san-pham.md)
- [AI Usage Declaration – Giai đoạn 3](docs/ai-usage/nguyen-hoang-kim-anh/gd3-tich-hop-va-kiem-thu.md)

</details>

<details>
<summary>Vương Thị Anh (Vanh) (13 bản)</summary>

- [Khai báo sử dụng AI - Giai đoạn 2 (Module Studio)](docs/ai-usage/vuong-thi-anh/gd2-design-persistence.md)
- [Hoàn thiện luồng giao diện Sáng tạo, Photobooth & Xem trước (2026-12-11)](docs/ai-usage/vuong-thi-anh/gd3-sang-tao-photobooth.md)

- [Sửa viewport, clip slot và xuất PNG](docs/ai-usage/vuong-thi-anh/gd2-studio-canvas-export.md)
- [Hoàn thiện lưu nháp và xuất bản Cart-ready](docs/ai-usage/vuong-thi-anh/gd2-studio-cart-ready-export.md)
- [Bỏ hoa văn nền và cố định slot ảnh](docs/ai-usage/vuong-thi-anh/gd2-studio-image-slots.md)
- [Tối giản giao diện và trạng thái khởi tạo Studio](docs/ai-usage/vuong-thi-anh/gd2-studio-initialization.md)
- [Triển khai Studio Konva](docs/ai-usage/vuong-thi-anh/gd2-studio-konva.md)
- [Mở rộng Studio cho SP1, SP2, SP3 và SP5](docs/ai-usage/vuong-thi-anh/gd2-studio-product-scope.md)
- [Kiểm tra tích hợp SQL Server của Studio](docs/ai-usage/vuong-thi-anh/gd2-studio-sql-integration-review.md)
- [Sticker SVG, phong cách khung và thiết kế đã lưu](docs/ai-usage/vuong-thi-anh/gd2-studio-stickers-saved-designs.md)
- [Hợp nhất Uploads và persistence Studio](docs/ai-usage/vuong-thi-anh/gd2-studio-upload-integration.md)
- [Nối luồng tải ảnh SP1–SP8 từ trang sản phẩm](docs/ai-usage/vuong-thi-anh/gd3-studio-product-upload.md)
- [Rà phản hồi và nối dữ liệu template cho Studio](docs/ai-usage/vuong-thi-anh/gd3-studio-template-review.md)

</details>

<details>
<summary>Nguyễn Ngọc Thuý Quyên (7 bản)</summary>

- [Nhật ký sử dụng AI — Tạo và đọc đơn COD](docs/ai-usage/nguyen-ngoc-thuy-quyen/gd2-don-hang-cod.md)
- [Nhật ký sử dụng AI — Giao diện giỏ/thanh toán và sửa PR #32 theo rà soát](docs/ai-usage/nguyen-ngoc-thuy-quyen/gd2-giao-dien-va-sua-pr32.md)
- [Nhật ký sử dụng AI — Giỏ hàng theo tài khoản](docs/ai-usage/nguyen-ngoc-thuy-quyen/gd2-gio-hang.md)
- [Nhật ký sử dụng AI — Giỏ và đơn theo QUY TẮC THIẾT KẾ mới (GĐ3)](docs/ai-usage/nguyen-ngoc-thuy-quyen/gd3-gio-don-theo-quy-tac-moi.md)
- [GĐ3 – Nối luồng đơn hàng phía khách](docs/ai-usage/nguyen-ngoc-thuy-quyen/gd3-noi-luong-don-hang.md)
- [Khai báo sử dụng AI – Sửa lỗi nghiệm thu giỏ hàng và thanh toán (GĐ6)](docs/ai-usage/nguyen-ngoc-thuy-quyen/gd6-sua-loi-nghiem-thu.md)

- [Khai báo sử dụng AI – Nâng cấp giao diện và trải nghiệm giỏ hàng](docs/ai-usage/nguyen-ngoc-thuy-quyen/nang-cap-giao-dien-gio-hang.md)

</details>

<details>
<summary>Phạm Đình Quang (15 bản)</summary>

- [Khai báo sử dụng AI — GĐ2: Quản lý tài khoản](docs/ai-usage/pham-dinh-quang/gd2-account-management.md)
- [Khai báo sử dụng AI — GĐ2: Xác thực mốc 18:00](docs/ai-usage/pham-dinh-quang/gd2-authentication.md)
- [GĐ3 — Trang giới thiệu](docs/ai-usage/pham-dinh-quang/gd3-about-page.md)
- [GĐ3 — Thiết kế lại trang Giới thiệu](docs/ai-usage/pham-dinh-quang/gd3-about-redesign.md)
- [GĐ3 — Thiết kế của tôi](docs/ai-usage/pham-dinh-quang/gd3-account-designs.md)
- [GĐ3 — Đơn hàng trong tài khoản Customer](docs/ai-usage/pham-dinh-quang/gd3-account-orders.md)
- [GĐ3 — Cập nhật giao diện tài khoản](docs/ai-usage/pham-dinh-quang/gd3-account-ui-testing.md)
- [Màn Admin người dùng và đánh giá](docs/ai-usage/pham-dinh-quang/gd3-admin-deferred.md)
- [GĐ3 — Trạng thái đơn trong quản trị](docs/ai-usage/pham-dinh-quang/gd3-admin-order-status.md)
- [GĐ3 — Đánh giá trong Admin](docs/ai-usage/pham-dinh-quang/gd3-admin-reviews.md)
- [GĐ3 — Người dùng trong Admin](docs/ai-usage/pham-dinh-quang/gd3-admin-users.md)
- [GĐ3 — Điểm đánh giá sản phẩm](docs/ai-usage/pham-dinh-quang/gd3-review-rating.md)
- [GĐ3 — Danh sách sản phẩm yêu thích](docs/ai-usage/pham-dinh-quang/gd3-wishlist.md)

- [OTP và đăng nhập nhanh](docs/ai-usage/pham-dinh-quang/account-otp-social.md)
- [GĐ3 — Xem trước và chụp ảnh đánh giá](docs/ai-usage/pham-dinh-quang/gd3-review-image-preview.md)

</details>

<details>
<summary>Vũ Hà Phi Yến (6 bản)</summary>

- [AI Usage Log — Dịch vụ email dùng chung](docs/ai-usage/vu-ha-phi-yen/gd2-shared-email-service.md)
- [AI Usage Log — GĐ3: Metadata, file/R2 và email dùng chung](docs/ai-usage/vu-ha-phi-yen/gd3-bo-sung-metada-upload-file-email-R2.md)
- [AI Usage Log — Thiết kế tài nguyên hình ảnh dùng chung](docs/ai-usage/vu-ha-phi-yen/gd3-update-images-sources.md)

- [AI Usage – GD4 Kiểm thử (Memoria Lab)](docs/ai-usage/vu-ha-phi-yen/gd4-kiem-thu.md)
- [AI Usage Log — Hỗ trợ chú thích, Việt hóa và chuẩn hóa mã nguồn Memoria Lab](docs/ai-usage/vu-ha-phi-yen/gd6-bo-sung-comment-code.md)
- [AI Usage Log — Xây dựng và hoàn thiện Shared Footer cho website Memoria Lab](docs/ai-usage/vu-ha-phi-yen/gd6-cai-tien-footer.md)

</details>

<details>
<summary>Vũ Trọng Huy (Vũ Huy) (6 bản)</summary>

- [Khai báo sử dụng AI — GĐ2: Shipping (phí giao hàng, theo dõi vận chuyển)](docs/ai-usage/vu-trong-huy/gd2-shipping-fee-cod-vnpay.md)
- [Khai báo sử dụng AI — GĐ3: VNPay Sandbox, kết quả thanh toán, Admin thanh toán/vận chuyển, Hướng dẫn](docs/ai-usage/vu-trong-huy/gd3-thanh-toan-van-chuyen.md)

- [Khai báo sử dụng AI — GĐ6: Đề xuất sản phẩm cá nhân hóa · Backend và thuật toán](docs/ai-usage/vu-trong-huy/gd6-de-xuat-ca-nhan-hoa-backend.md)
- [Khai báo sử dụng AI — GĐ6: Đề xuất sản phẩm cá nhân hóa · Database](docs/ai-usage/vu-trong-huy/gd6-de-xuat-ca-nhan-hoa-database.md)
- [Khai báo sử dụng AI — GĐ6: Đề xuất sản phẩm cá nhân hóa · Frontend](docs/ai-usage/vu-trong-huy/gd6-de-xuat-ca-nhan-hoa-frontend.md)
- [Khai báo sử dụng AI — GĐ6: Thiết kế lại giao diện trang Hướng dẫn & FAQ](docs/ai-usage/vu-trong-huy/gd6-giao-dien-faq.md)

</details>

<details>
<summary>Lâm Phú Cường (13 bản)</summary>

- [Khai báo sử dụng AI — GĐ2: Admin, voucher và tài nguyên Studio](docs/ai-usage/lam-phu-cuong/gd2-admin-voucher-tai-nguyen-studio.md)
- [Khai báo sử dụng AI — Cải tiến Admin ngày 18/12/2026](docs/ai-usage/lam-phu-cuong/admin-improvements-2026-12-18.md)
- [GĐ3 — Admin Studio Assets](docs/ai-usage/lam-phu-cuong/gd3-admin-assets.md)
- [Hỗ trợ AI — tinh chỉnh Dashboard GĐ3](docs/ai-usage/lam-phu-cuong/gd3-admin-dashboard-refinement.md)
- [Khai báo sử dụng AI — Dashboard Admin GĐ3](docs/ai-usage/lam-phu-cuong/gd3-admin-dashboard.md)
- [GĐ3 — Thiết kế và file sản xuất](docs/ai-usage/lam-phu-cuong/gd3-admin-print.md)
- [gd3-admin-reviews](docs/ai-usage/lam-phu-cuong/gd3-admin-reviews.md)
- [Khai báo sử dụng AI — Khung Admin GĐ3](docs/ai-usage/lam-phu-cuong/gd3-admin-shell.md)
- [gd3-admin-users](docs/ai-usage/lam-phu-cuong/gd3-admin-users.md)
- [GĐ3 — Giao diện quản lý Voucher](docs/ai-usage/lam-phu-cuong/gd3-admin-vouchers.md)
- [Khai báo sử dụng AI — GĐ3: Verify tài nguyên Studio và SQL](docs/ai-usage/lam-phu-cuong/gd3-studio-asset-verify.md)

- [Khai báo AI — chuẩn bị tích hợp Admin với main](docs/ai-usage/lam-phu-cuong/admin-main-integration-2026-12-19.md)
- [Khai báo AI — chuẩn bị tương thích trước cho PR #104](docs/ai-usage/lam-phu-cuong/pr104-precompat-2026-12-19.md)

</details>

## Bản ghi chung theo các mốc trước đây

### Nhật ký sửa PR #16 ngày 09/12/2026

AI hỗ trợ chuẩn hóa ID mẫu, trường hình học/lớp/file, QR chỉ SP7, lề preview, lưu nháp v3 và bài kiểm thử prototype theo quy ước nhóm. Không nối API, chạy SQL, thay Studio chính thức hoặc thêm liên kết tới trang chưa có. Kiểm thử Canvas/QR giả lập không chứng minh quét/in thực tế. Giữ lịch sử thành viên; trưởng nhóm tự merge.

### AI USAGE LOG – MEMORIA LAB
**Dự án: Memoria Lab**

## Bổ sung 08/12/2026 — Chuẩn bị triển khai Vercel

- Công cụ: ChatGPT/Codex; người yêu cầu và phụ trách triển khai: Huy.
- Yêu cầu: giữ vị trí file thành viên, thêm build tạo `public/` và điểm vào backend phù hợp Vercel; thay đổi mã/cấu hình qua nhánh chức năng và PR.
- Phạm vi: điểm vào Express, script xuất frontend, cấu hình/lệnh build, kiểm thử và hướng dẫn liên quan. Giữ cơ chế xác thực, trạng thái API chưa triển khai và SQL hiện có; không chạy migration hoặc tự cấu hình dịch vụ có phí.
- Kiểm chứng local: `npm ci` thành công; `npm run build` tạo 161 file công khai; `npm run check` đạt; `npm test` đạt 34/34, không bỏ qua ca nào; `git diff --check` đạt. Có test giữ trang/API/quyền và loại file nội bộ/symlink khỏi public. Kết quả local không thay kết quả hosting/kết nối Azure từ Vercel.

## Lần sử dụng 1

### Công cụ

Claude (Anthropic). Người phụ trách sử dụng: **Vương Thị Anh**.

### Mục đích

Phân tích yêu cầu từ mô tả đề tài, khách hàng mục tiêu, vấn đề kinh doanh và kết quả khảo sát Canva, Mixbook, Photocare; đề xuất phạm vi, vai trò, chức năng, quy trình, chất lượng và rủi ro.

### Prompt

Tên MEMORIA LAB trong prompt là tên tại lần sử dụng ban đầu; tên hiện tại của dự án là Memoria Lab.

```text
Bạn là chuyên gia phân tích nghiệp vụ cho dự án thương mại điện tử.

Thông tin dự án:
- Tên dự án: MEMORIA LAB – Nền tảng TMĐT quà tặng kỷ niệm cá nhân hóa và Digital Scrapbook tương tác
- Sản phẩm hoặc dịch vụ: Scrapbook, khung tranh, thiệp, hộp quà cá nhân hóa; khách tự thiết kế (chọn template, tải ảnh, nhập lời nhắn, thêm sticker) và xem trước 2D trước khi đặt mua
- Khách hàng mục tiêu: Học sinh, sinh viên, cặp đôi, nhóm bạn, người thích quà sáng tạo (16–26 tuổi), không rành phần mềm thiết kế
- Vấn đề kinh doanh: (1) khó hình dung thành phẩm; (2) gửi ảnh/yêu cầu qua tin nhắn thiếu trực quan; (3) mẫu cố định hạn chế sáng tạo; (4) quà vật lý và kỷ niệm số bị tách rời
- Website tham khảo: https://www.canva.com/ ; https://www.mixbook.com/ ; https://www.photocare.vn/
- Thời gian thực hiện: Các giai đoạn trải dài suốt học phần, chưa xác định số tuần cụ thể (cần nhóm xác nhận)
- Quy mô nhóm: 8 thành viên (kỹ năng lập trình từng người chưa được đánh giá)

Hãy đề xuất:
1. Mục tiêu và phạm vi dự án.
2. Các nhóm người dùng và quyền hạn.
3. Danh sách chức năng cần có.
4. Quy trình nghiệp vụ chính.
5. Yêu cầu phi chức năng.
6. Các chức năng nên hoàn thành ở phiên bản đầu tiên.
7. Các chức năng nâng cao có thể bổ sung.
8. Rủi ro khi triển khai và cách giảm thiểu.

Phân biệt rõ:
- Yêu cầu bắt buộc.
- Yêu cầu có thể phát triển sau.
- Đề xuất cần nhóm xác minh thêm.

Không giả định nhóm có đủ thời gian hoặc năng lực để triển khai tất cả chức năng. Hãy giải thích cơ sở của từng đề xuất.
```

### Kết quả đề xuất

| Nhóm nội dung | Tóm tắt đầu ra ban đầu của AI thứ nhất |
|---|---|
| 1. Mục tiêu và phạm vi | Khách tự cá nhân hóa, xem trước và đặt mua; đơn vị bán nhận dữ liệu thiết kế. Ưu tiên TMĐT và Studio theo mẫu cố định. |
| 2. Người dùng và quyền | Guest xem sản phẩm; Customer dùng Studio/mua/theo dõi đơn; Admin quản lý/duyệt; nhân viên xử lý đơn là đề xuất cần xem xét. |
| 3. Chức năng | 19 yêu cầu FR-01–FR-19, phân biệt bắt buộc, phát triển sau và cần xác minh. Kéo thả cần thử; review/liên quan, email, Photobooth, QR và xuất file tự động được để sau. |
| 4. Quy trình nghiệp vụ | Chọn sản phẩm/biến thể/template → tải ảnh/nhập chữ → preview → giỏ → checkout/payment → Admin duyệt/sửa → sản xuất/giao. |
| 5. Phi chức năng | 11 NFR về responsive, kiểm tra dữ liệu/file, phân quyền, giá tại server, ảnh riêng, secret, transaction, test, source và lưu ảnh. |
| 6. Phiên bản đầu | FR-01–FR-10 và Studio mẫu cơ bản/kiểm tra ảnh; một số khả năng thiết kế chưa cam kết. |
| 7. Nâng cao | Kéo thả, nháp/sửa lại, review/email, API giao hàng, Photobooth, QR, 3D/NFC/AI và file in tự động. |
| 8. Rủi ro | 10 rủi ro về độ phức tạp, scope, sai thiết kế, ảnh kém, gian lận giá, riêng tư, tích hợp, năng lực, tài liệu và thời gian. |

### Phản biện

Rà soát của nhóm trước khi xử lý phản biện:

| Nội dung | Đánh giá | Lý do |
|---|---|---|
| Luồng bán hàng, giá tại server, giỏ theo thiết kế và Admin duyệt | Giữ hướng đề xuất. | Phù hợp nghiệp vụ; cần làm rõ dữ liệu và nghiệm thu. |
| Chỉ Customer được dùng Studio | Cần điều chỉnh. | Guest cần thử trải nghiệm trước đăng nhập; phải giữ thiết kế qua bước xác thực. |
| Studio cố định, hoãn kéo thả/Photobooth/QR/file in | Cần đối chiếu brainstorm. | Bỏ nhiều thành phần khác biệt của đề tài, không thể chỉ lấy scope thu hẹp làm quyết định cuối. |
| Review/liên quan, lọc và Dashboard | Cần đối chiếu quy định môn. | Không loại yêu cầu bắt buộc chỉ vì chưa cần cho luồng tối giản; phải đủ năm thuộc tính lọc và các chỉ số. |
| Gộp nháp dài hạn với sửa từ giỏ | Cần tách. | Khác mục đích/vòng đời; mở lại thiết kế không tự phụ thuộc việc chọn Fabric.js. |
| MB/pixel, phí, thời hạn, số mẫu và công nghệ | Cần xác nhận. | Không coi ví dụ của AI là cấu hình/chính sách đã duyệt; chi phí và khả năng triển khai cần kiểm tra. |

Gemini được sử dụng ở lần 2 để phản biện bản yêu cầu và bảng rà soát này.

### Quyết định của nhóm

- Giữ luồng TMĐT, giỏ có thiết kế riêng, kiểm tra ảnh, duyệt/sửa và dữ liệu nhất quán.
- Phạm vi được cập nhật theo brainstorm: Photobooth, Studio kéo thả/sticker/lớp, QR/trang kỷ niệm và PNG phục vụ in; tên thống nhất Memoria Lab.
- Giữ review/liên quan, năm thuộc tính lọc và Dashboard theo quy định. Không lấy phân loại phát triển sau của AI1 để bỏ các yêu cầu này.
- Giữ các thông số/chính sách chưa chốt ở trạng thái cần xác nhận; quyết định xử lý từng ý kiến được tổng hợp tại lần 2.

### Người kiểm tra

**Trần Lâm Huy.**

## Lần sử dụng 2

### Công cụ

Gemini, model **Argon 4.0**, mức tư duy trung bình. Người phụ trách sử dụng: **Vũ Hà Phi Yến**.

### Mục đích

Phản biện độc lập bản yêu cầu và bảng rà soát của AI1 theo sáu khía cạnh; chỉ ra vấn đề, lý do và cách điều chỉnh, không mặc định AI1 đúng.

### Prompt

```text
Bạn là người phản biện độc lập cho một dự án website thương mại điện tử
do nhóm sinh viên thực hiện trong một học phần.

Tôi sẽ cung cấp:
1. Mô tả đề tài.
2. Vấn đề kinh doanh và khách hàng mục tiêu.
3. Kết quả khảo sát ba website.
4. Danh sách yêu cầu do một công cụ AI khác đề xuất.

Hãy phản biện các yêu cầu theo những khía cạnh:
- Có thực sự giải quyết vấn đề kinh doanh không?
- Có yêu cầu nào trùng lặp hoặc không cần thiết không?
- Có chức năng nào vượt quá phạm vi của nhóm không?
- Có thiếu chức năng cơ bản hoặc quy trình nghiệp vụ nào không?
- Có rủi ro về dữ liệu, bảo mật hoặc quyền riêng tư không?
- Có yêu cầu nào chưa đủ rõ để lập trình và kiểm thử không?

Với mỗi vấn đề, hãy nêu lý do và đề xuất điều chỉnh.

Không mặc định rằng phương án của công cụ AI trước là đúng.
Không tự ý thay đổi toàn bộ đề tài.
```

### Kết quả đề xuất

| Khía cạnh | Vấn đề và lý do AI thứ hai nêu | Đề xuất của AI thứ hai |
|---|---|---|
| 1. Giải quyết vấn đề kinh doanh | Đăng nhập trước thử Studio gây thêm bước cản trở; không có file ghép hoàn chỉnh thì khâu sản xuất chưa khép kín. | Guest thử trước; lưu ảnh phẳng cùng cấu hình/tài nguyên để Admin duyệt và sử dụng. |
| 2. Trùng lặp/không cần thiết | Quy tắc ảnh lặp FR/NFR; nháp dài hạn gộp sửa giỏ; quy trình Git/test lẫn yêu cầu chất lượng. | Dùng chung quy tắc ảnh, tách nháp/sửa; đưa quy trình nhóm sang kế hoạch. |
| 3. Vượt phạm vi | Sticker/kéo thả và lưu ảnh riêng làm tăng độ phức tạp; scope lớn so với nguồn lực. | Thu hẹp Studio thành form/ô cố định, hoãn tính năng nặng; đề xuất tên file UUID thay một phần bảo vệ. |
| 4. Thiếu nghiệp vụ | COD cá nhân hóa có rủi ro từ chối nhận; vòng sửa/hủy/hoàn và quản lý template chưa rõ. | Trả trước hàng custom; lý do sửa bắt buộc, khóa biến thể, duyệt lại; hủy trước duyệt/hoàn thủ công; bổ sung template Admin. |
| 5. Dữ liệu/bảo mật/riêng tư | Ảnh tạm/mồ côi, file giả ảnh, lời nhắn hiển thị không an toàn và tham chiếu chung thiết kế có thể gây lỗi. | Preview phía client, lưu khi cần; kiểm tra file và đầu vào; snapshot thiết kế đơn độc lập. |
| 6. Độ rõ để lập trình/test | Chưa có cấu trúc mẫu, giới hạn ảnh/chữ, công thức ship/voucher và định nghĩa thống kê. | Đưa ví dụ số mẫu/ký tự, 5 MB, 800×800 px, phí/trần/lượt và bộ Dashboard để nhóm xem xét. |

### Phản biện

- Giải pháp thu hẹp thành ô cố định và hoãn Photobooth/QR không phù hợp scope đã chọn từ brainstorm; cần quản lý khối lượng bằng thử kỹ thuật, phân công và tích hợp sớm.
- UUID/tên khó đoán không thay quyền truy cập ảnh riêng; quyền xem nội dung QR không được mở toàn bộ ảnh nguồn/đơn.
- Không bỏ toàn bộ NFR về source: khả năng bảo trì và cấu hình vẫn là yêu cầu chất lượng; lịch Git/test thuộc PROJECT_PLAN.
- Không chấp nhận đề xuất trả trước hàng custom vì nhóm đã chọn COD cho cả hàng cá nhân hóa. Giữ nhận diện rủi ro nhưng không tự thêm hạn mức/đặt cọc.
- Không dùng bộ Dashboard rút gọn hoặc loại review để bỏ yêu cầu học phần. Không dùng VietQR tĩnh thay tích hợp VNPay Sandbox đã chốt.
- Các số tiền, MB/pixel, số mẫu, ngày và thời gian triển khai là ví dụ/ước lượng chưa được duyệt. Kiểm tra loại file phải nhiều lớp; không coi magic bytes là biện pháp duy nhất.

### Quyết định của nhóm

| Nội dung | AI thứ nhất đề xuất | AI thứ hai phản biện | Quyết định của nhóm |
|---|---|---|---|
| Guest thử thiết kế | Chỉ Customer dùng Studio trong phân quyền ban đầu. | Cho Guest thử trước. | **Điều chỉnh:** Guest dùng Photobooth/Studio; đăng nhập khi lưu giỏ/đặt hàng, giữ thiết kế trong phiên hợp lệ. |
| Studio/sticker/lớp | Mẫu cố định; kéo thả cần thử. | Bỏ sticker/kéo thả, dùng form cố định. | **Không áp dụng thu hẹp:** giữ kéo thả ảnh/chữ/sticker/nền/lớp theo brainstorm; chọn công cụ sau thử kỹ thuật. |
| Photobooth và QR | Phát triển sau. | Đồng tình ưu tiên thu hẹp. | **Giữ trong phạm vi:** webcam/tải dự phòng và trang kỷ niệm/QR; quyền/kích hoạt/lưu còn chờ xác nhận. |
| File in | Xuất tự động gộp với mở rộng sau. | Cần ảnh phẳng cho Admin. | **Giữ PNG phục vụ in**, đúng phiên bản đã duyệt; preview/mockup không thay PNG; quy cách chờ Q08. |
| Sửa giỏ và nháp dài hạn | Gộp một yêu cầu. | Tách hai mục đích. | **Tách:** giữ mở/sửa từ giỏ và đơn cần sửa; không triển khai kho nháp dài hạn độc lập ở bản đầu. |
| Kiểm tra ảnh | FR/NFR có quy tắc gần nhau. | Gộp nguồn cấu hình. | **Điều chỉnh:** hành vi ở FR, bảo vệ/kiểm tra server ở NFR, cùng dùng Q04. |
| VNPay/COD | COD và một cổng sandbox, điều kiện còn mở. | Khuyên trả trước hàng cá nhân hóa. | **Đã chốt:** VNPay Sandbox và COD cho cả hàng bán sẵn/cá nhân hóa; COD hợp lệ không bắt thu trước để duyệt/in. |
| Vòng yêu cầu sửa | Chưa khép kín. | Lý do, khóa biến thể và duyệt lại. | **Giữ:** lý do hiện trong đơn; chỉ sửa nội dung đúng quyền/trạng thái, không đổi biến thể/số lượng/giá; bản mới duyệt lại. |
| Hủy/hoàn và giao lỗi | Chưa có chính sách đủ rõ. | Hủy trước duyệt, hoàn thủ công. | **Chờ Q10/Q11:** chưa tự chốt cutoff, thời hạn, hoàn tiền hoặc giao lại. |
| Template/khung/sticker Admin | Thiếu chi tiết trong danh sách. | Bổ sung template. | **Giữ và bổ sung tài nguyên/phiên bản:** thay mẫu mới không đổi dữ liệu đơn cũ. |
| Ảnh riêng/QR chia sẻ | Chủ đơn/Admin xem ảnh. | Đề xuất hạ bằng UUID/kiểm API đơn. | **Không hạ bảo vệ:** file riêng phải kiểm quyền; QR chỉ cho xem nội dung được phép; cơ chế cụ thể còn Q06/Q07. |
| File tạm/snapshot | Transaction và định danh riêng. | Dọn file mồ côi, tách snapshot. | **Giữ:** thiết kế đơn độc lập, sửa có phiên bản; file ngoài DB cần vòng đời riêng theo Q07. |
| Review/liên quan và lọc | Review để sau, bộ lọc ít thuộc tính. | Không bổ sung đầy đủ ở phản biện. | **Giữ theo đề:** review/liên quan và tối thiểu năm thuộc tính lọc đã chọn. |
| Dashboard | Thống kê chung. | Bộ chỉ số rút gọn. | **Bổ sung đủ:** doanh thu, số đơn/trạng thái, bán chạy, sản phẩm chờ giao, số khách; Q12 định nghĩa cách tính và dữ liệu sandbox/COD. |
| Email | Phát triển sau. | Nâng ưu tiên thông báo. | **Email xác nhận đơn Must** theo brainstorm; email sự kiện Should; yêu cầu sửa vẫn có trong tài khoản. |
| NFR/source/test | Có source/test/commit. | Chuyển sang kế hoạch. | **Áp dụng một phần:** giữ bảo trì/cấu hình/hướng dẫn trong NFR; quy trình, lịch và người test/commit ở PLAN. |
| Giá trị ví dụ | Có ngưỡng đề xuất, nhiều phần mở. | Đưa MB/pixel, phí ship/voucher, số mẫu và chữ cụ thể. | **Chưa chốt:** không tự dùng 5/10 MB, 800×800 px, phí/ngưỡng giảm, số mẫu/ký tự hoặc thời hạn thành chính sách. |
| Vai trò nhân viên riêng; 3D/NFC/AI | Cân nhắc hoặc để sau. | Ưu tiên giảm độ phức tạp. | **Ngoài bản đầu:** Admin xử lý theo quyền; không bổ sung chức năng này vào lịch hiện tại. |

### Người kiểm tra

**Trần Lâm Huy.**

## Lần sử dụng 3

### Công cụ

Codex trong cuộc trò chuyện hỗ trợ chỉnh sửa tài liệu.

### Mục đích

Rà soát đầu ra hai AI, đồng bộ tên/phạm vi Memoria Lab và gộp nội dung cần nộp vào AI_USAGE_LOG.md theo mẫu.

### Prompt

Prompt chính về rà soát:

```text
phần này kiểm tra xem đã làm đúng theo cấu trúc file .md chưa thay đổi tên đề tài,
và nhận xét có cần sửa thêm gì ko trước khi bắt đầu sửa tôi ok mới bắt đầu sửa,
giờ nhận xét thoi
```

Sau nhận xét, nhóm đồng ý sửa. Yêu cầu bổ sung về cách bàn giao:

```text
tôi chỉ nộp file ai_usa thoi nên hãy cho vào 1 nội dung thôi đừng tạo file riêng
phần nội dung nào ko cần thiết hay dư thừa ở file này cũng ko cần bỏ vào
và rà soát xem nội dung dư thừa có thuộc phần nào trong cấu trúc github giáo viên hướng dẫn ko
```

### Kết quả đề xuất

Một file có đủ công cụ, mục đích, prompt, tóm tắt kết quả, phản biện, quyết định và người kiểm tra cho từng lần. Kết quả AI1 giữ đủ tám nhóm; AI2 giữ sáu khía cạnh và bảng bốn cột. Không phụ thuộc file phân tích/phản biện hoặc bản lịch sử riêng.

### Phản biện

Không chép lại toàn bộ FR/NFR, kế hoạch hay workflow vào nhật ký. Không sửa lịch sử để biến nội dung cập nhật thành đầu ra Claude/Gemini ban đầu; chỉ tóm tắt ý kiến cũ và ghi rõ quyết định hiện tại. Các mục chưa chốt tiếp tục để mở, không ghi kết quả test hay số liệu chưa có.

### Quyết định của nhóm

Gộp thành AI_USAGE_LOG.md; bỏ yêu cầu nộp các file phụ. Tên hiện tại là Memoria Lab, người kiểm tra kết quả AI1/AI2 là Trần Lâm Huy. Nội dung yêu cầu chi tiết, lịch/phân công, quy tắc AI, khảo sát và quy trình chính được giữ trong các file tương ứng của bộ hồ sơ.

### Người kiểm tra

**Trần Lâm Huy — chờ rà soát bản tổng hợp này trước khi nộp.**

Nội dung đang được cập nhật bởi Vanh (TV5).

## Lần sử dụng 4 – Hoàn thiện giao diện Buổi 3

- **Công cụ:** Codex hỗ trợ rà soát, chỉnh sửa và kiểm thử website.
- **Yêu cầu:** Cho phép nhập số lượng trên trang chi tiết, thống nhất quy trình thiết kế, cập nhật quy cách sản phẩm và thêm trang Liên hệ.
- **Kết quả:** Giỏ hàng tiếp tục nhận số lượng qua API hiện có. Hai trang giới thiệu dùng chung nội dung bốn bước. Dữ liệu quy cách được cập nhật tập trung trong `js/products.js`. Trang Liên hệ sử dụng ảnh sẵn có, có mục câu hỏi thường gặp và liên kết góp ý kỹ thuật.
- **Nội dung cần nhóm rà soát:** Một số thông số về chất liệu và phụ kiện được điền tạm để hoàn thiện danh mục. Nhóm cập nhật lại theo thông số thực tế và bổ sung kênh liên hệ chính thức khi có thông tin.

## Lần sử dụng 5 – Cải tiến Trang chủ đợt 1

- **Công cụ:** Codex hỗ trợ đối chiếu bố cục của Nook Ký, chỉnh sửa và kiểm thử Trang chủ Memoria Lab.
- **Kết quả:** Banner có tiêu đề tiếng Việt và hai hướng điều hướng. Khối bộ quà ngay sau banner dùng ảnh hiện có và đọc giá, quy cách từ danh mục chung. Các liên kết và bố cục được kiểm tra trên Chromium.

## Lần sử dụng 6 – Cải tiến Trang chủ đợt 2

- **Công cụ:** Codex hỗ trợ chỉnh giao diện và kiểm thử điều hướng.
- **Kết quả:** Bốn thẻ danh mục mở bộ lọc tương ứng. Quy trình thiết kế nằm sau khu sản phẩm, dùng ảnh có sẵn và gộp phần giới thiệu Photobooth, Custom Studio vào các bước liên quan.

## Lần sử dụng 7 – Ảnh sản phẩm đợt 3

- **Công cụ:** Codex hỗ trợ tạo ảnh minh họa, tích hợp và kiểm thử.
- **Yêu cầu tạo ảnh:** Minh họa dải ảnh 5 × 15 cm, thiệp A5 và bộ dải ảnh kèm khung để bàn. Mỗi mẫu có ảnh toàn cảnh, cận chất liệu và ảnh đặt trong không gian sử dụng. Dùng ánh sáng ấm, tông kem và hồng, không thêm logo hay chữ vào ảnh.
- **Kết quả:** Chín ảnh WebP trong `images/products/gallery/` dùng cho ba mẫu. Trang chi tiết có chú thích ảnh AI và cho phép đổi góc bằng chuột hoặc bàn phím. Năm mẫu chưa có thêm ảnh hiển thị một ảnh chính.

## Lần sử dụng 8 – Hoàn thiện ảnh cho toàn bộ danh mục

- **Công cụ:** Codex hỗ trợ tạo, tích hợp và kiểm thử ảnh minh họa sản phẩm.
- **Yêu cầu tạo ảnh:** Ba góc cho dải ảnh Vintage bốn ô, postcard Y2K lưới 2 × 2, khung để bàn vân gỗ sáng, scrapbook A5 một mặt và dải ảnh bóng có họa tiết QR minh họa. Ánh sáng ấm, tông kem và hồng, giữ quy cách từng mẫu.
- **Kết quả:** Thêm 15 ảnh WebP vào `images/products/gallery/`. Cả tám trang chi tiết có ba góc xem và chú thích ảnh minh họa.


## Lần sử dụng 9 – Cải tiến giỏ hàng và trải nghiệm sản phẩm Buổi 3

- **Công cụ:** ChatGPT (GPT-6) hỗ trợ rà soát mã nguồn, đề xuất và thực hiện chỉnh sửa.
- **Phạm vi:** Nhánh `buoi-3/Javascript`; cải tiến theo thứ tự ưu tiên giỏ hàng cá nhân hóa, phản hồi thêm giỏ, xem ảnh toàn màn hình và preview Photostrip 1×3.
- **Kết quả mã nguồn:** Mỗi dòng giỏ có định danh theo mã sản phẩm, các lựa chọn và ghi chú; khôi phục localStorage giữ các cấu hình khác nhau thành các dòng riêng. Trang giỏ hiển thị lựa chọn/ghi chú và đổi số lượng hoặc xóa theo đúng dòng. Phản hồi thêm giỏ hiển thị tên sản phẩm, số lượng và liên kết xem giỏ. Ảnh chi tiết mở lightbox, hỗ trợ phím mũi tên và Escape. Trang Photostrip 1×3 có ba ô chọn ảnh từ thiết bị và xem trước tại chỗ.
- **Giới hạn cần lưu ý:** Ảnh người dùng chọn trong preview hiện chỉ dùng URL tạm trên trình duyệt, chưa tải lên máy chủ và không được lưu thành dữ liệu ảnh trong giỏ. Ghi chú ngắn và các lựa chọn sản phẩm được lưu trong giỏ. Đây là phần giao diện Buổi 3, chưa thay thế quy trình đăng nhập, lưu thiết kế và xử lý đơn ở backend.
- **Kiểm thử:** Đã rà soát luồng dữ liệu và script liên quan qua mã nguồn GitHub. Chưa chạy kiểm thử tương tác trực tiếp trên trình duyệt; cần kiểm tra các trường hợp thêm hai cấu hình khác nhau của cùng sản phẩm, tải lại trang, thao tác số lượng/xóa đúng dòng, lightbox bằng bàn phím và tải đủ ba ảnh.


### Điều chỉnh giao diện sau phản hồi

- Chuyển khu tải ảnh khỏi cột thông tin sản phẩm thành một khu vực riêng nằm bên dưới hàng ảnh + thông tin; đặt lại căn lề hai cột về đầu hàng để tránh cảm giác lệch.
- Khai báo nhóm ảnh theo từng sản phẩm trong `js/products.js`; cả tám sản phẩm đều có ô tải ảnh. Combo có hai nhóm ảnh riêng cho photostrip và khung; khung và scrapbook cho phép thêm ô ảnh.
- Khu tải ảnh chỉ tạo preview cục bộ bằng URL tạm. File chưa được upload lên backend hoặc lưu vào giỏ hàng; giao diện hiển thị rõ giới hạn này.
- Đã đổi query phiên bản CSS/JavaScript của trang chi tiết để buộc trình duyệt nhận bản mới.


## Tổ chức nhánh theo chức năng

Codex hỗ trợ đối chiếu main với buoi-3/CSS, tích hợp hai lịch sử và chuẩn bị README riêng cho 15 nhánh. Bản dữ liệu và render mở rộng trên nhánh phát triển được giữ khi giải quyết hai xung đột add/add. Nhóm đã chấp thuận dùng main làm bản tích hợp và nguồn triển khai.


## 02/12 — Tổ chức nền tảng cuối kỳ theo sáu giai đoạn

- Yêu cầu: đọc lại lab backend, tham khảo repository TT cộng điểm; chia file theo trách nhiệm, nhánh theo chức năng, PR rồi merge theo quyền người dùng giao.
- AI hỗ trợ: dựng nền Express/SQL Server, tách module/lớp và vị trí nghiệp vụ chuyên biệt; mẫu đặc tả tám thành viên; bản đồ file, 48 dòng phân công và đối chiếu 230 mục báo cáo. Phân biệt GitHub/Báo cáo/Cả hai.
- Căn cứ và cách áp dụng: docs/references.md. Không chuyển Node sang ASP.NET hoặc SQLite; không tạo chính sách/giá/giới hạn thay nhóm.
- Kiểm tra: npm ci phục hồi 134 package; 14 ca nền tảng đạt; cú pháp/liên kết và đủ thành viên/mục báo cáo được kiểm tra bằng npm run check. npm audit không phát hiện lỗ hổng tại thời điểm chạy.
- Giới hạn: chưa có cấu hình SQL thật; db:check thất bại đúng trạng thái thiếu cấu hình. Schema, seed và nghiệp vụ còn chờ chủ module; mẫu/phiếu không phải công việc đã hoàn thành. Chưa viết thay nội dung Word hoặc tạo Figma.
- Thành viên phụ trách cần rà, hiểu và hoàn thiện phần mình trước khi nghiệm thu.


## 02/12 — Chia nhỏ chức năng để khoanh vùng và sửa lỗi

- Yêu cầu tiếp nối: cấu trúc cần tách sâu theo trách nhiệm, gồm cả mã giao diện đang chạy và chỗ triển khai chức năng mới; giữ phân công sáu giai đoạn và phân loại GitHub/Báo cáo/Cả hai.
- Thực hiện: tách thật product-detail/cart/cart-ui; routes backend gọi operation có tên, controller/service/validator theo nhóm thao tác, model theo thực thể. Điểm nối cũ được giữ dưới dạng adapter. Chuẩn bị các file con Studio/Photobooth/checkout/tài khoản/QR/Admin, chưa bật tính năng mới.
- Tài liệu: bản đồ 326 tệp theo 23 nhóm, ghi người phụ trách/trách nhiệm/trạng thái; cập nhật đường dẫn tham chiếu trong cả 48 dòng thành viên/giai đoạn. Không đổi deadline hoặc người viết/mục báo cáo.
- Kiểm tra local: npm ci phục hồi 162 package; npm run check đạt 366 tệp JavaScript/678 liên kết/326 trách nhiệm/48 dòng/230 mục; 31 test đạt. Npm audit không phát hiện lỗ hổng.
- Bằng chứng giữ hành vi: markup sáu trang tương đương baseline khi bỏ script/whitespace; thử tám sản phẩm, chọn/gỡ ảnh, lightbox, số lượng, giỏ và khôi phục. CSS/ảnh không đổi.
- Giới hạn: jsdom kiểm tra DOM/sự kiện, không thay thử giao diện thực/camera/in/SQL/VNPay. Chức năng nghiệp vụ mới vẫn chưa triển khai; bộ khung không tự được coi là sản phẩm đã nghiệm thu hoặc nội dung Word đã viết.

## 07/12/2026 — Đồng bộ hướng dẫn

AI hỗ trợ đồng bộ outline, kế hoạch, trách nhiệm và hướng dẫn Vercel/mssql/Konva.js theo Docs. Không thay mã ứng dụng, dependency, SQL, ảnh hoặc tám tệp bàn giao thành viên. Các kiểm tra nguồn và kế hoạch không chứng minh nghiệp vụ/SQL/Vercel đã được nghiệm thu.

## 07/12/2026 — Đồng bộ phân công CSDL và giao diện

Trưởng nhóm yêu cầu AI đối chiếu Docs và cập nhật trực tiếp main. Huy tiếp nhận cấu trúc CSDL/3.3.6; chủ module tự làm SQL; Yến giữ mssql, file/email, Figma và 3.3.4. Đồng bộ phân công GĐ2–6, trang/hiệu ứng website và đầu ra Word/GitHub. Không sửa code, SQL, dependency, ảnh, kết quả kiểm thử hoặc sản phẩm GĐ1. Đây là cập nhật hướng dẫn, không chứng minh các module đã hoàn thành.

## 07/12/2026 — Làm rõ triển khai và rà soát bàn giao

Theo yêu cầu trưởng nhóm, sửa trực tiếp tài liệu: Huy thực hiện Vercel/SQL Server và cấu hình kết nối thực tế; Yến chuẩn bị mã kết nối/pool, giữ upload/email/Figma và viết 3.3.4. Đồng bộ Admin orders → Quyên, reviews → Kim Anh, Cường tích hợp; bổ sung nơi ERD/từ điển, Word 2.5.5, nguồn bằng chứng, file giao diện dự kiến và trách nhiệm khôi phục DB/file. Không sửa code, SQL, dependency, ảnh, kết quả kiểm thử hoặc sản phẩm GĐ1.

## 07/12/2026 — Đặc tả GĐ1 tài khoản và phân quyền

- AI hỗ trợ hoàn thiện đặc tả dữ liệu tài khoản/địa chỉ, ma trận quyền, luồng tiếp tục sau đăng nhập và bộ ca kiểm thử QA-GD1. Nội dung báo cáo nhóm được bổ sung tại 2.5.1–2.5.3, 2.5.5, 4.2; mục 1.3 được rà và sửa giới hạn Guest/QR. Phần báo cáo chỉ dùng vai trò, không nêu tên thành viên trong nội dung trình bày.
- Theo luồng nộp được chỉnh ngày 07/12, các tệp tài liệu được đưa trực tiếp lên `main`; PR #13 của nhánh tài liệu cũ không phải bản nộp chính. Các hướng dẫn quy trình và liên kết phụ thuộc trong tệp bàn giao QR/giỏ được trỏ về tài liệu trên `main`. Không sửa mã ứng dụng, schema hay API.
- Căn cứ: `REQUIREMENTS.md`, `docs/business-workflow.md`, phân công GĐ1 và middleware/routes nền. Q06/Q07 đã chốt cho QR sản phẩm 7; thời hạn phiên, giỏ và dữ liệu ngoài QR còn mở. Q02, Q11, Q14 vẫn cần nhóm chốt phần liên quan; trường dữ liệu là đề xuất đối chiếu SQL, chưa phải schema đã nghiệm thu.
- Kiểm tra sau khi ghép vào `main`: `npm run check` đạt; lần kiểm tra sau khi sửa liên kết ghi 366 tệp JavaScript, 774 liên kết, 326 tệp có trách nhiệm, 48 dòng thành viên/giai đoạn và 230 mục báo cáo. `npm test` đạt 31/31; `git diff --check` sạch. Ca nghiệp vụ QA-GD1 chưa chạy trên SQL hoặc bản tích hợp. Middleware nền chưa tạo `req.user` từ phiên SQL.
- Rà tiếp thẻ “Chưa hoàn tất”, phân công GĐ1, liên kết trong báo cáo nhóm và các tệp bàn giao liên quan. AI hỗ trợ tách ba bảng dữ liệu, làm rõ mẫu ghi kết quả/lỗi/phiên bản, bổ sung ca còn thiếu trong bảng truy vết 4.2, sửa link trỏ nhánh đã xóa và bỏ tiểu mục đánh số ngoài đề cương tại 1.3. Người phụ trách chọn phương án phiên máy chủ qua cookie; thời hạn, nơi lưu, thuộc tính cookie, CSRF, chuẩn hóa email và schema vẫn cần nhóm chốt. Đã kiểm tra lại `npm run check` đạt, `npm test` 31/31 và `git diff --check` sạch; chưa chạy ca nghiệp vụ QA-GD1 trên bản tích hợp.
- Đối chiếu tiếp quy tắc COD: đặc tả thanh toán C5 đang chờ đầu vào phân quyền của phần tài khoản. AI bổ sung quyền Admin xác nhận thu COD/đối soát vào ma trận và báo cáo 2.5.3, nối FR-PAY-01 với QA-GD1-09 ở 4.2 và thêm biến thể thử quyền vào mẫu kiểm thử. Không chốt thay quy trình xác nhận thu, giao lỗi hay xử lý chênh lệch thuộc Q10–Q11; không ghi ca nghiệp vụ đã đạt.

## 08/12/2026 — Payments & Shipping GĐ2 (nhánh `feature/payment-shipping`)

- **Công cụ:**
  - Claude Desktop, làm việc trực tiếp trên repository local: kiểm tra repository và cấu trúc code; hỗ trợ triển khai Shipping, COD, VNPay và Tracking; chuẩn bị SQL Migration 001–005 và dữ liệu thử; viết và chỉnh sửa unit test; rà soát, sửa các vấn đề kỹ thuật và cập nhật tài liệu bàn giao.
  - ChatGPT, không thao tác trên repository: phân tích yêu cầu và phạm vi nhiệm vụ; đối chiếu quy ước chung của nhóm; rà soát kết quả, phát hiện rủi ro và phụ thuộc giữa module; xây dựng prompt và nội dung tài liệu bàn giao.
- **Phạm vi AI hỗ trợ:** Shipping (phí theo vùng và phiên bản biểu phí, ngưỡng miễn phí sau voucher); COD (đăng ký, khoản cần thu, xác nhận thu); VNPay Sandbox (tạo yêu cầu, chữ ký, Return URL, IPN, chống callback trùng); Tracking (shipment, trạng thái, lịch sử, giao thất bại); SQL Migration `backend/database/migrations/001`–`005`; kiểm thử; tài liệu kỹ thuật và bàn giao (phần Vũ Huy trong `docs/api/README.md`, mục "Tiến độ GĐ2" của `payments.md`/`shipping.md`, phần nhánh trong `README.md`).
- **Kiểm tra:** lần chạy gần nhất `npm test` đạt 102/102, `npm run check` đạt, `git diff --check` không lỗi. 102 test dùng dữ liệu giả lập; đây không phải kết quả kiểm thử trên Azure SQL và không chứng minh tích hợp thành công với CSDL hoặc VNPay thật.
- **Giới hạn:**
  - Chưa kết nối Azure SQL `MemoriaLab_Dev`; chưa chạy `npm.cmd run db:check`.
  - Chưa áp dụng SQL Migration 001–005; chưa xác minh cấu trúc và truy vấn trên SQL Server thật.
  - Chưa thực hiện giao dịch VNPay Sandbox thật; chưa xác minh IPN công khai qua HTTPS và cấu hình proxy thực tế.
  - Chưa hoàn tất tích hợp với checkout của Quyên và Admin của Cường.
  - Phụ thuộc về schema, dữ liệu thử, quyền người dùng và cấu hình môi trường còn chờ thành viên liên quan xác nhận.
- **Trách nhiệm:** Vũ Huy đọc, rà soát, hiểu và xác nhận toàn bộ nội dung trước khi bàn giao, tự commit, push và tạo PR. Huy duyệt cấu trúc SQL, thứ tự migration và thay đổi dùng chung, gồm hai file test `backend/tests/app.test.js`, `backend/tests/route-contracts.test.js`. Các thành viên liên quan xác nhận hợp đồng tích hợp thuộc module của mình. Kết quả kiểm thử giả lập không được dùng để tuyên bố đã kiểm thử trên môi trường thật.

## 08/12/2026 — Sửa đóng gói tài nguyên Vercel sau lần triển khai đầu

- Vercel tạo Production từ commit 444a0df; `/api/health` trả thành công nhưng `/` trả NOT_FOUND. Build log tạo 161 file, danh sách Resources chỉ có một Function và chưa có static assets. Kiểm thử mô phỏng local trước đó chưa phát hiện lỗi đóng gói này.
- Sửa riêng vercel.json: dùng static-build để thu public sau build và node builder cho Express; filesystem trước fallback. Giữ nguồn giao diện, API, SQL và phân công. Cố định Node 24.x thay >=24 vì lần triển khai đầu tự chọn Node 26.x.
- Kiểm tra local: npm ci, npm run build (161 file), npm run check (369 tệp JS, 799 liên kết), npm test 34/34, git diff --check đều đạt.
- Preview thật từ b82c5bb: https://memoria-bmjad473g-limloop-ueh.vercel.app/; Vercel Ready, Node 24.x, 161 file. Đã mở Trang chủ, Sản phẩm, Chi tiết combo 8, Giỏ, Giới thiệu, Liên hệ; stylesheet/JS hoạt động, ảnh có nguồn không ghi nhận lỗi tải. Health báo server running; Cart yêu cầu đăng nhập; Products báo chưa triển khai; backend/.env, mã backend, package.json và tài liệu không được phục vụ. Đây là kiểm tra triển khai, chưa phải nghiệm thu toàn bộ nghiệp vụ.
- Chưa nhập mật khẩu SQL vào Vercel; ready báo DB_UNAVAILABLE. Chưa xác nhận kết nối Azure, schema hay nghiệp vụ. Production đang giữ bản main cũ; trưởng nhóm tự merge PR rồi kiểm tra lại URL chính thức.

## 09/12/2026 — Rà PR #21 theo quy ước chung

- Theo yêu cầu trưởng nhóm, AI bỏ lựa chọn QR SP1 (chỉ SP7 có QR), xác nhận phụ thu demo phong bì SP5 5.000đ/hộp SP8 20.000đ, chuẩn hóa mã gift_box và trả lại tiêu đề README tổng thể. Giữ giá cơ bản, bộ lọc và lịch sử thành viên.
- Đây là sửa dữ liệu nền; chưa bổ sung công thức tính phụ thu vào giỏ hoặc backend, chưa tuyên bố chức năng giá phụ kiện đã hoàn tất. Không thêm nút/liên kết tới trang chưa có.

## 09/12/2026 — Xây baseline schema/seed dùng chung theo yêu cầu Huy

- AI hỗ trợ thay hai mẫu SQL đang THROW bằng bộ cấu trúc 46 bảng và dữ liệu demo: 8 sản phẩm/24 ảnh/lựa chọn/phụ thu, 2 voucher đã chốt, 34 mã tỉnh, 3 vùng và biểu phí draft. Không viết service checkout hoặc voucher thay thành viên, không đổi quy tắc giá/nhánh, không tạo credential hay dữ liệu cá nhân giả là thật.
- Giữ nguyên migration 001 của Vũ Huy và nhúng bản nguồn vào baseline; đối chiếu cột auth với PR23 b32b08e. Không sửa script hoặc lịch sử của thành viên, không ghi đè ERD GĐ1 của Yến. DB có bảng nghiệp vụ khác baseline thì dừng trước thay đổi.
- Có verifier metadata, từ điển baseline, hướng dẫn thứ tự/chạy lại/phụ thuộc và sáu bài kiểm tra ngoại tuyến. SQL source được phân tích DDL và đối chiếu tham chiếu; npm test/build/check ghi theo kết quả thực tế trong PR. Chưa chạy SQL Server/Azure, chưa cấp quyền, seed tài khoản, gửi email hoặc triển khai website; không ghi đã nghiệm thu CSDL thật.

- Đối chiếu lại toàn bộ bảng dữ liệu nhóm gửi ngày 09/12: phát hiện và bổ sung orders.updated_at cùng metadata/từ điển; ghi rõ các cột kỹ thuật kế thừa, DECIMAL cho phần trăm, COD mismatch và biểu phí draft. Backend phải cập nhật updated_at khi sửa đơn. Kiểm thử ngoại tuyến 116/116 và check/build đạt; chưa chạy SQL thật hoặc áp dụng Azure.

## 19/12/2026 — Lâm Phú Cường: tích hợp thử Admin với main

Codex hỗ trợ rà 33 commit, hòa giải 26 file trong worktree riêng, bảo toàn chú thích/chức năng hai phía và điều tra lỗi baseline. Phạm vi, công cụ, kiểm chứng thực tế và giới hạn tại [khai báo tích hợp Admin](docs/ai-usage/lam-phu-cuong/admin-main-integration-2026-12-19.md) và [hồ sơ kiểm thử](docs/kiem-thu/admin-main-integration-2026-12-19.md). Không thao tác Git thay thành viên hoặc ghi dữ liệu lên môi trường chung.

## 19/12/2026 — Lâm Phú Cường: chuẩn bị tương thích trước PR #104

Codex hỗ trợ tách kiểu trình bày Admin và nhóm test ngày Dashboard, giữ 133 assertion, kiểm tra Date mock/fixture/selector SVG và giả lập #100 → #102 → #103 → #104 đạt 0 xung đột. Không nhập lịch sử hoặc chức năng OTP/social của PR phụ thuộc vào #104. Xem [khai báo chi tiết](docs/ai-usage/lam-phu-cuong/pr104-precompat-2026-12-19.md) và [kết quả kiểm thử](docs/kiem-thu/pr104-precompat-2026-12-19.md); kết quả mock được phân biệt với môi trường thật.
