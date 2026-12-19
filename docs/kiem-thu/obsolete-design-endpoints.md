# Dọn API duyệt thiết kế lỗi thời — 18/12/2026

## Phạm vi và căn cứ rà soát

- Nhánh `feature/admin-improvements`; HEAD lúc bắt đầu `fbb20c4`, working tree sạch. Một commit độc lập, người dùng tự stage/commit.
- Ba route POST bị gỡ: `/api/admin/orders/:orderId/approve`, `/api/admin/orders/:orderId/request-revision`, `/api/orders/:orderId/revisions`.
- Tìm toàn repo theo URL, tên operation `approveDesign`/`requestDesignRevision`/`submitOrderRevision`, file `design-approval.*`/`revisions.*` và các import. Trước khi sửa, chỉ còn route → controller → service khung trả 501, validator khung không được gắn vào route, facade import/export, manifest và tài liệu.
- Không có frontend hoặc test nghiệp vụ thực tế gọi ba endpoint. Module frontend khung `js/admin/approval.js` chỉ ném lỗi chưa triển khai, chỉ được re-export từ `js/admin/index.js`, không có bên gọi và không gắn vào HTML. Gỡ module khung và re-export này, không đổi giao diện đang hoạt động. Route `/cancel/approve` và `/cancel/reject` là duyệt yêu cầu hủy đơn, tiếp tục giữ nguyên.
- Quyết định bỏ duyệt đã có tại FR-ADM-05 trong REQUIREMENTS và CHANGELOG ngày 10/12. `moveOrderAfterPaymentSuccess` hiện chuyển `awaiting_payment` → `approved` trong transaction thanh toán; không thay đổi hàm này.

## Các bước thực hiện

- [x] Xác nhận không có bên gọi thực tế trước khi gỡ route; đọc hợp đồng và nghiệp vụ hiện hành.
- [x] Viết test HTTP kỳ vọng 404 và không còn export/operation; chạy trước khi sửa: hai ca đỏ đúng vì còn 501/export cũ. Test frontend và route lân cận đã xanh.
- [x] Gỡ ba route, sáu file khung backend và sáu facade import, một module khung frontend và re-export. Giữ nguyên schema, model, mã trạng thái, thanh toán, sản xuất, hủy và tải file.
- [x] Dọn module-manifest, backend-files, bản đồ module và các đường dẫn bàn giao trỏ tới file bị xóa. Cập nhật API, workflow, Change Log và khai báo AI.
- [x] Chạy hồi quy với Node.js 24.x; npm test/check/build và diff --check. Ghi kết quả bên dưới.

## Hành vi sau thay đổi

Với danh tính đúng vai trò, ba POST đi qua fallback có sẵn của ứng dụng và trả `404 API_NOT_FOUND`, không thay bằng thành công giả. Xác thực/phân quyền chung trên nhánh Admin vẫn có thể trả 401/403 cho phiên không hợp lệ. Không thêm route thay thế.

Giữ nguyên schema, dữ liệu lịch sử, các trạng thái backend, kiểm tra quyền và điều kiện tải file SP7/SP8. Không gỡ `notImplemented` dùng chung hay đổi các operation không liên quan. Các bản khai báo AI và nội dung phân công theo giai đoạn cũ mô tả duyệt/sửa ở thời điểm bàn giao được giữ như hồ sơ lịch sử, không coi là hợp đồng API hiện hành. Các đường dẫn tới file đã xóa trong danh mục bàn giao đã được gỡ; mô tả trách nhiệm tải file trong bản đồ hiện hành dùng phiên bản đã thanh toán thay cho bản duyệt.

## Kiểm chứng và giới hạn

Môi trường: Windows PowerShell, Node.js 24.24.0 có sẵn trong npm cache. Test dùng HTTP local và mock trong bộ test; không nạp `.env` production, không ghi SQL/Azure, R2 hoặc gọi VNPay thật.

Trước khi sửa backend, chạy riêng Dashboard trên Node 24 tái hiện lỗi có sẵn tại `backend/tests/admin-dashboard-frontend.test.js:160`: `.admin-dashboard-line` không tồn tại (14/15 đạt). Không sửa Dashboard.

| Kiểm tra | Kết quả |
| --- | --- |
| Test mới `node --test backend/tests/obsolete-design-endpoints.test.js` | 4/4 đạt: HTTP 404 qua app thật với danh tính thử, không còn export/manifest operation, giữ route hủy/sản xuất/tải file, quét frontend không còn bên gọi. |
| `npm test` qua npm CLI chạy bằng Node 24.24.0 | 1004 ca: 1000 đạt, 1 lỗi Dashboard có sẵn, 3 bỏ qua vì cần SQL local thật, không TODO. Không có lỗi mới. |
| Hồi quy trong toàn bộ suite | Checkout/tính tiền/phiên bản đã mua, VNPay/signature/IPN/idempotency và chuyển approved, yêu cầu hủy/duyệt/từ chối, chuyển trạng thái sản xuất và print/download SP7/SP8 đều đạt với mock/HTTP local. |
| `npm run check` | Đạt sau khi dọn tham chiếu file khung; kiểm tra cú pháp, link, manifest và bản đồ trách nhiệm. |
| `npm run build` | Đạt; sinh 403 file frontend trong `public/` được Git bỏ qua (giảm một module frontend khung). |
| `git diff --check` | Đạt. Đã rà diff/status/cached, không stage, commit, push hoặc merge. |

Lượt full cuối lưu tại `%TEMP%/memoria-obsolete-design-tests-final.log`, thời gian khoảng 156 giây. Lượt full trước không thu được kết quả hoàn tất nên không dùng làm bằng chứng; đã chạy lại bằng Node 24 gọi trực tiếp npm CLI. Một tiến trình chẩn đoán `npm exec --offline -- node --version` gặp lỗi bộ nhớ; sandbox cũng từng báo ổ C thiếu dung lượng khi mở tiến trình phụ. Đây là lỗi môi trường; các lệnh kiểm tra cuối ở bảng trên đã chạy hoàn tất. Không xóa dữ liệu người dùng để xử lý.

Chưa chạy SQL local opt-in, giao dịch VNPay Sandbox thật, tải R2 thật hoặc kiểm thử bằng phiên Admin/Customer trên môi trường triển khai. Không ghi dữ liệu thử lên production. Không sửa lỗi Dashboard ngoài phạm vi. Codex hỗ trợ rà mã, dọn route/tệp khung, bổ sung test và cập nhật hồ sơ; người dùng tự rà và commit.
