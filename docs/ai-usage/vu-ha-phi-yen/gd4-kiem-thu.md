# AI Usage – GD4 Kiểm thử (Memoria Lab)

> **Phạm vi:** Ghi nhận các phiên sử dụng ChatGPT hỗ trợ hoạt động kiểm thử, rà soát kết quả và hoàn thiện tài liệu kiểm thử Memoria Lab từ ngày 14/12/2026 đến ngày 18/12/2026.
>
> **Nguyên tắc:** Phân biệt rõ nội dung AI hướng dẫn, đề xuất với thao tác thành viên đã thực hiện và kết quả đã xác nhận. Việc AI soạn quy trình hoặc kết quả mong đợi không tự động được xem là bằng chứng kiểm thử thành công.

---

## 14/12/2026: Kiểm thử SQL Injection và kiểm tra trạng thái API — ChatGPT

- **Task:** Hỗ trợ Yến kiểm thử bảo mật đầu vào tìm kiếm sản phẩm, kiểm tra API Health và đánh giá phản hồi của API sản phẩm trên môi trường local.

- **Yêu cầu được xử lý:**
  - Kiểm tra endpoint `http://localhost:3000/api/health`.
  - Kiểm tra chức năng tìm kiếm sản phẩm thông qua `GET /api/products/?search=photo`.
  - Thử payload SQL Injection `' OR '1'='1` trên tham số tìm kiếm.
  - Hướng dẫn sử dụng PowerShell và `curl.exe` để gửi request, đọc phản hồi và thu thập ảnh minh chứng.

- **Phạm vi AI hỗ trợ:**
  - Cung cấp lệnh gọi API Health và API tìm kiếm sản phẩm.
  - Hướng dẫn so sánh kết quả tìm kiếm hợp lệ với kết quả khi truyền payload SQL Injection.
  - Hỗ trợ rà soát cách sử dụng `request.input()` và tham số `@search` trong truy vấn.
  - Đề xuất cách ghi nhận kết quả và lưu ảnh minh chứng.

- **Môi trường kiểm thử:**
  - Backend local: `http://localhost:3000`.
  - Công cụ: Windows PowerShell, `curl.exe`.
  - Endpoint Health: `/api/health`.
  - Endpoint sản phẩm: `/api/products/`.

- **Kết quả người dùng xác nhận:**
  - API Health trả về `success=True`, trạng thái máy chủ `running`.
  - Tìm kiếm với `search=photo` trả về dữ liệu sản phẩm.
  - Payload SQL Injection trả về `success=True` và `data={}`, không làm truy vấn trả về toàn bộ danh sách sản phẩm.
  - Truy vấn sử dụng `request.input()` và tham số `@search`.

- **Kết luận/giới hạn:** Trường hợp kiểm thử hỗ trợ đánh giá khả năng xử lý SQL Injection tại chức năng tìm kiếm sản phẩm. Kết quả của một payload không đại diện cho việc kiểm thử bảo mật toàn diện toàn hệ thống.

---

## 14/12/2026: Kiểm tra cấu hình bảo mật và xử lý lỗi máy chủ — ChatGPT

- **Task:** Hỗ trợ Yến rà soát việc quản lý cấu hình nhạy cảm trong repository và kiểm tra phản hồi lỗi máy chủ.

- **Yêu cầu được xử lý:**
  - Gộp các nội dung YEN-SEC-07 đến YEN-SEC-09 thành nhóm kiểm tra cấu hình và secrets dựa trên `.env.example`.
  - Giữ YEN-SEC-10 là trường hợp riêng để kiểm tra phản hồi khi API phát sinh lỗi HTTP 500.
  - Kiểm tra nguy cơ đưa thông tin bí mật vào Git, response hoặc log.
  - Gọi endpoint thử lỗi `GET /api/test-error-500`.

- **Phạm vi AI hỗ trợ:**
  - Hướng dẫn đối chiếu `.env.example`, `.gitignore` và các nhóm biến môi trường như `SQL_*`, `R2_*`, `BREVO_*`, `SESSION_SECRET`, `APP_BASE_URL`.
  - Hướng dẫn sử dụng lệnh:
    `curl.exe -i "http://localhost:3000/api/test-error-500"`.
  - Giải thích cách phân biệt phản hồi 404 với lỗi 500 thực tế.
  - Nhắc không đưa giá trị secret thật vào ảnh minh chứng hoặc báo cáo.

- **Kết quả người dùng xác nhận:**
  - `.env.example` có các khóa cấu hình nhưng giá trị để trống; cấu hình thật không được đưa vào Git.
  - Endpoint `/api/test-error-500` trả HTTP 404 với JSON `API_NOT_FOUND`, requestId `ffac4964-fb78-43bf-9479-d4f5e4b23f37`.

- **Kết luận/giới hạn:**
  - Nội dung kiểm tra repository và cấu hình được ghi nhận dựa trên việc rà soát `.env.example` và `.gitignore`.
  - YEN-SEC-10 chưa được xác nhận PASS vì endpoint trả 404, chưa chứng minh được middleware xử lý lỗi 500 hoạt động đúng.
  - Không kết luận các cảnh báo queue là nguyên nhân gây lỗi SQL hoặc API nếu chưa có log xác nhận.

---

## 14/12/2026: Kiểm tra kết nối SQL Server và điều tra lỗi API sản phẩm — ChatGPT

- **Task:** Hỗ trợ Yến kiểm tra kết nối database local và truy vết nguyên nhân API sản phẩm trả lỗi sau khi kết nối SQL Server thành công.

- **Yêu cầu được xử lý:**
  - Chạy `npm run db:check` để kiểm tra kết nối SQL Server.
  - Gọi `GET http://localhost:3000/api/products` để kiểm tra API đọc danh mục.
  - Hướng dẫn đọc log backend và xác định lỗi phát sinh trong quá trình xử lý request.
  - Phân biệt kết nối database thành công với việc schema và nghiệp vụ truy vấn hoạt động bình thường.

- **Phạm vi AI hỗ trợ:**
  - Hướng dẫn chạy backend bằng `npm run dev`.
  - Hướng dẫn gọi API bằng lệnh:
    `curl.exe -i "http://localhost:3000/api/products"`.
  - Đề xuất kiểm tra các tệp `backend/src/middlewares/error.middleware.js`, `backend/src/routes/products.routes.js`, `backend/src/controllers/products.controller.js` và log backend tương ứng.
  - Hỗ trợ phân tích phản hồi lỗi và định hướng truy vết từ route đến controller, service và model.

- **Kết quả người dùng xác nhận:**
  - `npm run db:check` báo kết nối SQL Server thành công.
  - `GET /api/products` trả HTTP 500 `INTERNAL_ERROR`, requestId `78facbe1-1ff3-417f-970c-c7b646b2f214`.

- **Kết luận/giới hạn:** Kết nối SQL Server đạt ở mức kiểm tra kết nối, nhưng API đọc sản phẩm chưa đạt tại thời điểm kiểm thử. Chưa có đủ bằng chứng trong phiên trao đổi để kết luận nguyên nhân gốc hoặc xác nhận API đã được khắc phục.

---

## 14/12/2026: Lập quy trình kiểm thử tính liên tục dữ liệu — ChatGPT

- **Task:** Hỗ trợ Yến chuẩn bị kiểm thử khả năng lưu trữ và duy trì dữ liệu, thuộc nhóm TC-PER-01 đến TC-PER-04.

- **Yêu cầu được xử lý:**
  - Kiểm tra dữ liệu sau khi lưu và tải lại trang.
  - Kiểm tra dữ liệu ảnh sau khi upload và reload.
  - Kiểm tra khả năng truy xuất dữ liệu sau khi đăng nhập lại.
  - Kiểm tra dữ liệu sau khi khởi động lại backend.
  - Xác định ảnh minh chứng cần thu thập cho từng trường hợp.

- **Phạm vi AI hỗ trợ:**
  - Đề xuất quy trình kiểm tra TC-PER-01: đối chiếu trạng thái trước và sau khi reload.
  - Đề xuất quy trình TC-PER-02: kiểm tra ảnh sau khi upload hoàn tất và sau khi reload.
  - Đề xuất quy trình TC-PER-03: kiểm tra dữ liệu trước reload, sau reload và sau khi đăng nhập lại; lưu ý trường hợp thiếu điều kiện nghiệp vụ hoặc schema có thể bị BLOCKED.
  - Đề xuất quy trình TC-PER-04: kiểm tra dữ liệu trước restart, log backend và trạng thái sau restart.
  - Hướng dẫn kiểm tra Network Request URL để xác định trình duyệt đang gọi backend local hay backend đã triển khai.
  - Nhắc chỉ restart backend local, không tác động vào SQL Server hoặc môi trường production.

- **Trạng thái tại thời điểm hướng dẫn:** Người dùng cho biết TC-PER-01 đến TC-PER-04 đang ở trạng thái chưa chạy và cần được hướng dẫn từng bước.

- **Kết quả/giới hạn:** AI hỗ trợ xây dựng quy trình và tiêu chí thu thập bằng chứng. Các bước được đề xuất không đồng nghĩa cả bốn trường hợp đã được thực hiện hoặc đạt. Kết quả cuối cùng phải căn cứ vào lần thực hiện và xác nhận thực tế của thành viên.

---

## 15/12/2026: Hướng dẫn kiểm thử cài đặt trên máy khác — ChatGPT

- **Task:** Hỗ trợ Yến xây dựng quy trình kiểm tra khả năng cài đặt và thiết lập Memoria Lab trên một máy tính khác, thuộc nhóm TC-DEP-01 và TC-DEP-02 trong mục 4.5.5.

- **Yêu cầu được xử lý:**
  - Kiểm tra cấu trúc source code và các tệp cần thiết để cài đặt dự án.
  - Kiểm tra phiên bản Node.js, npm và Git.
  - Xác định cách chuẩn bị môi trường và cấu hình phù hợp.
  - Đảm bảo không làm lộ secret hoặc tác động nhầm vào database dùng chung.

- **Phạm vi AI hỗ trợ:**
  - Đề xuất sử dụng PowerShell để kiểm tra thư mục và tệp:
    - `Get-Location`
    - `Test-Path .\backend\package.json`
    - `Get-ChildItem .\backend -Force`
  - Hướng dẫn kiểm tra repository, nhánh và trạng thái source bằng:
    - `git remote -v`
    - `git branch --show-current`
    - `git status --short`
  - Hướng dẫn kiểm tra công cụ bằng `node -v`, `npm -v`, `git --version`.
  - Nhắc sử dụng Node.js 24.x theo yêu cầu môi trường cài đặt mới của backend.
  - Hướng dẫn sử dụng cấu hình môi trường phù hợp và không chia sẻ secret.

- **Kết quả/giới hạn:** AI hỗ trợ xây dựng các bước kiểm tra và nội dung báo cáo. Các lệnh được đề xuất không tự chứng minh rằng máy khác đã cài đặt và vận hành thành công. Kết quả thực tế cần căn cứ vào thao tác và bằng chứng của thành viên.

---

## 15/12/2026: Xây dựng quy trình kiểm thử sao lưu và khôi phục — ChatGPT

- **Task:** Hỗ trợ Yến xây dựng và trình bày các trường hợp kiểm thử sao lưu, khôi phục dữ liệu trong mục 4.5.5, gồm TC-BKP-01 và TC-BKP-02.

- **Yêu cầu được xử lý:**
  - Kiểm tra quy trình sao lưu SQL Server database.
  - Kiểm tra khả năng restore bản sao lưu vào database kiểm thử khác mà không ghi đè database nguồn.
  - Đối chiếu schema và dữ liệu sau khôi phục.
  - Làm rõ phạm vi sao lưu SQL Database và dữ liệu object/metadata trên Cloudflare R2.
  - Hoàn thiện bảng mô tả mục tiêu, thao tác, kết quả mong đợi và trạng thái kiểm thử.

- **Phạm vi AI hỗ trợ:**
  - Đề xuất các bước backup database, restore sang database kiểm thử riêng và đối chiếu schema/dữ liệu fixture.
  - Đề xuất kiểm tra object trên R2 và metadata tương ứng để đánh giá tính nhất quán giữa dữ liệu SQL và tệp lưu trữ.
  - Hỗ trợ rút gọn nội dung bảng kiểm thử và chuẩn hóa cách diễn đạt.
  - Phân biệt việc tạo được bản backup với việc chứng minh restore thành công và dữ liệu sau restore đầy đủ.

- **Kết quả/giới hạn:** AI hỗ trợ thiết kế quy trình và hoàn thiện nội dung bảng kiểm thử. Trạng thái PASS chỉ được sử dụng khi có bằng chứng thực thi tương ứng. Việc backup không tự chứng minh khả năng restore; việc khôi phục đồng bộ SQL Server và Cloudflare R2 cần được kiểm chứng riêng.

---

## 15/12/2026: Kiểm thử email mock và phân biệt với gửi email thực tế — ChatGPT

- **Task:** Hỗ trợ Yến rà soát kiểm thử email của Memoria Lab, đặc biệt là minh chứng gửi email qua Brevo Transactional Email API.

- **Yêu cầu được xử lý:**
  - Đánh giá kết quả kiểm thử các service email và email đơn hàng.
  - Phân biệt kiểm thử bằng HTTP mock với việc gửi email thật qua Brevo.
  - Xác định loại ảnh minh chứng phù hợp cho báo cáo.

- **Phạm vi AI hỗ trợ:**
  - Hướng dẫn đọc kết quả chạy `email-service.test.js` và `orders-email.test.js`.
  - Giải thích rằng HTTP mock chỉ kiểm tra logic xử lý theo phản hồi giả lập, không chứng minh Brevo đã nhận và gửi email thật.
  - Hỗ trợ xác định minh chứng cần có cho trường hợp gửi email thực tế.

- **Kết quả người dùng xác nhận:**
  - Hai nhóm test `email-service.test.js` và `orders-email.test.js` được ghi nhận chạy thành công với HTTP mock.
  - Người dùng ưu tiên sử dụng ảnh email gửi thực tế thành công, không sử dụng ảnh giả lập làm minh chứng cho việc gửi email thật.

- **Kết luận/giới hạn:** Kết quả test mock và kết quả gửi email thực tế phải được báo cáo tách biệt. Chỉ kết quả gửi qua Brevo cùng email nhận được trong hộp thư mới chứng minh được luồng gửi thực tế.

---

## 17/12/2026: Hướng dẫn kiểm thử gửi email thực tế qua Brevo — ChatGPT

- **Task:** Hướng dẫn Yến chạy script kiểm tra kết nối và gửi email qua Brevo sau khi đã khai báo cấu hình môi trường.

- **Yêu cầu được xử lý:**
  - Kiểm tra sự tồn tại của script gửi email kiểm thử.
  - Chạy script với cấu hình backend.
  - Xác định dấu hiệu API Brevo chấp nhận yêu cầu gửi.
  - Kiểm tra email thực tế trong hộp thư đến và thư Spam.

- **Phạm vi AI hỗ trợ:**
  - Hướng dẫn kiểm tra tệp:
    `Test-Path "backend/scripts/test-email.js"`.
  - Đề xuất chạy:
    `node --env-file-if-exists=backend/.env backend/scripts/test-email.js`.
  - Giải thích thông báo kỳ vọng `Email request accepted by Brevo. Message ID: ...`.
  - Hướng dẫn đối chiếu Message ID và kiểm tra hộp thư người nhận, bao gồm thư mục Spam.

- **Kết quả/giới hạn:** AI hỗ trợ hướng dẫn chạy script kiểm thử Brevo sau khi cấu hình đã được khai báo. Chỉ kết luận gửi email thực tế thành công khi có kết quả chạy script và email được nhận trong hộp thư. Không dùng kết quả HTTP mock để thay thế minh chứng gửi thật.

---

## 17/12/2026: Tổng hợp kiểm thử triển khai, tài khoản, sản phẩm, giỏ hàng và dữ liệu — ChatGPT

- **Task:** Hỗ trợ Yến tổng hợp các hoạt động kiểm thử hệ thống trên website và môi trường cài đặt lại, đồng thời phân biệt chức năng đã kiểm tra với các giới hạn còn tồn tại.

- **Phạm vi kiểm thử người dùng đã mô tả:**
  - Truy cập website và API đã triển khai.
  - Cài đặt lại dự án từ source code và SQL scripts trên máy khác.
  - Tạo tài khoản demo và đăng nhập.
  - Đọc danh mục sản phẩm.
  - Mở giỏ hàng.
  - Kiểm tra dữ liệu SQL sau khi restart.
  - Thử quy trình dựng lại database bằng các script SQL.

- **Phạm vi AI hỗ trợ:**
  - Hệ thống hóa các nhóm chức năng và luồng API cần xem xét trong kiểm thử, gồm tài khoản, sản phẩm, thiết kế, giỏ hàng, đơn hàng, trang kỷ niệm QR, thanh toán, vận chuyển, voucher, upload, đánh giá, yêu thích, liên hệ và quản trị.
  - Hỗ trợ phân biệt kiểm tra triển khai website/API với kiểm tra khả năng phục hồi đầy đủ của dữ liệu.
  - Ghi nhận các giới hạn do người dùng cung cấp để tránh mô tả quá mức kết quả kiểm thử.

- **Kết quả và vấn đề người dùng đã ghi nhận:**
  - Người dùng mô tả đã truy cập website/API online, cài đặt lại source và SQL scripts, tạo tài khoản demo/đăng nhập, đọc danh mục, mở giỏ hàng và kiểm tra dữ liệu SQL sau restart.
  - Việc khôi phục đồng bộ SQL Server cùng object và metadata trên Cloudflare R2 chưa được xác nhận đầy đủ.
  - Khi đăng nhập trong lúc thiết kế, ảnh đã chọn được giữ lại nhưng frame, text và sticker bị mất.
  - Bản nháp đã lưu chưa khôi phục được preview.
  - API vẫn cho phép cập nhật đơn vị vận chuyển/mã theo dõi đối với đơn đã hủy.
  - Luồng địa chỉ cũ có thể lưu phường/xã không thuộc tỉnh/thành đã chọn.
  - VNPay chỉ được kiểm thử trong môi trường Sandbox; hoàn tiền vẫn xử lý thủ công.
  - Chưa đo được hiệu năng khi nhiều người dùng đồng thời hoặc khi mạng không ổn định.

- **Kết luận/giới hạn:** Nội dung trên được tổng hợp từ kết quả và vấn đề người dùng cung cấp. Không diễn giải các giới hạn thành lỗi đã được khắc phục. Kiểm thử restore đồng bộ SQL Server–R2, kiểm thử tải đồng thời và kiểm thử mạng không ổn định vẫn cần được ghi nhận là chưa xác nhận nếu chưa có bằng chứng riêng.

---

## 17/12/2026: Hoàn thiện tài liệu kiểm thử giao diện so với Figma — ChatGPT

- **Task:** Hỗ trợ Yến diễn đạt nhận xét đối chiếu giao diện website thực tế với thiết kế Figma trong tài liệu kiểm thử.

- **Yêu cầu được xử lý:**
  - Rà soát bảng gồm tên trang, giao diện thực tế, điểm khác biệt so với Figma, hướng xử lý và kết quả.
  - Diễn đạt rõ các điểm giao diện thực tế đã đáp ứng, những phần được bổ sung hoặc nâng cấp so với thiết kế.
  - Giữ cách trình bày ngắn gọn, có căn cứ, không tự thêm lỗi hoặc kết quả không được cung cấp.

- **Phạm vi AI hỗ trợ:** Chỉnh sửa câu chữ và chuẩn hóa nhận xét cho các khu vực như Header, Footer, Trang chủ và những trang người dùng đưa vào bảng. AI không tự thực hiện thao tác duyệt website hoặc đo đạc pixel-level giữa Figma và giao diện thực tế.

- **Kết quả/giới hạn:** AI hỗ trợ biên tập và diễn giải kết quả đối chiếu do người dùng cung cấp. Trạng thái PASS hoặc khác biệt của từng trang phải dựa trên việc thành viên trực tiếp quan sát giao diện và đối chiếu prototype.

---

## 18/12/2026: Tổng hợp và chuẩn hóa khai báo AI Usage cho giai đoạn kiểm thử — ChatGPT

- **Task:** Hỗ trợ Yến tổng hợp các phiên sử dụng AI từ ngày 14/12/2026 đến ngày 18/12/2026 thành tài liệu Markdown `gd4-kiem-thu`.

- **Yêu cầu được xử lý:**
  - Tổng hợp nội dung hỗ trợ kiểm thử bảo mật, API, database, tính liên tục dữ liệu, cài đặt, sao lưu/khôi phục, email và giao diện.
  - Ghi rõ ngày, mục tiêu, yêu cầu, phạm vi AI hỗ trợ, kết quả và giới hạn.
  - Phân biệt hướng dẫn kiểm thử với thao tác đã thực hiện.
  - Không ghi nhận PASS chỉ vì AI đã đề xuất quy trình hoặc soạn bảng kết quả.

- **Phạm vi AI hỗ trợ:** Tổng hợp lịch sử trao đổi, chuẩn hóa cách diễn đạt và tổ chức thành các phiên AI Usage độc lập trong cùng một tệp Markdown.

- **Kết quả:** Hoàn thiện nội dung khai báo AI Usage cho hoạt động kiểm thử Memoria Lab, ghi chú rõ các trường hợp có kết quả do người dùng xác nhận và các trường hợp mới dừng ở mức hướng dẫn/đề xuất.

---

## Ghi chú về tính chính xác của khai báo

1. **AI hỗ trợ không đồng nghĩa AI trực tiếp chạy kiểm thử.** Các thao tác PowerShell, `curl.exe`, thao tác trình duyệt, restart backend, kiểm tra email và backup/restore chỉ được ghi là đã thực hiện khi có xác nhận hoặc kết quả cụ thể từ người dùng.
2. **Không đồng nhất kết nối database với kiểm thử chức năng database.** Ngày 14/12, SQL Server kết nối thành công nhưng API sản phẩm vẫn trả HTTP 500.
3. **Không đồng nhất HTTP mock với tích hợp thật.** Test email mock ngày 15/12 không thay thế việc gửi email thực tế qua Brevo.
4. **Không đồng nhất backup với restore thành công.** Cần có bằng chứng restore vào môi trường kiểm thử và đối chiếu dữ liệu. Việc khôi phục đồng bộ SQL Server và Cloudflare R2 cần được kiểm chứng riêng.
5. **Không đồng nhất tài liệu kiểm thử với kết quả kiểm thử.** Những trường hợp AI đề xuất bước thực hiện, tên ảnh hoặc kết quả mong đợi không được tự động chuyển thành PASS.
6. **Phạm vi thời gian:** Nội dung được tổng hợp từ các phiên trao đổi có thông tin trong giai đoạn 14/12/2026–18/12/2026. Những phiên không có đủ chi tiết thao tác hoặc kết quả được ghi nhận ở mức tổng hợp, không bổ sung giả định về lệnh, ảnh minh chứng hoặc trạng thái.