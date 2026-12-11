# Phân công tinh chỉnh giao diện và hiệu ứng website

Đồng bộ với bảng phân công chung và GĐ2 trong Docs ngày 07/12. Đây là nhiệm vụ lập trình, không phải chỉ thiết kế Figma hay viết Word. Giữ code đã hoàn thành làm nền để tinh chỉnh; không coi việc có tên file là đã có chức năng. Tương tác Figma do Yến/Vanh/Quyên tự triển khai theo phạm vi đã giao, không bổ sung danh sách hiệu ứng Figma.

## Phạm vi theo giai đoạn

| Giai đoạn | Đầu ra và người nhận |
| --- | --- |
| 2: 04–05/12 | Kim Anh bàn nền hover/focus, trạng thái nút, menu và thông báo ngày 04; chủ module áp dụng phản hồi cơ bản vào chức năng đang xây ngày 05. Không yêu cầu tinh chỉnh tất cả trang hoặc làm lại trang chủ ở GĐ2. |
| 3: 06–08/12 | Hợp đồng nghiệp vụ 06–07 giữ nguyên mốc; trang thông tin bàn Kim Anh ngày 07 để viết Word ngày 08. Tinh chỉnh các trang và hiệu ứng riêng hoàn thiện ngày 08, giao Huy/Quang dùng từ 09. |
| 4: 09–10/12 | Huy triển khai bản nhận ngày 08 vào ngày 09; chủ trang và Quang kiểm tra responsive, tương tác và luồng thật ngày 10. |
| 5: 11–12/12 | Chủ trang sửa lỗi ngày 11, kiểm tra lại ngày 12; Huy tích hợp ứng viên ngày 12, nghiệm thu toàn bản từ 13. |
| 6: 13/12 | Chủ trang và Quang nghiệm thu đủ Customer/Admin, ghi phiên bản và bằng chứng; không lấy kết quả API thay cho kiểm tra giao diện. |

Các ngày là kế hoạch gốc, không khẳng định nhiệm vụ đã hoàn thành. Nếu còn thiếu đầu ra, ghi hạn bù trước phần phụ thuộc; không sửa ngày ghi nhận hoặc tự báo đã kiểm thử.

## Người code và phần phải làm

| Trang/phần | Người code | File hoặc điểm vào | Hiệu ứng và phản hồi phù hợp | Bàn giao |
| --- | --- | --- | --- | --- |
| Trang chủ | Kim Anh | index.html, css/home.css; js/render-products.js cho dữ liệu, xử lý mới tách file theo trách nhiệm | Ưu tiên cao nhất: hover CTA/thẻ/ảnh, menu, nội dung xuất hiện khi cuộn, phản hồi tải; chuyển banner nếu thực sự có nhiều banner | GĐ3: 08, cho Huy/Quang |
| Danh sách và tám trang chi tiết | Kim Anh | products.html, product-detail.html và product-detail-02.html đến -08.html; css/products.css, css/product-detail.css, js/product-detail/, js/product-filters.js | Hover thẻ/ảnh/nút, đổi ảnh/lightbox, active tùy chọn, phản hồi lọc/sắp xếp, tải/rỗng/lỗi | Cơ bản GĐ2: 05; hoàn thiện GĐ3: 08 |
| Giới thiệu | Quang | about.html, css/about.css | Tinh chỉnh bố cục, hover liên kết/nút, xuất hiện nội dung nhẹ; bàn phím/cảm ứng dùng được | GĐ3: 07 cho Kim Anh viết 3.5.5; tiếp tục kiểm thử 10, sửa 11–12, nghiệm thu 13 |
| Liên hệ và hướng dẫn/FAQ/chính sách | Vũ Huy | contact.html, css/contact.css; dự kiến tạo help.html, css/help.css ở GĐ3; JS FAQ tách riêng nếu cần | Hover/focus, accordion FAQ, validation/phản hồi form nếu có; dùng nội dung chính sách đã chốt | GĐ3: 07 cho Kim Anh viết 3.5.6–3.5.7; tiếp tục kiểm thử/sửa/nghiệm thu như trên |
| Đăng ký/đăng nhập, hồ sơ/địa chỉ/mật khẩu, thiết kế đã lưu và lịch sử tài khoản | Quang | js/account/, js/pages/auth.js, js/pages/account.js | Focus/validation, ẩn/hiện mật khẩu, đang gửi/disabled, tab, thông báo; liên kết trang đơn của Quyên | Phản hồi cơ bản GĐ2: 05; giao diện đầy đủ GĐ3: 08 |
| Giỏ, checkout, kết quả đặt hàng, lịch sử/chi tiết đơn và bản sửa | Quyên | cart.html, css/cart.css, js/cart/, js/checkout/, js/order-history/, js/pages/checkout.js, js/pages/orders.js | Phản hồi +/- và xóa, popup xác nhận, active phương thức/voucher, đang gửi/lỗi/thành công, trạng thái đơn | Cơ bản GĐ2: 05; luồng 07, giao diện hoàn thiện 08 sau khi nhận đầu ra 07 |
| Kết quả thanh toán VNPay | Vũ Huy | js/payment-result/, js/pages/payment-result.js | Đang xác minh/thành công/thất bại/hủy; không tự xác nhận đã thanh toán bằng animation hoặc query string | Hợp đồng 06 cho Quyên; giao diện hoàn thiện 08 |
| Tạo quà/Photobooth | Vanh | js/photobooth/, js/pages/photobooth.js; HTML/CSS theo bảng đường dẫn bên dưới; ghi trong PR | Camera/loading/quyền, đếm ngược, chụp lại, chọn khung/filter active; có tải ảnh dự phòng | Theo hợp đồng và mốc Studio/Photobooth do Vanh phụ trách |
| Custom Studio | Vanh | js/studio/, js/pages/studio.js; HTML/CSS theo bảng đường dẫn bên dưới; ghi trong PR | Active công cụ/lớp, đóng/mở bảng, chọn sticker/nền, undo/redo có phản hồi, đang lưu/xuất/lỗi | Mẫu GĐ2: 05; API lõi 06, combo/xuất 07, UI hoàn thiện 08 |
| Trang kỷ niệm và chỉnh nội dung | Huy | js/memory/, js/pages/memory.js; HTML/CSS theo bảng đường dẫn bên dưới; ghi trong PR | Phản hồi nút, tải/lỗi/quyền, chuyển ảnh/nội dung nhẹ; nhạc chỉ chạy sau thao tác người xem | Bản đầu 05; hợp đồng 06; UI/quyền 07, kiểm tra kết nối 08 |
| Admin | Cường giữ shell/dashboard/duyệt/tài nguyên/voucher/file in; Kim Anh: sản phẩm/đánh giá; Quang: người dùng; Quyên: đơn; Vũ Huy: payment/shipping | Các file chuyên môn js/admin/; Cường giữ shell.js, dashboard.js, approval.js, assets.js, vouchers.js, print.js | Sidebar/menu active, hover dòng/nút, modal, tải/rỗng/lỗi; phản hồi duyệt và tải file; không viết lại nghiệp vụ của chủ module | Shell cơ bản 04; màn hình chuyên môn 07 để Cường ghép 08; kiểm tra/sửa/nghiệm thu 10–13 |

Trang mới ghi trên đây là đầu ra dự kiến, chưa được tạo bởi lần cập nhật tài liệu này. Chủ module ghi đường dẫn HTML/CSS trong PR trước khi tạo, bám sitemap và điểm vào JS hiện có; không dồn nghiệp vụ vào js/pages/. Chỉ dùng tính năng thuộc phạm vi dự án. Tạo quà dẫn đúng luồng chụp hoặc tải ảnh, không tự mở rộng menu chính; help.html liên kết từ footer theo sitemap.

## Tránh sửa chồng chéo

- Kim Anh sửa chính css/style.css và tiện ích js/components/; js/components/interactions.js chỉ tạo khi cần tái sử dụng. Chủ trang sửa CSS/JS riêng, gửi yêu cầu phần chung cho Kim Anh; không sao chép một bộ hiệu ứng toàn cục khác vào từng trang.
- Cường giữ shell Admin; chủ màn hình sửa file chuyên môn. Huy điều phối merge PR đụng chung HTML/CSS; ghi vị trí sửa, phiên bản và người nhận trong PR.
- Danh sách sửa riêng A–B Huy đã nhận vẫn giữ; người phụ trách trang phối hợp trước khi sửa cùng đoạn. Đây là phân công bổ sung, không ghi đè code hoặc kết quả thành viên.
- Giao tiếp cần cho chức năng phải bàn trước theo mốc 06–07; không để bên nhận đợi animation hoàn thiện ngày 08. Chủ trang tự kiểm tra bằng dữ liệu thử hợp lệ; ghi rõ thử riêng hay tích hợp.

## Kiểm tra và báo cáo

Không áp một số lượng hiệu ứng bắt buộc. Trang chủ được đầu tư nhiều nhất; trang nghiệp vụ ưu tiên phản hồi rõ, không chuyển động làm sai canvas/file in hoặc che lỗi. Kiểm tra 1366/768/390 px, bàn phím/focus, cảm ứng, giảm chuyển động và nội dung vẫn dùng được khi animation lỗi. Hover có cách thao tác tương ứng trên cảm ứng.

Ghi kết quả vào docs/kiem-thu/ket-qua.csv, lỗi vào docs/kiem-thu/loi-va-kiem-tra-lai.csv theo định dạng hiện có; chưa chạy thì không ghi Đạt. PR bàn code, file, cách thử, người nhận và ảnh/video minh chứng khi cần. Word vẫn viết trong Docs: Kim Anh giữ 3.4–3.5, nhận đầu ra giới thiệu của Quang và liên hệ/hướng dẫn của Vũ Huy ngày 07 để viết ngày 08. Chủ chức năng viết phần hiệu ứng riêng tại mục chức năng của mình; không tạo mục Word trùng.

## HTML/CSS cần tạo hoặc tiếp tục theo chức năng

| Người thực hiện | Đường dẫn dự kiến | Phạm vi |
| --- | --- | --- |
| Huy | `memory.html`, `memory-edit.html`, `css/memory.css` | Chỉ phần chức năng đang làm ở GĐ2; phần còn lại và tinh chỉnh đầy đủ GĐ3. Tiếp tục file đã có, không tạo lại. |
| Quang | `login.html`, `register.html`, `password-reset.html`, `account.html`, `css/account.css` | Chỉ phần chức năng đang làm ở GĐ2; phần còn lại và tinh chỉnh đầy đủ GĐ3. Tiếp tục file đã có, không tạo lại. |
| Kim Anh | `products.html`, `product-detail.html`, `css/products.css`, `css/product-detail.css`, `js/product-detail/` | Danh sách, chi tiết 8 sản phẩm và upload ảnh; phối hợp Vanh/Yến/Quang/Quyên theo hợp đồng, không sở hữu Photobooth. |
| Quyên | `checkout.html`, `order-result.html`, `orders.html`, `order-detail.html`, `css/checkout.css`, `css/orders.css` | Chỉ phần chức năng đang làm ở GĐ2; phần còn lại và tinh chỉnh đầy đủ GĐ3. Tiếp tục file đã có, không tạo lại. |
| Vanh | `studio.html`, `css/studio.css` | Chỉ phần chức năng đang làm ở GĐ2; phần còn lại và tinh chỉnh đầy đủ GĐ3. Tiếp tục file đã có, không tạo lại. |
| Vũ Huy | `payment-result.html`, `css/payment-result.css`, `help.html`, `css/help.css` | Chỉ phần chức năng đang làm ở GĐ2; phần còn lại và tinh chỉnh đầy đủ GĐ3. Tiếp tục file đã có, không tạo lại. |
| Cường | `admin.html`, `css/admin.css` | Chỉ phần chức năng đang làm ở GĐ2; phần còn lại và tinh chỉnh đầy đủ GĐ3. Tiếp tục file đã có, không tạo lại. |

Các đường dẫn mới là đầu ra dự kiến, không phải file đã hoàn thành. Cường sửa HTML/CSS Admin dùng chung; chủ màn hình sửa JS chuyên môn. Các trang chưa có khi cập nhật tài liệu không được thêm vào chỉ mục file đang tồn tại. Huy phối hợp chủ trang cấu hình URL/tài nguyên tĩnh trên Vercel trước tích hợp, giữ link nội bộ đúng và không tự xóa/di chuyển phần đã chạy.
