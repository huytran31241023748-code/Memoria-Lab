# Bàn giao rà trước commit — Thiết kế và file sản xuất

## Điều chỉnh UI tiếp nối 13/12/2026

Người dùng xác nhận bản bàn giao trước đã đạt UI trên desktop, iPad và điện thoại. Lượt tiếp nối chỉ sửa `js/admin/print.js` và `css/admin-print.css` cho #print: nhãn Thanh toán/File in/Sản xuất trong xem nhanh và chi tiết; loại file in và kích thước file (dung lượng từ print_size_bytes) trong chi tiết. Thiếu dung lượng hiện “Chưa có thông tin”; trạng thái chưa ready không tự xác nhận loại file. Giữ nguyên API, hành vi tải phụ thuộc PR49 và phần sản xuất đang chờ API. Chờ người dùng tự test lại phần UI mới tại http://127.0.0.1:3114/admin.html#print; không stage/commit/push hoặc xử lý xung đột main.

Kiểm tra lượt tiếp nối: 58/58 ca Node/jsdom/HTTP mock (#print, header, Orders, Assets UI) đạt; kiểm tra jsdom tạm thêm ba tình huống dung lượng hợp lệ/thiếu/âm, nhãn ở hai giao diện và nút tải khóa đạt. Lần chạy kiểm tra tạm đầu lỗi do PowerShell truyền tiếng Việt qua stdin sai encoding; chạy lại bằng Unicode escape đạt. `npm run check` đạt 563 JS/1048 liên kết; `npm run build` tạo 356 file. Local `/api/ready` trả 200, JS/CSS đang phục vụ có thay đổi mới. Chưa kiểm tra UI mới bằng trình duyệt/thiết bị thật.

Ngày 13/12/2026. Worktree D:\Memoria-Lab-admin-assets; nhánh feature/admin-assets-gd3. HEAD/commit Tài nguyên giữ nguyên 4c3f9c938b9d2e20feec5b6d96267abfb0a49ba0. Không stage, commit, push, merge, rebase, stash hoặc mở PR. FR-ADM-09; NFR-SEC-01.

Server local: http://127.0.0.1:3114/admin.html#print. Người dùng tự đăng nhập Admin hiện có và nghiệm thu giao diện. Tài khoản QA dùng thử API đã logout/khóa.

## Phạm vi và nguồn thay đổi

Đầu lượt đã có #print UI/CSS/backend/test/tài liệu từ lượt trước và ba dòng PRINT trong ket-qua.csv. Chưa có commit #print. Các script/migration/ảnh Assets local cũ dưới đây cũng có sẵn và được giữ nguyên.

Lượt rà tách production-workspace.model/service/controller khỏi print-access/print-file.model để không ghi đè chủ PR49; ba file cũ trở về đúng HEAD. Frontend dùng raw print-files; thiếu phụ thuộc khóa nút với lý do, không gọi /print tải dự phòng. Giữ màu/giãn chữ đã chỉnh. admin.html chỉ panel print và hai điểm nạp; admin.routes.js chỉ require và ba route workspace. Không đổi header, Orders, Assets hay Studio.

## Kiểm chứng và giới hạn

- 67/67 ca tập trung Node/jsdom/HTTP mock đạt: #print, hợp đồng, snapshot/component, metadata/quyền/race và hồi quy header/Orders/Assets. Chưa browser/thiết bị thật hoặc toàn suite.
- 1/1 SQL thật trên DB riêng đạt bằng transaction rollback: v1 đã mua khác v2 mới nhất, SP8 thiếu component và từ chối chọn chéo dòng đơn. Không ghi R2 trong ca SQL đó.
- 14 mục kiểm tra local thật: quyền Guest401/Customer403; list/detail/preview; ba object print R2 đọc trực tiếp khớp hash/byte/kích thước; các lý do khóa. Có một mục BLOCKED do print-files404. Không phải14 ca download đạt. [JSON hiện tại](../kiem-thu/bang-chung/admin-print/review-2026-12-13.json).
- npm run check đạt 563 JS/1048 liên kết; npm run build tạo356 file. git diff --check và git diff --cached --check đạt; index rỗng.
- Runtime đã thử: Node v26.13.1 trên máy local, khác engines 24.x của repository; chưa kiểm tra bằng Node 24. Server bản cuối cổng3114 trả200 ở /api/ready, admin.html và module/CSS mới.
- Các dòng PRINT cũ và local-api-results.json ghi57ca/10nhóm trước rà hợp đồng; không dùng chứng minh bản mới. JSON cũ giữ ngoài commit đề xuất.
- SP7 mới có liên kết QR, PNG fixture chưa có QR. Chưa đạt tiêu chí QR đúng trên PNG tải về. Chưa API chuyển trạng thái/retry thật nên không bật Bắt đầu sản xuất. SP8 chưa có tiến độ riêng cấp component.
- Đọc R2 trực tiếp lần đầu trong sandbox gặp EACCES; chạy lại cùng phép thử chỉ đọc với quyền mạng được cấp đạt. Không sửa key hoặc bỏ auth. QA logout/khóa sau mỗi lần; giữ10 object cho người dùng thử.

## Tích hợp

Đã fetch origin/main ccaac2cf1e16a166409047e5d310d88aa3dc7ff9 (sau PR53 Studio). [PR49](https://github.com/huytran31241023748-code/Memoria-Lab/pull/49) còn open, head07879035cc6b1e924d56c09e85bd1e2b7f185eaa. main/local chưa có hai route print-files; không đưa cả PR vào nhánh này.

Mô phỏng git merge-file -p bằng bản sao TEMP, không sửa worktree/index: hai file giao main đều conflict, thuộc Assets commit đã có:

| File | Phần cần giữ sau khi người dùng duyệt |
| --- | --- |
| backend/src/models/designs/design.model.js | Truy vấn/template/asset Assets và combo_group_id tại SELECT listOwnedDesigns trên main |
| js/studio/page.js | Nạp asset/template Assets và Studio/Photobooth/combo/preview mới trên main |

Lượt này không sửa hai file đó. Diff #print không giao file đang thay đổi trên main. Với PR49, #print giao admin.routes.js: sau tích hợp giữ cả route workspace và print-files. Xét cả Assets commit còn giao design.model.js và version.model.js, cần đối chiếu nhưng không nhập nguyên PR thành viên vào PR mình. [JSON mô phỏng](../kiem-thu/bang-chung/admin-print/integration-review-2026-12-13.json).

Migration phụ thuộc: 014-file-processing-statuses.sql; 015-order-print-files.sql; 019-order-print-file-lease.sql sau015. Pipeline còn có 011-design-version-source-files.sql, 017-design-version-file-ownership.sql và dependency pngjs của chủ module. Tiền tố011/014 trùng migration khác trên main; Huy/chủ module cần chốt manifest/thứ tự. Lượt này không chạy migration/ghi Azure hoặc production. Cần thử backend PR49 từ chối MIME khác PNG tại chính API tải, không lấy client check thay kiểm tra server. [Hợp đồng chi tiết](../api/admin-print-handoff.md).

## Dữ liệu và checklist tự thử

Fixture được người dùng cho phép trên MemoriaLab_CuongGD3_AdminAssets / SQLEXPRESS02 local và bucket R2 test. Paid là SQL thử, không thu VNPay thật. 7 đơn/8 công việc/10 PNG tổng hợp, không ảnh khách. Tìm QA-PRINT-a6165801.

| Hậu tố mã đơn | order_id | Dòng đơn | Kiểm tra |
| --- | --- | --- | --- |
| READY | 2 | 3 | Version1/vạch hồng; không lấy v2/vạch xanh mới hơn |
| SP8 | 3 | 4 | Component1 Photostrip591×1772; component2 Khung1181×1772 |
| UNPAID | 4 | 5 | Lý do chưa thanh toán |
| CANCELLED | 5 | 6 | Lý do đơn đã hủy |
| SP7 | 6 | 7 | Đã liên kết QR vẫn khóa chờ PNG có QR |
| NOFILE | 7 | 8 | Lý do file chưa sẵn sàng |
| COMPLETED | 8 | 9 | Trạng thái hoàn tất từ đơn fixture |

Thử trên desktop1366, iPad768, điện thoại390:

1. Mở #print: màu tiêu đề/tab/nút tìm kiếm; bảng/card; giãn chữ xem nhanh/chi tiết; Escape và quay lại danh sách. Chuyển Assets/Orders/print kiểm tra header/menu giữ nguyên.
2. READY mở xem nhanh rồi chi tiết: đúng dòng#3/version1, preview thiết kế. Nút tải hiện phải khóa vì print-files thiếu, không báo thành công. Sau khi tích hợp API mới thử tải PNG thật so với v1.
3. SP8 mở riêng hai công việc dòng#4: component1/2 và preview/quy cách đúng. Hai tải PNG thật đang chờ PR49, chưa đánh dấu đạt.
4. SP7/UNPAID/CANCELLED/NOFILE: ba trạng thái độc lập và lý do cạnh nút khóa. SP7 chưa đủ nghiệm thu QR trên PNG. Không có Bắt đầu sản xuất giả.
5. Tìm không có kết quả; xóa lọc; tabs/bộ lọc; lỗi mạng/Thử lại. iPad chỉ cuộn ngang vùng bảng, điện thoại dùng card.

## Danh sách đề xuất commit — chưa stage

Tên: feat(admin): add production design and print files workspace

Đúng24 đường dẫn, chỉ stage riêng sau người dùng duyệt:

- admin.html
- js/admin/print.js
- js/admin/print-files.js
- css/admin-print.css
- backend/src/routes/admin.routes.js
- backend/src/controllers/admin/production-workspace.controller.js
- backend/src/models/admin/production-workspace.model.js
- backend/src/services/admin/production-workspace.service.js
- backend/src/validators/admin/print.validator.js
- backend/scripts/check-admin-print-local.js
- backend/scripts/seed-admin-print-local.js
- backend/tests/admin-print.test.js
- backend/tests/admin-print-contract.test.js
- backend/tests/admin-print-routes.test.js
- backend/tests/admin-print-sql.integration.js
- backend/tests/admin-print-ui.test.js
- docs/api/admin-print-handoff.md
- docs/ban-giao/gd3-admin-print.md
- docs/ai-usage/lam-phu-cuong/gd3-admin-print.md
- docs/superpowers/plans/2026-12-12-admin-print.md
- docs/kiem-thu/ket-qua.csv
- docs/kiem-thu/loi-va-kiem-tra-lai.csv
- docs/kiem-thu/bang-chung/admin-print/review-2026-12-13.json
- docs/kiem-thu/bang-chung/admin-print/integration-review-2026-12-13.json

Giữ ngoài commit, không xóa:

- backend/.env.auth-local; key R2/SQL/session và manifest/mật khẩu QA trong TEMP: cấu hình/secret local.
- PNG upload thử, object qa/admin-print, log/TEMP/public/: dữ liệu hoặc đầu ra chạy thử/build. Script seed/check trong danh sách không chứa credentials/manifest thật.
- backend/database/migrations/admin-assets-local-login.sql: script quyền tài khoản local cũ, không migration dùng chung.
- backend/scripts/capture-admin-assets-coccoc.js; backend/scripts/inspect-admin-assets-local.js; backend/scripts/probe-admin-assets-local.js: công cụ Assets local có sẵn.
- docs/kiem-thu/bang-chung/admin-assets/admin-assets-1366.png; admin-assets-390.png; admin-assets-768.png; admin-assets-drawer-1366.png; admin-assets-drawer-390.png; admin-assets-form-1366.png; admin-assets-form-390.png: bảy ảnh trung gian Assets cũ.
- docs/superpowers/plans/2026-12-12-admin-assets.md: kế hoạch Assets local trước đó.
- docs/kiem-thu/bang-chung/admin-print/local-api-results.json: lịch sử backend tải cũ, không chứng minh hợp đồng mới.

Sau người dùng duyệt mới commit #print; đồng bộ main trên nhánh tích hợp, xử lý hai xung đột và chạy kiểm thử chung. Chờ chủ module đưa PR49/migration/QR vào main đúng luồng, thử tải thật SP8/SP7 và điều kiện khóa; mở một PR cuối cho phần việc của mình. Không kéo cả PR49 vào PR này. Hiện dừng chờ phản hồi UI.
