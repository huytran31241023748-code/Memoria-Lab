# Cải tiến Yêu cầu liên hệ Admin — 18/12/2026

## Phạm vi và hành vi

- Nhánh `feature/admin-improvements`, working tree sạch lúc bắt đầu. Chỉ đổi phần Liên hệ trong `admin.html`, module `js/admin/contacts.js`, stylesheet mới `css/admin-contacts.css`, kiểm thử và hồ sơ liên quan.
- Ba thẻ Tổng yêu cầu/Chưa xử lý/Đã xử lý; lọc trạng thái/chủ đề và Làm mới; desktop hai cột 45:55 kéo giãn bằng nhau về chiều cao. Danh sách dùng thẻ chọn có avatar chữ từ tên khách, mã, chủ đề, thời gian và badge; không dùng details/summary.
- Chi tiết có đầy đủ thông tin từ API, email/điện thoại/mã đơn/chủ đề/nội dung; trường tùy chọn trống ghi “Không cung cấp”. Không có chức năng gửi email hoặc trả lời trực tiếp.
- Giữ cả Đánh dấu đã xử lý và Mở lại yêu cầu từ nghiệp vụ cũ. Chỉ đổi dữ liệu giao diện sau PATCH thành công và trả đúng mã/trạng thái. Tự cập nhật thống kê, badge, danh sách, trang cuối khi bị rỗng và toast thành công trong 5 giây; lỗi giữ số/trạng thái cũ, không báo thành công giả.
- Mobile/tablet có màn chi tiết riêng và nút quay lại, trả focus về thẻ đã chọn. Fade In/hover 180ms và reduced motion. CSS mới giới hạn trong `.admin-contacts`; không sửa stylesheet của trang khác.
- Giữ các điểm nối HTML tĩnh `data-contact-list/status/refresh` cho khung Admin và trạng thái chờ khởi tạo. Không đổi điều hướng sidebar hoặc xác thực/phân quyền.

## Căn cứ API và số liệu thực

- `backend/src/models/contact.model.js` hiện trả tối đa 25 dòng qua `GET /api/admin/contacts`, có `next_before` nhưng không có tổng. Validator chỉ nhận `status` và `before`; chưa có lọc chủ đề ở server.
- Giữ API: frontend đọc các trang không lọc bằng `before` tới `next_before=null`, xác minh ID duy nhất, cursor giảm và khớp dòng cuối, trạng thái/chủ đề hợp lệ. Chỉ sau khi đọc đủ mới công bố dữ liệu, tổng và số theo trạng thái.
- Lọc chủ đề/trạng thái và phân trang 6 dòng hoạt động trên toàn bộ tập đã đọc, không phải một trang API. Các thẻ thống kê là tổng toàn bộ tập đã đọc, không đổi theo bộ lọc. Đã kiểm tra bằng fixture 31 yêu cầu trải qua 2 trang API.
- Khi mới tải, lỗi hoặc chưa đọc đủ, thống kê hiện “—”. Khi API xác nhận tập rỗng, cả ba thẻ mới hiện 0. Lỗi giữa chừng không hiển thị số từ trang đầu.
- PATCH giữ nguyên `admin/contacts/:contactId/status` với `{status:'new'|'resolved'}`. Không sửa backend hoặc SQL.
- Giới hạn: API hiện không có aggregate hoặc snapshot SQL nguyên tử. Lần làm mới phải đọc toàn bộ các trang, có thể lâu nếu dữ liệu lớn; dữ liệu phát sinh/được người khác cập nhật trong lúc duyệt cursor không phải snapshot transaction đồng thời. Thống kê phản ánh lượt đọc hoàn tất và các thay đổi đã được API xác nhận tại giao diện; dùng Làm mới để lấy lại dữ liệu.

## Kết quả kiểm tra

Windows PowerShell, Node.js v26.13.1 (repo khai báo 24.x), JSDOM và Microsoft Edge headless qua CDP. Kiểm thử dùng fixture/mock, không dùng phiên Admin thật, gửi thư hoặc ghi Azure.

| Lệnh/ca kiểm tra | Kết quả |
| --- | --- |
| `node --test backend/tests/admin-contacts-ui.test.js backend/tests/contact.test.js backend/tests/admin-shell.test.js` | 37/37 đạt. Bao gồm cursor nhiều trang, snapshot thiếu/trùng/sai, tổng toàn bộ, lọc kết hợp, phân trang, chọn/quay lại, XSS, API quyền, PATCH thành công/thất bại/mở lại, loại thẻ khỏi bộ lọc, dồn trang cuối, request cũ và điều hướng shell. |
| `node backend/tests/admin-contacts-browser.cjs` | Đạt trên Edge thật với server HTTP fixture độc lập; chỉ mock GET/PATCH. |
| Desktop 1672, 1366, 1101 px | Không tràn ngang; tỷ lệ cột trái đo được khoảng 45%, chênh mép trên/dưới đều 0 px. |
| Tablet/mobile 1024, 768, 390, 320 px | Không tràn ngang; chọn thẻ mở chi tiết riêng, quay lại danh sách hoạt động. |
| Trạng thái | Loading, Empty, 401, 403, 503, lỗi ở trang cursor thứ hai và retry đạt; dữ liệu riêng tư/thống kê cũ được dọn khi lỗi quyền hoặc rời trang. |
| Thao tác trình duyệt | Lọc kết hợp, xử lý/mở lại, toast sau thành công, lỗi PATCH không đổi số, reduced motion đạt. |
| `npm.cmd run check` | Đạt. |
| `npm.cmd run build` | Đạt, tạo 404 file frontend trong `public/` được Git bỏ qua. |
| `npm.cmd test` sau khi giữ các điểm nối HTML của shell | 1000 ca: 996 đạt, 1 lỗi Dashboard ngoài phạm vi, 3 bỏ qua do cần SQL thật. |
| `git status`, `git diff`, `git diff --check` | Đã rà phạm vi file; không stage, commit, push hoặc tạo PR. |

Lỗi còn tồn tại ngoài phạm vi: `backend/tests/admin-dashboard-frontend.test.js:160` kiểm tra `.admin-dashboard-line` không tìm thấy phần tử. Đây cũng là lỗi đã ghi nhận trong lượt cải tiến Đánh giá trước đó. Không sửa Dashboard theo giới hạn yêu cầu. Log toàn bộ lượt cuối nằm trong `%TEMP%/memoria-contacts-full-test-final.log`.

Script browser lưu ảnh desktop/mobile và các trạng thái vào thư mục tạm `memoria-contacts-ui-*` và in đường dẫn kết quả. Dữ liệu/số trên ảnh kiểm thử là fixture, không phải số liệu của Azure. Có thể chạy lại script để tạo ảnh mới.

## Khai báo AI và giới hạn nghiệm thu

Codex hỗ trợ đọc API, viết kế hoạch, HTML/CSS/JS, kiểm thử và hồ sơ theo yêu cầu/ảnh demo. Không dùng số trong ảnh demo làm dữ liệu runtime. Khai báo AI lưu ở hồ sơ riêng để tuân thủ phạm vi chỉ các file Liên hệ, không cập nhật nhật ký toàn cục.

Chưa nghiệm thu bằng phiên Admin trên Azure thật, Node.js 24, Firefox/Safari hoặc thiết bị cảm ứng thật. Thành viên phụ trách cần rà diff và kiểm tra dữ liệu triển khai trước khi nghiệm thu nghiệp vụ trên môi trường chung.
