# AI Usage Log — GĐ3: Metadata, file/R2 và email dùng chung

## 11/12/2026: Rà soát và cập nhật metadata file, R2, file in SP7 và email outbox — Codex

- **Task:** Hỗ trợ Yến rà soát các phần backend liên quan trực tiếp đến metadata file, upload/xác minh/đọc file trên Cloudflare R2, quyền tải file theo chủ sở hữu và đơn hàng, lưu PNG thành phẩm SP7 có QR theo dòng đơn, cùng cơ chế gửi lại email outbox qua dịch vụ Brevo HTTPS API.

- **Yêu cầu được xử lý:**
  - Metadata file nguồn cần liên kết được với đúng phiên bản thiết kế và vị trí ảnh.
  - Trạng thái file cần thể hiện được lúc đang xác minh và lúc R2 tạm thời không truy cập được.
  - File thành phẩm SP7 phải chứa QR của đúng dòng đơn, lưu riêng theo dòng đơn và chỉ tải được khi thanh toán thành công, đơn chưa bị hủy, file đã sẵn sàng.
  - Quyền đọc file phải được kiểm tra phía backend theo chủ đơn hoặc vai trò Admin.
  - Email outbox cần có claim để tránh nhiều lượt gửi đồng thời, lưu kết quả lỗi và cho phép worker thử lại.

- **Phạm vi AI hỗ trợ:**
  - Đọc các model, service, controller, route và migration hiện có để xác định điểm nối với `files`, `design_versions`, `order_items`, `memories`, R2 và `email_outbox`.
  - Bổ sung migration riêng cho quan hệ file nguồn theo phiên bản, trạng thái xử lý file, file in theo dòng đơn SP7 và lease gửi email.
  - Cập nhật model lưu/liên kết file nguồn và truy vấn các liên kết đó khi đọc thiết kế.
  - Cập nhật luồng upload để chuyển trạng thái sang xác minh, xử lý lỗi R2 tạm thời và chống hai lượt xác minh cùng một file.
  - Tạo xử lý ghép QR vào PNG bằng `pngjs` cùng QR code của đúng trang kỷ niệm SP7; giữ metadata độ phân giải 300 ppi.
  - Thêm route tải file in SP7 theo đơn/dòng đơn; backend kiểm tra chủ đơn, trạng thái thanh toán và trạng thái hủy trước khi tạo hoặc trả file.
  - Cập nhật truy vấn và controller tải file in Admin để chỉ trả file sẵn sàng thuộc đơn hợp lệ.
  - Bổ sung worker xử lý lại email outbox, claim email, lưu lỗi gửi, thu hồi lượt `sending` bị kẹt và giới hạn số lần thử.
  - Loại bỏ nội dung email xác nhận đơn nhắc hạn thanh toán 24 giờ và duyệt thiết kế không còn phù hợp với scope hiện tại.
  - Cập nhật dependency `pngjs` và lockfile.

- **Các file được AI hỗ trợ thay đổi:**
  - `backend/database/migrations/011-design-version-source-files.sql`
  - `backend/database/migrations/012-file-processing-statuses.sql`
  - `backend/database/migrations/013-order-print-files.sql`
  - `backend/database/migrations/014-email-outbox-retry-lease.sql`
  - `backend/database/migrations/README.md`
  - `backend/package.json`
  - `backend/src/controllers/admin/print-access.controller.js`
  - `backend/src/controllers/orders.controller.js`
  - `backend/src/controllers/orders/print-file.controller.js`
  - `backend/src/models/designs/design.model.js`
  - `backend/src/models/designs/version.model.js`
  - `backend/src/models/orders/order.model.js`
  - `backend/src/models/uploads/file.model.js`
  - `backend/src/routes/orders.routes.js`
  - `backend/src/server.js`
  - `backend/src/services/admin/print-access.service.js`
  - `backend/src/services/designs/qr-print.service.js`
  - `backend/src/services/orders/confirmation-email.service.js`
  - `backend/src/services/orders/email-dispatch.service.js`
  - `backend/src/services/orders/print-file.service.js`
  - `backend/src/services/uploads/r2-storage.service.js`
  - `backend/src/services/uploads/receive.service.js`
  - `package-lock.json`

- **Kết quả:** Có thêm schema và mã backend cho các thay đổi nêu trên. File in SP7 được tạo riêng theo dòng đơn, lấy QR từ trang kỷ niệm gắn với dòng đó, lưu object riêng trên R2 và ghi metadata file vào SQL. Email outbox có trạng thái claim/retry và worker định kỳ. Email xác nhận đơn không còn chứa hướng dẫn nghiệp vụ đã bị bỏ.

- **Kiểm chứng đã thực hiện:** Chạy `node --check` với các file JavaScript đã sửa và `git diff --check`. Dependency `pngjs` được cài từ npm registry với xác minh TLS bằng CA hệ thống; giấy phép trong package là MIT.

- **Giới hạn/chưa kiểm chứng:** Chưa chạy bộ test, chưa chạy các migration trên SQL Server, chưa kết nối R2 hoặc Brevo để kiểm chứng thực tế. Chưa xác nhận các migration đã được áp dụng ở môi trường local/Render. Việc ghép QR và tải file cần được thành viên kiểm tra trên PNG đầu ra và dữ liệu đơn phù hợp trước khi tích hợp. Worker email và luồng tạo file cần được kiểm thử trong môi trường cấu hình thật theo quy trình của nhóm.

- **Bàn giao:** Yến rà soát mã thuộc phần mssql, upload/R2 và email; Huy rà soát thứ tự migration và chịu trách nhiệm áp dụng SQL theo quy trình chung. Khai báo này ghi nhận phần AI hỗ trợ, không thay cho việc thành viên hiểu, kiểm tra và chịu trách nhiệm với thay đổi trước khi bàn giao/tích hợp.

## Bổ sung lượt rà yêu cầu nghiệp vụ — 11/12/2026

- **Phạm vi rà tiếp:** Đối chiếu metadata chủ sở hữu/phiên bản, truy vấn đọc file nguồn, trạng thái object R2 khi mất truy cập, file in SP7 sau khi thanh toán, quyền tải của Admin theo từng file trong đơn và chống gửi email lặp qua Brevo.
- **Thay đổi bổ sung:**
  - Thêm `design_versions.user_id` và khóa ngoại ghép để SQL ràng buộc phiên bản, thiết kế và chủ file preview/print cùng chủ sở hữu; bảng `design_version_files` là nguồn đọc liên kết ảnh nguồn theo `design_id`, `version_id`, `user_id`, `slot_index`.
  - Xuất bản thiết kế lấy file nguồn theo bảng liên kết SQL, không dùng `file_id` cũ trong JSON làm nguồn quyền; khi object R2 không truy cập được, cập nhật metadata sang `unavailable` và không phát link tải.
  - Ghi trạng thái `pending` cho file in SP7 theo dòng đơn; worker chỉ chuẩn bị PNG sau `payment_status='paid'`, lưu output riêng theo dòng và ghép QR từ `memory_id` của đúng dòng. Order detail trả trạng thái xử lý; route khách và Admin chỉ đọc file đã sẵn sàng, thuộc đúng đơn/chủ file.
  - Admin có manifest file in theo dòng/thành phần đơn cùng route tải file theo `orderId` và `fileId`, có kiểm tra đơn đã thanh toán, chưa hủy, owner và quan hệ file với đơn.
  - Email tài khoản và email đơn truyền `eventKey` ổn định thành `IdempotencyKey` của Brevo; outbox claim một lượt, ghi attempt và dừng retry trước khi hết cửa sổ idempotency 15 phút của Brevo. Thiếu cấu hình Brevo thì giữ email đơn trong outbox mà không chiếm lượt retry.
- **File bổ sung:** `backend/database/migrations/015-design-version-file-ownership.sql`, `backend/database/migrations/016-email-idempotency-window.sql`, `backend/tests/email-service.test.js`, `backend/tests/orders-email.test.js`, `backend/tests/orders-print-file.test.js`; các file service/model/controller/route/test liên quan đã liệt kê ở trên cũng có phần cập nhật trong lượt này.
- **Kiểm chứng:** Backend `npm test`: 382 test, 376 pass, 0 fail, 4 skipped, 2 todo; hai todo là kiểm thử Cart đang bị chặn tại `items.service` và được giữ nguyên ngoài phạm vi. `npm run build` pass. `npm run check` không pass do verifier bộ AI skills báo thiếu nhiều upstream files/metadata trong `ai-development-skills/superpowers`, không thuộc thay đổi backend. Chưa chạy migration, chưa kết nối SQL Server/R2/Brevo thật.
- **Giới hạn:** Các ràng buộc SQL chỉ có hiệu lực sau khi Huy rà soát và áp dụng migration theo thứ tự trên DB được phép. Không triển khai email xác nhận thanh toán; phần đó đã được Yến loại khỏi phạm vi được giao. Quy trình Admin duyệt/yêu cầu sửa thiết kế không thuộc phần file/R2/email này.


## 12/12/2026: Rà soát và cập nhật metadata file, R2, file in SP7 và email outbox — Claude

- **Task:** Sửa PR #49 (nhánh `feature/bo-sung-quyen-upload-file-va-medata-gd3`) theo feedback của leader: sửa 3 migration SQL lỗi "Invalid column name", đổi số thứ tự migration trùng với `main`, và sửa cơ chế xử lý file in SP7 (lease/retry/phân loại lỗi).

- **Yêu cầu được xử lý:**
  - Đọc repo GitHub công khai, lấy nhánh PR #49, đối chiếu feedback với code thật.
  - Viết hướng dẫn sửa migration 013/015/016, file `print-file.service.js`, và migration mới để thêm cột lease.
  - Trả lời các câu hỏi làm rõ: file nào cần sửa, "worker" là gì, và lỗi đỏ trong VSCode.
  - Viết lại nội dung đầy đủ của file `print-file.service.js` ngay trong chat.

- **Phạm vi AI hỗ trợ:**
  - Phân tích code, đề xuất thiết kế sửa, viết SQL và JavaScript mẫu.
  - Kiểm tra cú pháp JavaScript của bản viết lại bằng `node --check` trong môi trường thử (không chạy SQL thật, không chạy test của repo).
  - Không tự commit, không tự push, không sửa trực tiếp repo của bạn.

- **Các file được AI hỗ trợ thay đổi:**
  - Không có file nào trong repo bị AI sửa trực tiếp. Các file dưới đây chỉ là nội dung đề xuất để bạn copy vào:
    - `backend/database/migrations/012-file-processing-statuses.sql` → đổi tên thành `014-file-processing-statuses.sql` (đề xuất).
    - `backend/database/migrations/013-order-print-files.sql` → đổi tên và sửa thành `015-order-print-files.sql` (đề xuất).
    - `backend/database/migrations/014-email-outbox-retry-lease.sql` → đổi tên thành `016-email-outbox-retry-lease.sql` (đề xuất).
    - `backend/database/migrations/015-design-version-file-ownership.sql` → đổi tên và sửa thành `017-design-version-file-ownership.sql` (đề xuất).
    - `backend/database/migrations/016-email-idempotency-window.sql` → đổi tên và sửa thành `018-email-idempotency-window.sql` (đề xuất).
    - `backend/database/migrations/019-order-print-file-lease.sql` → file mới (đề xuất).
    - `backend/src/services/orders/print-file.service.js` → nội dung thay thế đầy đủ (đề xuất).

- **Kết quả:**
  - Xác định nguyên nhân lỗi "Invalid column name": ADD COLUMN và DML dùng cột mới nằm cùng batch.
  - Xác định xung đột số thứ tự migration: nhánh PR dùng trùng số 012/013 với `main`.
  - Xác định lỗi logic trong `print-file.service.js`: trạng thái `processing` kẹt khi server dừng, catch đánh `unavailable` sai cho file gốc, chuỗi tiếng Việt bị lỗi mã.
  - Đã đưa bản viết lại đầy đủ của `print-file.service.js` và migration 019 vào chat.

- **Kiểm chứng đã thực hiện:**
  - Clone repo và checkout nhánh PR #49 (`refs/pull/49/head`), đọc trực tiếp các file migration và service.
  - `node --check` trên bản `print-file.service.js` đề xuất: cú pháp hợp lệ.
  - Chưa chạy SQL trên SQL Server nào.

- **Giới hạn/chưa kiểm chứng:**
  - Chưa chạy migration thật trên SQL Server local hoặc Azure; kết quả "đã sửa lỗi Invalid column name" là suy luận từ cơ chế bind batch của SQL Server, chưa được chạy xác nhận.
  - Chưa chạy `npm run check`, `npm run build`, `npm test`.
  - Chưa test worker (server dừng giữa chừng, hai worker tranh job, vượt giới hạn retry).
  - Chưa xác định được lỗi đỏ trong VSCode của người dùng (chưa có thông báo lỗi cụ thể).
  - Chưa kiểm tra ảnh hưởng của đổi tên migration tới các tài liệu/README đang tham chiếu số cũ.

- **Bàn giao:**
  - Yến tự áp dụng các thay đổi vào nhánh của mình, chạy SQL local theo thứ tự 014 → 019 (chạy 2 lần để kiểm tra idempotent), chạy test và ghi kết quả thật vào mô tả PR.
  - Gửi Huy xác nhận dãy số 014–019 trước khi merge, không đổi tên hoặc sửa `012-product-photo-scope.sql` và `013-contact-messages.sql` đã áp dụng.
  - Trả lời leader về các mục còn mở: kết quả test thật, phần chưa chạy trên Azure.

## 13/12/2026: Bổ sung tài liệu bàn giao API file thành phẩm và QR SP7 cho các module liên quan — Claude

- **Task:** Đối chiếu việc "nối luồng QR SP7 → File thành phẩm" (bàn giao API xử lý và truy xuất thành phẩm có QR cho các module liên quan) với mã nguồn hiện tại trên `main`, xác định phần còn thiếu và bổ sung.

- **Yêu cầu được xử lý:**
  - Đọc toàn bộ mã backend liên quan (`print-file.service.js`, `qr-print.service.js`, `print-access.service/controller.js`, route khách và Admin, migration `015`–`022`) và đối chiếu với quy tắc thiết kế (mục 1, 13.1, 13.2, 15.1, 17).
  - Chạy `npm test` toàn backend và riêng các file test liên quan (`orders-print-file.test.js`, `email-service.test.js`, `orders-email.test.js`) để xác nhận trạng thái thật của code, không suy đoán từ log cũ.
  - Kết luận: mã nguồn PR #49 đã merge, migration đã xác nhận trên Azure, 4 endpoint file-in/QR (`GET /api/orders/:orderId/items/:orderItemId/print`, `GET /api/admin/orders/:orderId/print`, `/print-files`, `/print-files/:fileId`) đã chạy và đã được frontend (`js/payment-result/result.js`, `js/order-history/actions.js`) gọi đúng. Phần còn thiếu duy nhất: `docs/api/README.md` chưa có dòng nào cho 3/4 endpoint này trong bảng tổng, và dòng còn lại vẫn ghi sai trạng thái "Chưa triển khai"; không có mục mô tả hợp đồng API (quyền, request/response, lỗi, ví dụ) theo đúng quy định "trước khi bật một endpoint, chủ phần việc bổ sung bảng" của tài liệu này — đây là lý do Cường (Admin quản lý file thành phẩm) ghi nhận đang "phụ thuộc API từ PR #49" dù API đã sẵn sàng.

- **Phạm vi AI hỗ trợ:**
  - Chỉ sửa tài liệu (`docs/api/README.md`, log này), không sửa bất kỳ file mã nguồn/migration nào, không đổi hành vi API.
  - Cập nhật 1 dòng và thêm 4 dòng trong bảng route tổng của `docs/api/README.md` cho đúng trạng thái thực tế của 4 endpoint file-in/QR, đồng thời ghi chú 2 route `approve`/`request-revision` của Admin vẫn còn trong code nhưng thuộc luồng duyệt thiết kế đã bị bỏ theo scope (QUY TẮC 14.3), để tránh ai đó vô tình gắn lại vào giao diện mới.
  - Thêm mục "File thành phẩm và QR SP7 (Yến)" mô tả đầy đủ 4 endpoint theo đúng khuôn đã dùng cho mục "Upload file (Yến)": quyền, điều kiện trạng thái đơn, hành vi tạo/đọc file, response, mã lỗi, ví dụ frontend đang dùng đúng, và 5 trạng thái file chung (`pending/processing/ready/failed/unavailable`) để Quyên và Cường dùng thống nhất, không tự đặt nhãn khác.

- **Các file được AI hỗ trợ thay đổi:**
  - `docs/api/README.md`
  - `docs/ai-usage/vu-ha-phi-yen/gd3-bo-sung-metada-upload-file-email-R2.md` (log này)

- **Kết quả:** `docs/api/README.md` có đủ 4 endpoint file-in/QR SP7 trong bảng tổng và một mục mô tả hợp đồng API riêng, đủ để Cường, Quyên, Quang tích hợp đúng field/mã lỗi mà không phải đọc code backend hoặc tự đoán.

- **Kiểm chứng đã thực hiện:** Chạy `node --test --test-concurrency=1 tests/*.test.js` toàn backend: 666 test, 661 pass, 0 fail, 3 skipped, 2 todo (hai todo thuộc Cart, ngoài phạm vi task này, không liên quan file/QR). Chạy riêng `orders-print-file.test.js`, `email-service.test.js`, `orders-email.test.js`: 100% pass. Đối chiếu thủ công từng route trong `backend/src/routes/orders.routes.js` và `backend/src/routes/admin.routes.js` với nội dung vừa viết trong tài liệu. Không chạy migration thật, không kết nối Azure/R2/Brevo trong lượt này (chỉ đọc bằng chứng đã có trong `migrations/README.md`).

- **Giới hạn/chưa kiểm chứng:** Chưa xác nhận Cường đã đọc và dùng đúng tài liệu mới khi làm giao diện Admin quản lý file thành phẩm. Chưa kiểm chứng việc hiển thị trạng thái `unavailable`/`failed` trên giao diện khách (order-history) có đúng 5 trạng thái mô tả hay chưa — đó thuộc phần giao diện của Quyên. Không đánh giá các route `approve`/`request-revision` của Cường ngoài việc ghi chú trạng thái; việc gỡ hẳn khỏi code (nếu nhóm quyết định) không thuộc phạm vi AI hỗ trợ lượt này.

- **Bàn giao:** Yến đọc lại mục mới trong `docs/api/README.md`, xác nhận đúng với hiểu biết thực tế về API trước khi báo Cường/Quyên/Quang dùng tài liệu này để tích hợp. Không coi log này là xác nhận giao diện Admin đã xong; đó vẫn là việc của Cường.
