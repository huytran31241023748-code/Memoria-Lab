# Khai báo sử dụng AI — GĐ6: Thiết kế lại giao diện trang Hướng dẫn & FAQ

- **Thành viên** Vũ Trọng Huy (Vũ Huy)
- **Thời gian** 18/12/2026
- **Công cụ** Claude Code (mô hình Claude Opus 5.5) trong ứng dụng Claude Desktop, thao tác trên repo local `D:\PTUD\Memoria-Lab`
- **Phần bàn giao** Nhánh local `feature/vu-huy-faq-redesign` tạo từ `main` (`09f353b`). Chưa commit và chưa tạo PR; thành viên tự kiểm tra rồi quyết định commit/push.

## Yêu cầu

Leader giao Vũ Huy làm lại giao diện trang Hướng dẫn & FAQ (`help.html`) cho gọn, dễ đọc và đồng nhất với Memoria Lab. Yêu cầu gửi cho AI gồm:

- Chỉ sửa `help.html`, `css/help.css`, và tạo JS riêng cho FAQ nếu cần thiết, sau khi giải thích lý do.
- Giữ nguyên 16 câu hỏi, 4 nhóm, ý nghĩa câu trả lời, bảng phí, chính sách và thông tin liên hệ. Không viết thêm chính sách mới.
- Không sửa `contact.html`, CSS dùng chung, Header, Footer và các trang khác. Không đổi URL hoặc điều hướng.
- Accordion theo mẫu W3C: button thật, `aria-expanded`, `aria-controls`, dùng được bằng bàn phím, focus rõ, không chỉ dựa vào màu và hỗ trợ giảm chuyển động. Có thể thêm tìm câu hỏi và trạng thái không tìm thấy.
- Kiểm tra ở 390/768/1366 px, xem console, chạy test dự án và `git diff --check`. Không commit, không push.

## Phần AI hỗ trợ

- **Khảo sát.** AI đọc `help.html`, `css/help.css` (tạo trong commit `501246b`), các liên kết tới `help.html` ở 19 footer, test `backend/tests/frontend.test.js` và token màu trong `css/style.css`. AI cũng đối chiếu mục 3.5.7 của báo cáo nhóm. Kết luận: FAQ là trang tĩnh dùng `<details>`/`<summary>`, chưa có `aria-expanded` và chưa có tìm kiếm.
- **HTML.** AI dùng một script chuyển 16 khối `<details>` sang cấu trúc `h3 > button[aria-expanded][aria-controls]` cùng panel câu trả lời. Phần HTML câu trả lời được chép nguyên văn. AI thêm nhãn đầu trang, ô tìm câu hỏi, dòng trạng thái `role="status"`, khối "Không tìm thấy câu hỏi phù hợp", và số thứ tự cùng số câu hỏi cho từng nhóm. Header, footer, mục lục, id các nhóm và id các câu hỏi giữ nguyên.
- **CSS.** AI viết lại `css/help.css` chỉ dùng biến chung (`--primary`, `--accent`, `--border`, `--radius-card`…) và không ghi đè lớp dùng chung.
  - Từ 900 px trở lên, mỗi nhóm chia hai cột: tiêu đề nhóm cố định (sticky) và danh sách câu hỏi.
  - Biểu tượng là dấu cộng khi đóng, dấu trừ khi mở, để trạng thái không chỉ dựa vào màu.
  - Câu trả lời mở/đóng bằng chuyển động `grid-template-rows`, tắt khi bật `prefers-reduced-motion`.
- **JavaScript.** AI viết `js/help/faq.js` (không dùng thư viện), gồm các chức năng:
  - Đóng/mở nhiều câu cùng lúc.
  - Tự mở câu hỏi khi URL có `#id`.
  - Tìm câu hỏi không phân biệt dấu tiếng Việt.
  - Ẩn nhóm không có kết quả và hiện trạng thái rỗng.
  - Nút "Xóa tìm kiếm" và phím Esc để xóa tìm kiếm.

  Khi trình duyệt không chạy JavaScript, mọi câu trả lời vẫn hiển thị và ô tìm kiếm được ẩn.
- **Sửa lỗi trong lúc kiểm thử.**
  - Ở desktop, nhóm không khớp kết quả vẫn hiện vì lớp lưới ghi đè `[hidden]`; AI đã tăng độ ưu tiên của selector.
  - Ở 390 px, chữ gợi ý trong ô tìm kiếm bị cắt; AI đã rút ngắn.
  - Tiêu đề cột "Phí giao" bị xuống dòng; AI đã giữ trên một dòng.
  - AI có thử thêm đoạn cuộn tới neo khi tải trang, rồi gỡ bỏ. Trình duyệt xem trước cũng không cuộn tới neo ở `contact.html` (trang không có JavaScript), nên đây là giới hạn của môi trường xem trước.

## Kết quả đã kiểm chứng (18/12/2026, máy local)

- **Đối chiếu trước/sau.** Script đối chiếu chạy bằng JSDOM, nằm ngoài repo. Kết quả: 82/82 mục đạt.
  - 16 câu hỏi giữ đúng id, thứ tự và nhóm.
  - Nội dung câu hỏi và HTML câu trả lời giống bản trước.
  - Header, footer, mục lục, tiêu đề và khối hỗ trợ không đổi.
  - Không có id trùng.
  - Các mốc chính sách vẫn còn: 15 phút, 24 giờ, 20.000đ, 30.000đ, 40.000đ, 300.000đ, COD, VNPay Sandbox.
  - Các chức năng JavaScript chạy đúng: mở/đóng, mở theo `#id`, tìm có dấu và không dấu, trạng thái rỗng, nút xóa và phím Esc.
- **Trình duyệt.** Chạy trên server tĩnh `127.0.0.1`, không có backend.
  - Xem ở 1366, 768 và 390 px; không có tràn ngang.
  - Tab, Enter và Space mở/đóng đúng, viền focus hiển thị.
  - Console không có lỗi JavaScript. Các lỗi 404 chỉ đến từ `/api/auth/me` và `/api/cart` do không chạy backend.
- **Test dự án.**
  - `npm run check` đạt.
  - `npm run build` đạt.
  - `git diff --check` không báo lỗi.
  - `npm test` cho 977 test: 973 đạt, 1 lỗi, 3 bỏ qua. Test lỗi là `admin-dashboard-frontend.test.js` ("Dashboard chọn cả tám KPI…"). Test này cũng lỗi trên `main` chưa sửa, không liên quan FAQ và không được sửa trong lượt này.

## Phần thành viên kiểm tra

- Vũ Huy xác nhận phạm vi file, đồng ý tạo `js/help/faq.js` và chọn làm FAQ trước phần cá nhân hóa trang chủ.
- *Cần Vũ Huy bổ sung sau khi tự đọc diff và thử trên trình duyệt:* những điểm đã tự kiểm tra hoặc chỉnh lại, và kết quả trên Vercel/Render nếu có.

## Giới hạn

- Chưa có test FAQ trong `backend/tests`. Script đối chiếu hiện chỉ lưu ở máy local, chờ quyết định có đưa vào repo hay không.
- Chưa kiểm tra bằng trình đọc màn hình thật. Ngữ nghĩa ARIA mới được kiểm tra qua cây accessibility của trình duyệt.
- Hình 3.75–3.76 và phần giải thích `details/summary` ở mục 3.5.7 của báo cáo cần cập nhật theo giao diện mới.
- Bản ghi này chưa được thêm vào danh mục trong `AI_USAGE_LOG.md`, vì việc đó làm thay đổi số bản khai báo đang thống kê. Cần leader đồng ý.
