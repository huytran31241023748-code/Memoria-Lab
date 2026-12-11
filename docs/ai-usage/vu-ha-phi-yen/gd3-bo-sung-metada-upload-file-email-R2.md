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
