# Khai báo sử dụng AI — GĐ3: VNPay Sandbox, kết quả thanh toán, Admin thanh toán/vận chuyển, Hướng dẫn

- **Thành viên** Vũ Trọng Huy (Vũ Huy)
- **Công cụ** Claude Code (Claude)
- **Phần bàn giao** Nhánh GĐ3 của Vũ Huy (PR tạo sau khi upload)

## Yêu cầu và phần AI hỗ trợ

- **Audit.** AI đối chiếu `main` (`5796999`) với kế hoạch GĐ3, quyết định của leader và tài liệu module. Kết quả là bảng hiện trạng, phần đã có, phần còn thiếu và phụ thuộc.
- **VNPay.** AI sửa cấu hình để chỉ chấp nhận hai máy chủ Sandbox qua HTTPS và so khớp chính xác tên máy chủ. Return được bổ sung kiểm tra mã website, số tiền và tiền tệ. IPN đưa giao dịch có tiền tệ khác VND vào đối soát. Return vẫn chỉ đọc.
- **Kết quả thanh toán.** AI viết module `js/payment-result/` và `css/payment-result.css`. Module gắn vào `order-result.html` của Quyên theo quyết định của leader. Hướng dẫn tích hợp do AI soạn; Quyên là người áp dụng. Theo tiêu chí nghiệm thu 10/10.1/10.2, AI bổ sung nhóm nút theo từng trạng thái, thanh toán lại cùng đơn (khóa nút, không gửi trùng), nút tải thành phẩm (dùng API sẵn có của Vanh/Yến, chỉ hiện khi file sẵn sàng) và nút Tạo trang kỷ niệm cho dòng SP7 (dùng trang của Huy leader). AI không tạo API giả, không sửa module của thành viên khác.
- **Admin.** AI viết API và màn hình Admin Thanh toán (chỉ đọc) và Admin Vận chuyển. Theo quyết định leader ngày 11/12, AI bổ sung điều kiện: đơn VNPay phải ở trạng thái `paid` và đã vào sản xuất thì mới được chuyển sang `ready_to_ship`.
- **Hướng dẫn/FAQ.** AI soạn `help.html` và `css/help.css`, chỉ dùng nội dung đã chốt trong tài liệu và quyết định của leader.
- **SQL.** AI soạn migration `011` gồm ba phần: cấu trúc chỉ mục, dữ liệu thử chỉ dùng local và kiểm tra chỉ đọc. Trước khi chọn số, AI đã rà danh mục migration trên toàn bộ nhánh remote.
- **Tài liệu.** AI soạn tài liệu bàn giao `docs/api/payments-shipping-gd3-handoff.md`, cập nhật bản đồ trách nhiệm và tài liệu module, và soạn bản nháp Word 3.9.
- **Return URL.** AI tra tài liệu repo và mở trực tiếp `https://memorialab.vercel.app/order-result.html`. Trang tồn tại. `/api/health` qua proxy Vercel trả về `running`.
- **Review cuối 11/12 (theo phát hiện của review độc lập ChatGPT).** AI sửa Return kết hợp trạng thái lần thử với `payment_status` và `grand_total`; IPN/tạo yêu cầu đối chiếu `attempt.amount` với `grand_total`; khối kết quả xử lý 401/403, đơn paid bởi lần thử khác, thiếu `design_id`/`version_id`, SP8 thiếu thành phần; viết test HTTP trên `createApp` thật cho HEAD/GET tải thành phẩm; thêm xem lịch sử ở Admin Vận chuyển (dùng API sẵn có); thêm FAQ cá nhân hóa và sau thanh toán vào `help.html` theo nội dung Vũ Huy xác nhận; thêm chốt chặn môi trường cho seed-local và chú thích nhóm kiểm tra cho verify. Đối soát/hoàn tiền thủ công ghi là phụ thuộc Q11, không triển khai.
- **Bàn giao cuối 11/12.** Theo cho phép của Vũ Huy, AI chạy lại 011/seed-local/verify bản mới trên đúng hai database thử (guard kiểm tra máy, instance, `DB_NAME()`), thêm mục verify 11d sau khi phát hiện thiếu kiểm tra "đã vào sản xuất", cài 11 lỗi trong transaction rồi rollback để kiểm tra verify, chạy lại 29 ca. AI đọc `QuyDinhDoAnNhom_PTUDTMDT_V2.pdf` (Chương III, 11 mục) để sắp xếp bản nháp Word. Khi chụp lại ảnh mock, AI phát hiện và sửa lỗi CSS `display` ghi đè `hidden` trong `css/admin-payments-shipping.css`, có test.
- **Sau review ZIP 11/12.** Theo hai điểm review của Vũ Huy, AI sửa `js/payment-result/result.js`: chỉ hiện mã đơn/số tiền khi API chi tiết đơn xác nhận quyền (401/403 không lộ thông tin); khi kiểm tra lại lỗi thì xóa dữ liệu và hành động cũ. Thêm 3 test hồi quy; đã thử bỏ phần sửa thì 3 test này lỗi. Không sửa SQL, Return hay IPN.

## Kết quả đã kiểm chứng

- Toàn bộ là kiểm thử mock/unit chạy trên bản sao `main`: Node test và jsdom, model thay bằng dữ liệu giả. Số liệu cụ thể nằm trong báo cáo bàn giao.
- `npm run check` đạt. Bản cuối: `npm test` 436 ca, 431 đạt, 0 lỗi, 3 bỏ qua, 2 todo (bỏ qua/todo thuộc module khác).
- Giao diện Hướng dẫn, khối kết quả thanh toán và màn Admin được xem ở 1366, 768 và 390 px. Lần xem dùng server tĩnh local với API giả, nên đây là minh chứng mock.

## Giới hạn

- SQL Server local: AI chạy migration 011 trên hai database thử riêng do Vũ Huy cho phép, viết dữ liệu thử và 29 ca kiểm thử ràng buộc (rollback). Bản script sau review đã chạy lại cùng ngày (log riêng). Đây là kiểm thử tầng CSDL; chưa chạy backend Node trên SQL thật, chưa chạy Azure và chưa thử VNPay Sandbox thật.
- Phần nối khối kết quả vào `order-result.html` chờ Quyên. Phần gắn màn Admin vào `admin.html` chờ Cường. Link `help.html` ở chân trang chờ Yến/Huy.
- Vũ Huy rà soát và xác nhận nội dung trước khi tự tạo nhánh, upload và tạo PR.
