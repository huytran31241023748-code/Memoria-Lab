# Xử lý review PR #69 — 13/12/2026

## Cập nhật tiếp sau a23c36d — 13/12/2026

Đầu lượt: đúng feature/admin-commit-ready, HEAD/local/origin a23c36d, worktree sạch. Fetch thấy main 394a658 (#73 Studio); đã merge tại **ea7f1a7**, không conflict. File giao nhau js/studio/page.js giữ loadStudioCatalog/registerHistoricalStickers của #69 và luồng Studio mới. version.model.js không đổi, tiếp tục giữ ownership/ảnh nguồn/sticker cùng transaction.

CI GitHub của commit đã push a23c36d: check và Vercel/Vercel Preview Comments đều success. Kết quả này không phải CI của commit local mới chưa push. #65 ban đầu OPEN, sau đó được merge vào main 297eeba ngay trong lượt rà; đã đồng bộ lần hai tại 9d02b95. #67 vẫn OPEN tại 5a061bb6, chưa vào main. Patch Users giữ riêng; các worktree QA cũ giữ nguyên.

### Đã làm ngay

- Users: tái hiện API cũ chỉ total (mock contract); danh sách, phân trang và tổng vẫn hoạt động, không gửi q. Sửa ô tìm kiếm bị bật trước khi biết khả năng backend; giờ khóa ngay khi mount, chỉ bật sau total_all hợp lệ. API Users chưa có trên main vẫn chờ #67, không báo đã có tìm kiếm toàn hệ thống.
- Reviews: API hiện tại không trả admin_reply; trước sửa form vẫn bật. Giờ khóa phản hồi và nêu rõ chưa khả dụng, giữ danh sách/Ẩn/Hiện. Nếu endpoint phản hồi trả 404/405/501, giữ bản nháp, khóa phản hồi và tiếp tục các thao tác khác. Ảnh lỗi có thông báo riêng, không làm hỏng trang. Test cả contract có/không API mở rộng.
- UI/API/SQL thật trên server 3140, DB PR69Integration: danh sách Reviews, ảnh endpoint 404 và Ẩn/Hiện đều kiểm chứng; trạng thái review khôi phục. Tải PNG bằng handler nút UI cho SP7 và hai thành phần SP8; Blob tải xuống khớp byte/hash HTTP/R2 và PNG signature. UI dùng jsdom, không phải nghiệm thu trực quan trên browser thật.
- Studio: template QA tự tạo có nguồn rõ chỉ map SP1 xuất hiện ở đúng SP, Customer lưu/mở lại đúng canvas/template/version. Template QA pending bị chặn; không chuyển license TPL-* có sẵn. Fixture đã dọn. Nguồn hiện có và thiếu gì/ai cần xác nhận được bổ sung vào [hướng dẫn migration](../../backend/database/migrations/admin-studio-assets-deployment.md).
- 023 → 024 cùng rollback nguồn/sticker được chạy hồi quy SQL thật: 4/4. Không thay code file thành phẩm vì chưa tìm thấy lỗi hồi quy; không chạy Azure.

### Phân biệt bằng chứng

38/38 test UI dùng mock API + jsdom. Test admin-pr69-compat-local.integration.js dùng session HTTP thật, SQL local thật, đọc PNG R2 thật, renderer jsdom; năm nhóm ca đạt. Mẫu Studio positive là dữ liệu QA tự tạo, không phải xác nhận license mẫu production. Sau nhận #65 và áp patch: Node 24.24.0 chạy 801 ca, 795 pass, 0 fail, 4 skip, 2 TODO có sẵn. Dashboard/API/shell và nhãn Chờ sản xuất đều được kiểm tra lại. Check/build/diff ghi kết quả cuối ở evidence. [Evidence của lượt tiếp theo](../kiem-thu/bang-chung/admin-pr69-followup-2026-12-13.json).

### Còn chờ

#65 đã xử lý: ghép patch Dashboard cuối sau main 297eeba; giữ CSS/shell #69, nhãn approved Chờ sản xuất và đánh dấu trạng thái cũ. Hòa giải admin.html/CSS/hai CSV không làm mất bàn giao. Patch test cũ cần điều chỉnh vì #65 thêm ca nhãn; giữ cả ca đó và tooltip donut. Cốc Cốc headless đo 1366/1180/1024/768/390 px: tỷ lệ 2:1 và 1:1 đúng ở desktop, cùng chiều cao từng cặp, màn nhỏ một cột, không tràn. 8 KPI hoạt động; SQL → API → KPI khớp gross 804000 VND, 6 đơn tạo và 6 đơn thanh toán trên fixture. Phần còn chờ #67: backend Users/search patch, API ảnh/phản hồi Reviews và migration tương ứng. Không nhận code phụ thuộc vào nhánh PR69 khi PR còn mở. License: cả bảy mẫu ở ma trận còn pending; chủ mẫu/Vanh cung cấp bằng chứng, nhóm chỉ định người duyệt quyền, Cường ghi nhận quyết định, Huy triển khai SQL. Danh mục, Sản phẩm khuyến mãi, Bắt đầu sản xuất và retry vẫn chưa hoàn thành.

URL local lượt rà: http://127.0.0.1:3140/admin.html#reviews và #print. Không sửa server nghiệm thu 3119 hoặc cấu hình/worktree QA cũ. Credential, fixture, log ở ngoài Git; chỉ source test và kết quả tổng hợp được bàn giao. Lịch sử lượt trước được giữ bên dưới.


## Git và phạm vi giữ lại

Checkout D:\Temp\Memoria-Lab-admin-commit-ready, nhánh feature/admin-commit-ready. Trước sửa: 038be08, index/worktree sạch. Đã fetch origin; main 5ff4833 có PR #49 c0bfb13. Merge local **02caf65** hòa giải một conflict version.model.js, giữ cả ảnh nguồn và sticker. Không push. Các sửa review tiếp theo còn unstaged; không sửa workspace chính hoặc server nghiệm thu 3119.

Giữ giao diện, Voucher, Tài nguyên, Thành phẩm, Reviews/Users, shell và chi tiết đơn đã bàn giao. **Danh mục, Sản phẩm khuyến mãi và Bắt đầu sản xuất/retry vẫn chưa hoàn thành**; không bật worker hay giả thành công.

## Lưu phiên bản và PNG

insertVersion giữ userId và ghi design_versions → design_version_files → design_version_assets bằng cùng transaction. createDesign/updateDesign đều truyền userId, canvas đầy đủ và transaction; lỗi source/sticker truyền về service để rollback. Đã sửa caller của test lịch sử để truyền userId theo hợp đồng #49. Marker legacy, mã custom, snapshot canvas và file của đúng phiên bản đã mua được giữ.

Test unit create/update và model: nguồn + sticker đều được truyền, nguồn null không tạo liên kết, seeded marker chuẩn hóa nhưng JSON không đổi; lỗi liên kết không commit. SQL thật trên DB mới chứng minh cùng lúc có hai liên kết và rollback không để lại design/version/source khi một bước lỗi. Nhóm tập trung 40/40, nhóm SQL thật 4/4.

Server nhánh PR69 sau merge tại 3140 dùng DB clone PR69Integration. API thành phẩm thật/R2: SP7 file 15 (9667 byte), SP8 thành phần 1 file 6 (9813 byte), thành phần 2 file 8 (13887 byte); mỗi file tải hai lần, PNG signature và SHA256 khớp. Đây là kiểm tra tải PNG đã có, không phải dựng QR/kiểm định nội dung in mới.

## Migration và license

Đề xuất bộ triển khai **023 → 024**, chi tiết/thứ tự phụ thuộc và phân loại draft/local trong [hướng dẫn migration](../../backend/database/migrations/admin-studio-assets-deployment.md). Huy rà số/thứ tự và môi trường trước áp dụng chung. Không chạy script local hoặc ghi dữ liệu lên Azure.

Hai DB mới độc lập: MemoriaLab_CuongGD3_PR69Schema_8a12c69e và MemoriaLab_CuongGD3_PR69Integration_8a12c69e. DB thứ nhất clone StudioVerify; thứ hai clone bộ nghiệm thu tổng hợp. Chỉ cấp quyền trong DB clone; credential mới ở D:\Temp\pr69-review, ngoài Git. Backup COPY_ONLY và DB nguồn giữ nguyên; DB clone giữ lại để tái lập.

023/024 giữ nguyên 8 phiên bản/10 mapping/cấu hình qua hai lượt chạy. Bảy template hiện hành **đều pending, chưa có mẫu nào được chuyển confirmed**; TPL-SB-01 v1 lịch sử cũng còn pending. Thiếu bằng chứng license toàn mẫu/người xác nhận và license_source; danh sách từng mã/SP ở tài liệu migration. Đây là phần cần chốt trước công bố catalog Studio trên DB mới. Không dùng URL nguồn làm license hoặc tắt kiểm tra để Studio có vẻ hoạt động.

## Phụ thuộc #67 và #65

GitHub API khi review: #67 OPEN, head 5a061bb6; #65 OPEN, head 6b6546b; cả hai chưa vào main. Vì vậy không nhận implementation phụ thuộc vào nhánh PR69.

- Worktree riêng D:\Temp\Memoria-Lab-pr69-review-integration: nhận #67, giữ frontend #69 và hòa giải route, áp admin-users-search-after-pr67.patch sau git apply --check. Test API thật tìm tài khoản ở trang 2 từ q: total=1, total_all=26 khớp SQL; q không khớp total=0, total_all giữ 26. Test phụ thuộc unit 11/11.
- UI nhánh PR69 tương thích API Users chưa có total_all: giữ danh sách/phân trang/tổng từ total, không gửi q; chỉ bật tìm kiếm toàn danh sách khi phản hồi có total_all hợp lệ. API Users chưa tồn tại trên main vẫn hiện lỗi/thử lại, không giả dữ liệu. Test DOM cả contract cũ/mới đạt.
- Sau review-images + review-admin-reply và 020/022 trên DB clone: dùng phiên Customer/Admin thật, upload PNG tổng hợp 74 byte, complete/verify ready, tạo đánh giá gắn file, lưu/sửa phản hồi, ẩn/hiện độc lập, đọc ảnh qua Admin API và đối chiếu SQL/hash. Dữ liệu review/file/dòng thử và object mới đã dọn. Kết quả API thật lưu trong bằng chứng bên dưới.
- Patch Users và Dashboard vẫn riêng tại D:\Temp\Memoria-Lab-admin-commit-preparation\patches; SHA256 trong evidence. Không áp patch Dashboard vào nhánh hiện tại vì #65 chưa merge. Sau merge từng PR, rà lại apply --check/retest trước ghép; giữ CSS shell của #69 khi ghép Dashboard.

## Kiểm chứng và file dự kiến commit

Node 24.24.0: npm test **774 ca, 768 pass, 0 fail, 4 skip, 2 TODO**. Hai TODO Studio/Cart có sẵn vẫn in DB_NOT_CONFIGURED, không tính là pass. npm run check đạt (589 JS, 1092 liên kết); npm run build đạt (380 file public); git diff --check đạt. Lượt này chưa có ảnh nghiệm thu mới trên trình duyệt thật; các ca UI là jsdom/API thật hoặc unit theo từng dòng evidence, không thay ảnh cũ.

Bằng chứng: [admin-pr69-review-2026-12-13.json](../kiem-thu/bang-chung/admin-pr69-review-2026-12-13.json). Test opt-in không đọc credential mặc định, yêu cầu config ngoài repo và guard DB local; ảnh thử/credential/backup/log không thuộc Git.

Đã nằm trong merge 02caf65: backend/src/models/designs/version.model.js và cập nhật main. Phần review dự kiến commit riêng:

- backend/database/migrations/023-admin-studio-assets.sql; 024-admin-studio-asset-media.sql; admin-studio-assets-deployment.md; README.md.
- backend/scripts/seed-admin-assets-local.js; backend/src/services/assets/template-seed-license.js; js/admin/users.js.
- backend/tests/admin-assets-history.test.js; admin-assets-history.integration.js; admin-users-ui.test.js; designs-persistence.test.js; designs-version-links.test.js; designs-version-links-local.integration.js; admin-template-seed-license.test.js; admin-assets-migrations-local.integration.js; admin-pr69-dependencies-local.integration.js.
- docs/api/admin-assets-handoff.md; docs/api/admin-users.md; docs/ban-giao/gd3-admin-integration-ready.md; tài liệu này; evidence JSON; docs/kiem-thu/ket-qua.csv; docs/kiem-thu/loi-va-kiem-tra-lai.csv.
- docs/ai-usage/lam-phu-cuong/gd3-admin-assets.md; gd3-admin-users.md; gd3-admin-print.md.

Chờ trước merge/release: #67 và patch tìm kiếm; #65 và patch bố cục; Huy rà 023/024; người phụ trách xác nhận license từng template. Danh mục/Sản phẩm khuyến mãi/Bắt đầu sản xuất giữ trạng thái chưa hoàn thành.
