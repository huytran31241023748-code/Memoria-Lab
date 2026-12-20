# Cải tiến giao diện Đánh giá Admin — 18/12/2026

## Phạm vi

- Nhánh `feature/admin-improvements`. Working tree sạch khi bắt đầu. Chỉ sửa `js/admin/reviews.js`, `css/admin-reviews.css`, kiểm thử và hồ sơ riêng của trang Đánh giá.
- Bốn thẻ thống kê, danh sách gọn có avatar chữ từ tên khách, ngày, sao, trạng thái phản hồi và hiển thị; chi tiết có ảnh, fallback ảnh lỗi, mở ảnh bằng URL Admin hiện có, bộ đếm ký tự, nút thao tác và trạng thái chọn/hover/focus.
- Desktop hai cột gần bằng nhau, mép trên và dưới thẳng hàng. Tablet/mobile giữ luồng chọn chi tiết/quay lại danh sách; không đặt chiều cao cố định cho danh sách. Có reduced motion.
- Không sửa API, SQL, lớp xác thực/phân quyền, Dashboard, HTML hoặc các thay đổi trước đó của người dùng.

## Dữ liệu thống kê

- Tận dụng lượt đọc `GET /api/admin/reviews?page=...&limit=50` đã có cho bộ lọc sản phẩm; không tạo endpoint mới.
- Chỉ công bố thống kê đầy đủ khi tổng số review_id duy nhất khớp tổng API, không có bản ghi trùng và tổng không đổi giữa các trang. Lỗi mạng riêng ở bước tổng hợp vẫn cho xem danh sách; lỗi 401/403 ẩn dữ liệu và thống kê.
- Tổng đánh giá và số có/chưa có phản hồi tính trên toàn bộ đánh giá, không phụ thuộc bộ lọc hoặc trang đang xem. `admin_reply=null` hoặc chuỗi rỗng là chưa phản hồi; thiếu trường này thì không suy đoán trạng thái.
- Điểm trung bình chỉ tính các đánh giá hiển thị theo quy tắc công khai hiện có, ghi rõ trên thẻ. Không có đánh giá hiển thị hoặc thiếu điểm hợp lệ thì hiển thị “—”. Dữ liệu rỗng đã được API xác nhận cho tổng/đã phản hồi/chưa phản hồi bằng 0.
- Số được cập nhật sau khi API xác nhận lưu phản hồi/đổi trạng thái. Thống kê không phải snapshot SQL nguyên tử; dữ liệu lớn cần nhiều lượt đọc phân trang. Khi dữ liệu không đủ hoặc thay đổi tổng trong lúc đọc, giao diện báo chưa khả dụng thay vì đưa số ước lượng.

## Kiểm chứng

Môi trường: Windows PowerShell, Node.js v26.13.1 (repo khai báo 24.x), JSDOM và Microsoft Edge headless qua CDP. Các ca dưới đây dùng API mock/fixture; không đăng nhập hay ghi lên Azure, R2 hoặc dữ liệu khách thật.

| Kiểm tra | Kết quả |
| --- | --- |
| `node --test backend/tests/admin-reviews-ui.test.js backend/tests/admin-users-reviews-ui.test.js backend/tests/admin-review-reply.test.js backend/tests/review-images.test.js backend/tests/reviews.test.js` | 44/44 đạt. Gồm hợp đồng API, quyền ảnh, quyền phản hồi, bộ lọc/phân trang, nhiều trang thống kê, thiếu dữ liệu, trùng ID, thay đổi tổng, rỗng, lỗi quyền, lưu phản hồi, giữ bản nháp và callback cũ. |
| `node backend/tests/admin-reviews-browser.cjs` | Đạt trên Edge; script tạo server HTTP mock riêng và profile tạm, không dùng cấu hình DB. |
| Responsive | Không tràn ngang tại 1672, 1366, 1024, 768, 390, 320 px. Ở 1672 và 1366 px, chênh mép trên và dưới của hai cột đều 0 px; tablet/mobile chọn chi tiết và quay lại hoạt động. |
| Trình duyệt: trạng thái và thao tác | Loading, Empty, Error 503, Forbidden 403 và retry đạt; ảnh tải được/không tải được, lưu phản hồi, ẩn đánh giá và cập nhật số liệu sau thành công đạt với fixture. |
| `npm.cmd run check` | Đạt. |
| `npm.cmd run build` | Đạt, tạo 403 file công khai trong `public/` được Git bỏ qua. |
| `npm.cmd test` | 982 ca: 978 đạt, 1 lỗi ngoài module Đánh giá, 3 bỏ qua do yêu cầu SQL thật. |
| `node --test backend/tests/admin-dashboard-frontend.test.js` | Tái hiện riêng 1 lỗi tại dòng 160: kiểm tra `.admin-dashboard-line` không tìm thấy phần tử; 14/15 đạt. Không sửa Dashboard theo giới hạn phạm vi. |
| `git status`, `git diff`, `git diff --check` | Đã rà file thay đổi riêng của trang Đánh giá; không stage/commit/push. |

Ảnh chụp kiểm tra được script lưu ở thư mục tạm; lượt cuối tại `D:\Temp\memoria-reviews-ui-NFxOtx` (desktop, mobile, Loading/Empty/Error/403). Đây là dữ liệu giả lập phục vụ kiểm thử, không phải số liệu nghiệm thu Azure. Có thể chạy lại script để tạo bộ ảnh mới.

## Khai báo AI và giới hạn bàn giao

Codex hỗ trợ phân tích mã/API, viết kế hoạch, cải tiến JS/CSS, bổ sung kiểm thử và chạy các lệnh trên theo ảnh và yêu cầu người dùng. Không dùng ảnh demo làm dữ liệu runtime. Khai báo được lưu tại hồ sơ riêng này để tuân thủ yêu cầu chỉ sửa file liên quan đến trang Đánh giá; không cập nhật nhật ký AI toàn cục.

Chưa nghiệm thu bằng phiên Admin trên Azure/R2 thật, Safari/Firefox hoặc thiết bị cảm ứng thật. Thành viên phụ trách cần kiểm tra dữ liệu triển khai và lỗi Dashboard nêu trên trước khi kết luận bộ test toàn dự án đạt.
