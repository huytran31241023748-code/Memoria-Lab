# Bàn giao sửa gate SP7 trên màn #print

**Cập nhật cuối 13/12/2026:** UI nghiệm thu ở http://127.0.0.1:3119/admin.html#dashboard. Đọc [bàn giao bản sạch](gd3-admin-integration-ready.md) để phân biệt source chuẩn bị commit và các PR còn chờ. Các lần thử/URL phía dưới là lịch sử.

Ngày 13/12/2026. Nhánh feature/admin-assets-gd3 giữ HEAD a42e977e8b8f2a80a8564bfa68f6aaed24dd18bd. Thử trên worktree D:\Temp\Memoria-Lab-pr49-print-test, tích hợp tạm PR49 07879035cc6b1e924d56c09e85bd1e2b7f185eaa. Chỉ bản sửa workspace, test và bằng chứng được đưa về nhánh chính; không chuyển code PR49/migration/cấu hình/fixture. Chưa stage/commit/push/PR.

## Bản sửa

- production-workspace.model.js: SP7 đọc print_file_id/print_file_status từ chính order_items; metadata từ file đã ghép QR, preview vẫn từ phiên bản đã mua. Kiểm tra snapshot, chủ sở hữu thiết kế, memory đúng thiết kế/chủ đơn và không dùng chung dòng đơn khác. SP8 giữ snapshot từng component. Kiểm tra tồn tại hai cột PR49 trước khi bind SQL: DB chưa migration vẫn đọc được workspace, SP7 giữ khóa.
- production-workspace.service.js: bỏ khóa cứng product_id=7; chỉ đủ điều kiện khi liên kết QR hợp lệ, order print ready, file khác PNG thiết kế trước ghép QR và metadata PNG hợp lệ. Giữ quyền Admin, paid, đơn hủy, snapshot và giới hạn file. Chưa bật Bắt đầu sản xuất/retry.
- resolvePrintFile không đổi: đã đối chiếu order_item_id + component_no, file_id và dung lượng với workspace, chỉ chấp nhận PNG ready. Vẫn dùng GET /api/admin/orders/:orderId/print-files với raw {files:[...]} và GET /api/admin/orders/:orderId/print-files/:fileId để tải trực tiếp; không fallback endpoint cũ.

## Kiểm chứng

Môi trường: Node26.13.1 (chưa chạy Node24 theo engines), SQL Server2022 Express local PhuCuong\SQLEXPRESS02, DB riêng MemoriaLab_CuongGD3_PR49Print_3c834d40, phiên Admin/Customer đăng nhập thật và R2 thử đã được cho phép. Paid là fixture SQL, không thu tiền thật. Không dùng DB/R2 production. Đợt này chỉ đọc object R2, không tạo/sửa/xóa object.

20/20 nhóm local đạt tại [bằng chứng JSON](../kiem-thu/bang-chung/admin-print/sp7-ui-2026-12-13.json):

- SP7 order5/item5/file11: nút UI mở; tải9561byte,591×1772; SHA256 5f41dfb33a5a2ec844db045e44bf95baedf3871b427b4c2d1e82fb098a77fe9d khớp lần tải API trước. jsQR giải mã chính PNG tải từ UI, URL khớp memory.public_code của dòng đơn.
- Ca âm DB: unpaid, cancelled, liên kết QR sai chủ, pending/processing/failed, chỉ còn PNG trước ghép QR, sai chủ snapshot, sai chủ file: nút khóa và có lý do.
- Ca lỗi mô phỏng tại adapter UI: print-files503, sai file_id/item/component: nút khóa, không gọi tải binary. Các request còn lại vẫn HTTP thật; đây không phải lỗi dịch vụ thực tế.
- Ca lỗi R2/metadata thật: tăng metadata dung lượng riêng fixture, tải object thật; API422, UI khóa lại với lý do. Khôi phục metadata/status sau thử, không sửa object.
- READY9813byte; SP8 component1 9813byte/component2 13887byte: UI tải đúng hash, đúng file/thành phần/tên tải.
- Guest401/Customer403 trên cả hai endpoint. Sau ca âm, SP7 tải và giải mã QR lại đạt.0FK/CHECK disabled/untrusted. Fixture khôi phục, phiên tự động logout và tài khoản QA khóa sau chạy.

Lần chạy đầu có1ca âm memory_id=NULL bị CHECK CK_order_items_7 chặn; không bỏ CHECK. Đã đổi ca âm sang memory sai chủ và chạy lại đủ20/20. Giữ report đầu trong .qa/sp7-gate-results-initial-check-rejection.json, không tính là đạt.

UI được điều khiển qua jsdom với HTTP/auth/SQL/R2 thật, chưa thao tác browser/thiết bị thật trong lượt này.67/67 test Node tập trung đạt trong worktree thử trước khi chuyển. Kết quả kiểm tra sau chuyển được ghi tiếp tại nhật ký kiểm thử.

## Chạy lại và tự xác nhận

Server thử: http://127.0.0.1:3116/admin.html#print. Tìm QA-PRINT-e11504e9-SP7. PNG UI đã tải lưu tại .qa/downloads/SP7-UI-QR.png trong worktree thử. Tài khoản QA Admin được mở lại riêng để người dùng tự xác nhận; tài khoản Customer vẫn khóa, phiên tự động đã logout. Thông tin đăng nhập nằm ngoài Git tại D:\Temp\memoria-pr49-admin-review.txt; không đưa vào báo cáo/commit.

Runner opt-in backend/tests/admin-print-sp7-local.integration.js yêu cầu SQL_SERVER=127.0.0.1, SQL_DATABASE khớp DB thử PR49, APP_BASE_URL loopback, ADMIN_PRINT_TEST_BUCKET_CONFIRMED=true, ADMIN_PRINT_QA_MANIFEST trỏ manifest riêng, ADMIN_PRINT_QR_DECODER/ADMIN_PRINT_PNG_DECODER trỏ module decoder riêng và ADMIN_PRINT_SP7_REPORT trỏ report. Không tự đọc .env hoặc mở khóa account. Trong worktree thử, .qa/config.cjs/.qa/run-sp7-gate.cjs cung cấp các biến này; chạy node .qa/unlock-fixture.cjs rồi node .qa/run-sp7-gate.cjs. Decoder jsQR1.4.0 ở TEMP (Apache-2.0), pngjs từ dependencies PR49; không thêm dependency vào nhánh chính.

PR49 vẫn là phụ thuộc để có API/migration/PNG đã ghép QR. Bản sửa trên nhánh chính không tự nhập PR49 hoặc chạy migration. Không dùng URL3114 để kết luận tích hợp PR49 đã sẵn sàng.

## Kiểm tra sau chuyển và danh sách file

Trên feature/admin-assets-gd3:67/67test tập trung đạt; npm run check đạt570JS/1049liên kết; npm run build đạt367file; node --check runner local và git diff --check đạt. Kiểm tra whitespace cả4file mới, không stage.14file local/cấu hình giữ SHA256. Index rỗng, HEAD vẫn a42e977. Chưa chạy toàn suite hoặc Node24.

9file thuộc bản sửa/bằng chứng:

- backend/src/models/admin/production-workspace.model.js
- backend/src/services/admin/production-workspace.service.js
- backend/tests/admin-print-sp7.test.js
- backend/tests/admin-print-sp7-local.integration.js
- docs/ban-giao/gd3-admin-print-sp7.md
- docs/kiem-thu/bang-chung/admin-print/sp7-ui-2026-12-13.json
- docs/kiem-thu/ket-qua.csv
- docs/kiem-thu/loi-va-kiem-tra-lai.csv
- docs/ai-usage/lam-phu-cuong/gd3-admin-print.md


## Bản UI cuối và chuẩn bị commit — 13/12/2026

URL nghiệm thu hiện tại: http://127.0.0.1:3119/admin.html#dashboard (chọn màn tương ứng từ sidebar). Các URL 3116/3117 và Node26 phía trên là bằng chứng lịch sử của lần thử trước. Bản sạch, Node24, phần chờ PR, các patch điều kiện và bằng chứng UI cuối được mô tả tại [bàn giao tích hợp](gd3-admin-integration-ready.md). Không tự lấy backend thử vào commit UI.
