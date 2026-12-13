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

#65 đã xử lý: ghép patch Dashboard cuối sau main 297eeba; giữ CSS/shell #69, nhãn approved Chờ sản xuất và đánh dấu trạng thái cũ. Hòa giải admin.html/CSS/hai CSV không làm mất bàn giao. Patch test cũ cần điều chỉnh vì #65 thêm ca nhãn; giữ cả ca đó và tooltip donut. Cốc Cốc headless đo 1366/1180/1024/768/390 px: tỷ lệ 2:1 và 1:1 đúng ở desktop, cùng chiều cao từng cặp, màn nhỏ một cột, không tràn. 8 KPI hoạt động; SQL → API → KPI khớp gross 804000 VND, 6 đơn tạo và 6 đơn thanh toán trên fixture. Phần còn chờ #67: backend Users/search patch, API ảnh/phản hồi Reviews và migration tương ứng. Không nhận code phụ thuộc vào nhánh PR69 khi PR còn mở. License: cả bảy mẫu ở ma trận còn pending; chủ mẫu/Vanh cung cấp bằng chứng, nhóm chỉ định người duyệt quyền, Cường ghi nhận quyết định, Huy triển khai SQL. Danh mục đã tích hợp #77 (xem cập nhật cuối); Khuyến mãi đã tích hợp thử #78; retry vẫn chưa hoàn thành.

URL local lượt rà: http://127.0.0.1:3140/admin.html#reviews và #print. Không sửa server nghiệm thu 3119 hoặc cấu hình/worktree QA cũ. Credential, fixture, log ở ngoài Git; chỉ source test và kết quả tổng hợp được bàn giao. Lịch sử lượt trước được giữ bên dưới.


## Git và phạm vi giữ lại

Checkout D:\Temp\Memoria-Lab-admin-commit-ready, nhánh feature/admin-commit-ready. Trước sửa: 038be08, index/worktree sạch. Đã fetch origin; main 5ff4833 có PR #49 c0bfb13. Merge local **02caf65** hòa giải một conflict version.model.js, giữ cả ảnh nguồn và sticker. Không push. Các sửa review tiếp theo còn unstaged; không sửa workspace chính hoặc server nghiệm thu 3119.

Giữ giao diện, Voucher, Tài nguyên, Thành phẩm, Reviews/Users, shell và chi tiết đơn đã bàn giao. **Danh mục đã tích hợp #77; Sản phẩm khuyến mãi/retry vẫn chưa hoàn thành**; không bật worker hay giả thành công.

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

- backend/database/migrations/026-admin-studio-assets.sql; 027-admin-studio-asset-media.sql; admin-studio-assets-deployment.md; README.md.
- backend/scripts/seed-admin-assets-local.js; backend/src/services/assets/template-seed-license.js; js/admin/users.js.
- backend/tests/admin-assets-history.test.js; admin-assets-history.integration.js; admin-users-ui.test.js; designs-persistence.test.js; designs-version-links.test.js; designs-version-links-local.integration.js; admin-template-seed-license.test.js; admin-assets-migrations-local.integration.js; admin-pr69-dependencies-local.integration.js.
- docs/api/admin-assets-handoff.md; docs/api/admin-users.md; docs/ban-giao/gd3-admin-integration-ready.md; tài liệu này; evidence JSON; docs/kiem-thu/ket-qua.csv; docs/kiem-thu/loi-va-kiem-tra-lai.csv.
- docs/ai-usage/lam-phu-cuong/gd3-admin-assets.md; gd3-admin-users.md; gd3-admin-print.md.

Trạng thái trước đợt tích hợp c5ae102 (lịch sử): #67 và patch tìm kiếm; #65 và patch bố cục; Huy rà 023/024; người phụ trách xác nhận license từng template. Danh mục đã tích hợp #77; Khuyến mãi đã tích hợp thử #78 (xem cuối); retry vẫn chưa hoàn thành.

## Tích hợp feedback sau PR #67

Bản kiểm tra nằm tại D:/Temp/Memoria-Lab-pr69-feedback-integration, HEAD 12d9a72, MERGE_HEAD c5ae102. Nhánh thật còn năm file UI chưa commit, được sao chép sang bản tạm. Bảy file xung đột đã hòa giải. Users tìm kiếm trước phân trang, total_all độc lập từ khóa và current_user_id được giữ. UI chặn tự khóa ở danh sách, xem nhanh và bước xác nhận. Backend giữ transaction bảo vệ Admin cuối và thu hồi phiên từ #67.

Dashboard đã nhận #65. Chỉ số unansweredReviews đếm phản hồi NULL hoặc chuỗi trắng trên cùng tập visible trong khoảng ngày của card. API thật QA thử gửi/sửa phản hồi, ẩn/hiện và khôi phục bản ghi. Số giảm một lần khi phản hồi đầu tiên. DB QA đã có admin_reply nên không cần chạy migration.

023 → 024 và ma trận bảy mẫu tiếp tục áp dụng. Chủ mẫu/Vanh cung cấp nguồn và bằng chứng quyền toàn mẫu, nhóm chỉ định người xác nhận, Cường ghi nhận quyết định, Huy áp migration. Các mẫu vẫn pending. Danh mục sản phẩm đã tích hợp #77; Khuyến mãi đã tích hợp thử #78 (xem cuối); retry vẫn chưa hoàn thành.

Kiểm tra cuối trên bản tạm: npm test có 827 ca, 821 pass, 0 fail, 4 skip, 2 TODO có sẵn thuộc Studio/cart. Check/build và hai diff-check đạt. HTTP/SQL thật xác nhận 26 tài khoản, tìm ID/email/điện thoại từ trang 2, không khớp và xóa tìm kiếm; guest 401, Customer 403. Reviews gửi/sửa, ẩn/hiện, đọc lại phản hồi và loại khỏi API public đạt. Hai ảnh QA trả 200. Dashboard giảm đúng một khi phản hồi lần đầu và không giảm thêm khi sửa. Khôi phục phản hồi, trạng thái và updated_at sau thử.

Khác biệt môi trường cần nhóm đối chiếu: DB QA MemoriaLab_CuongGD3_PR69Integration_8a12c69e hiện đã có 7 phiên bản confirmed và 1 pending (TPL-SB-01 lịch sử) từ trước lượt này. Ma trận nguồn/bằng chứng vẫn chưa có xác nhận license mới. Lượt này chỉ đọc các trạng thái đó, chưa chứng nhận quyền sử dụng và chưa đổi trạng thái license.

Toàn bộ phần tích hợp vẫn ở worktree tạm, chưa đưa về feature/admin-commit-ready vì nhánh thật còn UI chưa commit. URL thử http://127.0.0.1:3142/admin.html. Bản 3140 phục vụ nhánh thật. Kiểm tra trực tiếp Users tìm/đổi trang/xóa từ khóa và nút khóa của tài khoản hiện tại; Reviews ảnh/lưu sửa phản hồi/ẩn hiện; Dashboard số chưa phản hồi theo kỳ.


## Tích hợp Đơn hàng — 13/12/2026

Bản thử mới: D:/Temp/Memoria-Lab-pr69-orders-integration, detached HEAD 12d9a72, http://127.0.0.1:3143/admin.html#orders. Bản 3142 được giữ nguyên: HEAD 12d9a72, MERGE_HEAD c5ae102; không kết thúc merge. Nhánh thật feature/admin-commit-ready vẫn có đúng 5 file Dashboard chưa commit. Chưa commit/push.

Bản thử ghép snapshot đã nghiệm thu #67, Dashboard mới và main 7a6151a theo hunk. API Đơn hàng c8c3c1f chưa vào main; chỉ áp patch backend liên quan, không nhập nhánh About/Customer toàn bộ. Các patch/helper QA ở D:/Temp/pr69-review ngoài repository.

Đơn hàng: nhãn Chờ duyệt hủy, bộ lọc cancel_requested=1; Khách đã hủy và thời điểm trên danh sách; chi tiết Admin, thanh toán, lý do, vận chuyển từ GET /api/shipping/:id (lỗi không chặn trang); hành động tuần tự PATCH status và POST cancel/approve. Xác nhận có mã đơn/lý do/hệ quả, khóa gửi trùng, tải lại danh sách/chi tiết giữ trang và bộ lọc, hiển thị lỗi backend/409. Hủy đã trả ghi cần hoàn tiền thủ công, không tuyên bố đã hoàn tiền.

HTTP thật trên SQL Server Express local riêng MemoriaLab_CuongGD3_PR69Integration_8a12c69e: guest401/customer403, list/detail200; READY approved→in_production; thao tác lặp409; NOFILE409 CART_DESIGN_NOT_READY; SP7 approved bị409 DESIGN_QR_PRINT_NOT_READY dù có file QR; yêu cầu hủy chặn sản xuất; duyệt hủy200 refund_manual=true và payment_status=paid giữ nguyên; duyệt lặp409; shipping chưa đủ409; shipping→handed_over, chưa delivered chặn completed, delivered→completed200; Customer hủy UNPAID200 và Admin thấy customer_cancelled_at. Đã khôi phục trạng thái/lý do/updated_at đơn, vận chuyển và dọn đúng lịch sử QA sinh thêm. Không dùng Azure, không gọi giao dịch thật hay ghi R2.

Test mô phỏng: chống gửi trùng PATCH và tải lại khi409; Orders/API 21 ca, hồi quy UI Orders/Users/Reviews/Dashboard 30 ca đạt, test Orders mới 12 ca đạt. Full suite trước sửa kỳ vọng Danh mục: 851 ca,843 đạt,2 lỗi kỳ vọng placeholder,4skip,2TODO Studio/cart thiếuSQL. Đã cập nhật kỳ vọng Danh mục theo main, cần đọc kết quả lượt kiểm tra cuối. Check613JS/1120links đạt; build391 file đạt trước chỉnh cuối.

Để test thủ công tìm QA-PRINT-e11504e9-: READY/SP7/SP8 ban đầu in_production, NOFILE approved, UNPAID awaiting_payment, COMPLETED completed, CANCELLED cancelled. NOFILE thử Bắt đầu sản xuất phải báo thiếu file; READY thử bàn giao khi not_ready phải báo điều kiện vận chuyển; UNPAID không có thao tác sản xuất; COMPLETED/CANCELLED không có bước tiếp. Các ca ghi thành công đã tự động thử rồi khôi phục, cần chuẩn bị lại điều kiện QA nếu muốn lặp bằng UI.

Danh mục đã có mã thật từ main #77, chưa nghiệm thu UI/DB Danh mục trong lượt này. Khuyến mãi và retry thành phẩm còn placeholder/chưa có luồng thật. Bắt đầu sản xuất đã nối API trong bản thử; SP7 còn bị giới hạn backend nêu trên. License không thay đổi, theo ma trận pending/thiếu bằng chứng hiện có.

Trước push cuối: đưa kết quả merge #67 đã nghiệm thu, các sửa Users/search/Reviews/unanswered Dashboard, 5 file Dashboard mới nhất và main mới về feature/admin-commit-ready; sau đó áp riêng frontend Orders js/admin/orders.js và test liên quan. Backend API thử chỉ đi theo nhánh chính thức khi được merge main. admin.html và admin.routes.js cần giữ cả Danh mục, #67 và thành phẩm #49 khi hòa giải. Chưa có commit mới trong bản thử.

Kiểm tra lại sau hòa giải Danh mục: 29 test Orders/Shell đạt, bao gồm hai ca trước đó thất bại. Full suite có 2 TODO Studio/cart và 4 skip vẫn cần môi trường/test nền riêng; không ghi các ca này là đã chạy đạt.

Kiểm tra HTTP bổ sung: cả PATCH status và POST cancel/approve đều chặn guest401, Customer403. Giao diện3143 trả200. Patch Orders riêng tại D:/Temp/pr69-review/orders-frontend.patch; phụ thuộc API nêu trên. Diff whitespace đã sửa và git diff --check đạt.


## Danh mục sản phẩm #77 — bản chờ nghiệm thu giao diện

URL chính xác: http://127.0.0.1:3143/admin.html#categories. Worktree: D:/Temp/Memoria-Lab-pr69-orders-integration (detached HEAD 12d9a72, không MERGE_HEAD/index conflict). Đích cuối vẫn feature/admin-commit-ready tại D:/Temp/Memoria-Lab-admin-commit-ready; chưa chuyển thay đổi về nhánh thật, chưa commit/push. Origin/main sau fetch vẫn 7a6151a, chứa #77.

Dùng panel thật #categories, css/admin-categories.css, js/admin/categories.js và đủ 5 route GET list/GET detail/POST create/PATCH rename/PATCH status từ main. Một stylesheet và một module khởi tạo. Menu nhóm Danh mục: Danh mục sản phẩm → Sản phẩm; nhóm Bán hàng giữ Khuyến mãi và Voucher riêng. Bổ sung guard categoriesMounted: test khởi tạo hai lần trước sửa gửi2request, sau sửa phải gửi1request trên desktop/mobile. Không đổi luồng API hay schema #77.

Đã áp backend/database/migrations/023-product-categories.sql từ #77 vào SQL Express DB riêng MemoriaLab_CuongGD3_PR69Integration_8a12c69e, sau kiểm tra DB/EngineEdition. Đây là file product-categories, khác migration023 Tài nguyên; không suy ra thứ tự triển khai từ số023 trùng. Chưa áp Azure. HTTP thật:4 danh mục nền, chi tiết/sản phẩm, tạo danh mục QA UUID riêng, đổi tên có updated_at, đổi trạng thái inactive, đọc lại; Admin products.categories khớp code/name, public products/categories loại inactive. Đã xóa đúng danh mục QA vừa tạo (không gắn sản phẩm), giữ4 danh mục nền.

Bản3142 giữ nguyên HEAD12d9a72/MERGE_HEADc5ae102, index không còn conflict; không kết thúc merge vì yêu cầu giữ làm mốc nghiệm thu và chưa commit. Bản chính HEAD12d9a72, không MERGE_HEAD, vẫn đúng5file UI Dashboard chưa commit. Bản gom3143 không đang merge nên không mở thêm merge/sync chồng lên. Cần đưa snapshot #67/Dashboard, main chứa #77 và các thay đổi Orders được chọn về nhánh thật trước push cuối; không đưa patch backend thử Orders vào PR69 thay cho merge API chính thức.

Desktop/mobile kiểm tra tự động qua JSDOM/menu (không mở trình duyệt). Giao diện thực tế chờ người dùng nghiệm thu tại URL trên; không tuyên bố đã kiểm tra hình ảnh trên thiết bị thật.

Kết quả cuối Danh mục:24/24 test Categories/Shell/Products đạt; Node24.24.0; check613JS/1120links; build391file; git diff --check đạt. Server3143 xác minh HTTP200 với1panel/1CSS/1module và guard mount. Verify SQL đạt4danh mục/8sản phẩm. Lần seed QA qua sqlcmd mặc định phát sinh sai encoding; đã sửa đúng4nhãn/mô tả mới theo sourceUTF8 bằng parameter SQL và chạy lại HTTP CRUD đạt. Khi chạy SQL từ fileUTF8 cần sqlcmd -f 65001; chưa ghi Azure.

Tinh chỉnh Danh mục: bỏ breadcrumb, dùng admin-panel và tiêu đề chung AdminPageTitle/Playfair 28–36px, màu accent chung; căn đầu trang/header theo các panel khác. Bản3143 chờ nghiệm thu UI, chưa commit/push.


## Khuyến mãi #78 — chờ nghiệm thu UI

URL: http://127.0.0.1:3143/admin.html#promotions. Worktree D:/Temp/Memoria-Lab-pr69-orders-integration, detached12d9a72, không MERGE_HEAD/conflict. Bản thật feature/admin-commit-ready giữ5file Dashboard; bản3142 giữ kết quả nghiệm thu. Chưa commit/push. Fetch thấy main7a6151a và nhánh origin/feature/admin-product-promotions593e5e7; commit#78 chưa thuộc main. Không có gh CLI để đọc metadata PR; trạng thái tích hợp xác minh bằng Git ancestry.

Ghép thử #78 theo patch riêng D:/Temp/pr69-review/promotions78.patch, hòa giải admin.html và admin.routes.js theo hunk. Panel thật promotions cùng CSS/module1lần, Bán hàng: Đơn hàng/Thanh toán/Vận chuyển/Khuyến mãi/Voucher. Các panel khác ngang cấp trong main, không bị lồng trong dialog. Giữ sửa#69 riêng: bỏ breadcrumb, dùng admin-panel/tiêu đề chung, guard promotionsMounted, test menu/hash desktop/mobile. Không đổi API#78. Khi #78 vào main dùng bản merge và chỉ áp lại phần hòa giải#69, không nhập nhánh trùng lần nữa. API Orders thử vẫn là phụ thuộc riêng chưa vào main.

HTTP thật qua Admin: GET list/products/detail; POST tạo; PUT sửa; PATCH trạng thái đều đạt. Sản phẩm QA SP1 Photostrip 1×3 – Hàn Quốc:89000→71200(20%)→89000; API sản phẩm, giỏ và quote checkout khớp. Quote thử không tạo đơn/không gọi VNPay. Giỏ sale-only +QAACC10 trả VOUCHER_PROMOTION_EXCLUDED; hỗn hợp sale/regular kiểm bằng unit test voucherBasket. Dashboard voucherUsage trước/sau bằng nhau; SQL chỉ cộng voucher_redemptions consumed và orders.discount_total, không cộng giảm giá sản phẩm.

DB riêng MemoriaLab_CuongGD3_PR69Integration_8a12c69e/SQL Express đã xác minh tên và EngineEdition4. Khuyến mãi/giỏ QA đã xóa đúng ID; giá gốc không sửa. Để thử quote, biểu phí demo-v1 vùng của tỉnh79 được tạo điều kiện approved có approved_by/approved_at tạm trên QA, cuối thử khôi phục draft/NULL/NULL. Đây là fixture kiểm thử, không phải phê duyệt biểu phí thật. DB hiện vẫn draft nên người dùng thử checkout có thể gặp SHIPPING_RATE_NOT_APPROVED; UI Admin Khuyến mãi không phụ thuộc điều kiện này. Không ghi Azure/R2, không sửa license.

Checklist UI desktop/iPad/điện thoại: mở trực tiếp hash, sidebar Khuyến mãi trên Voucher; lọc/tìm danh sách; tạo chương trình QA với SP1, thời gian hiện tại và mức20%; xem chi tiết, sửa, tạm ngưng/kích hoạt; kiểm giá trên cửa hàng. Dữ liệu chương trình fixture tự động đã dọn, người dùng tự tạo qua UI nếu muốn kiểm tương tác. Không bật chương trình thật lên môi trường chung.

Kiểm thử:90test Promotions/Shell/Checkout/Cart/VoucherUI/ProductsModel đạt,5test Promotions mới gồm hash/menu/mount desktop/mobile đạt. UI là JSDOM, chưa kiểm hình ảnh bằng trình duyệt/thiết bị; chờ người dùng nghiệm thu. Migration đầy đủ và số trùng ghi trong migrations/README.md. Nhóm quản lý schema còn phải chốt số023/024 trước Azure. Kết quả chỉ đang bản thử3143, cần gom #67/Dashboard/main#77 và các chỉnh#69 lên nhánh thật sau nghiệm thu, theo trạng thái merge#78 thực tế. Retry thành phẩm chưa hoàn thành; SP7 vẫn bị API Orders chặn bắt đầu sản xuất.

Patch phần chỉnh#69 riêng so với593e5e7: D:/Temp/pr69-review/promotions69-ui.patch (CSS/module/test; panel admin.html hòa giải bằng hunk thêm admin-panel/bỏ crumb, route giữ một bản từ#78). Không dùng patch tổng nhánh khi#78 đã vào main. Server3143 xác minh1panel/1CSS/1module; bản chính vẫn đúng5file Dashboard và3142 giữ MERGE_HEADc5ae102.

Kết quả cuối Khuyến mãi: check619JS/1122links đạt, build394file đạt; whitespace HTML đã sửa, git diff --check đạt. Verify024-product-promotions:0campaign/0link/0legacy chưa nhập sau dọn fixture;8sản phẩm giá gốc, không còn sale QA.


## Chuẩn bị commit/push PR69 — nhánh thật (cập nhật ưu tiên)

Worktree chuẩn bị push: D:/Temp/Memoria-Lab-admin-commit-ready, feature/admin-commit-ready. URL chính bản này http://127.0.0.1:3144/admin.html. Dashboard5file đã tạo commit16720cd style(admin): refine dashboard layout and chart interactions. Nhận origin/main7a6151a bằng merge local, hòa giải8file giữ UI#69/API#67/Danh mục#77. Bản3142 và3143 giữ nguyên index/workingtree để đối chiếu.

Đã đưa vào nhánh thật: Dashboard cuối (badge KPI, donut hover, tooltip, bố cục), tìm kiếm Users toàn danh sách q/total/total_all/current_user_id và chặn tự khóa/lastAdmin; Reviews ảnh/phản hồi/sửa/ẩn hiện, Dashboard chưa phản hồi; Danh mục panel thật/CSS/module/routes#77, bỏ breadcrumb/tiêu đề chung/chặn mount trùng. Assets/file sản xuất/Voucher/version.model.js giữ các commit hiện có, không sửa schema hay license. Main#71/#75/#77 chính thức được giữ.

Chưa đủ để push toàn bộ yêu cầu cuối: #76/#78 vẫn ngoài main. Nhánh thật giữ Khuyến mãi placeholder, Đơn hàng đọc danh sách/chi tiết nhưng chưa đưa nút status/duyệt hủy từ bản thử vào. Bản3143 vẫn có đầy đủ UI/API thử và CSS form giãn mới nhất. Cần nghiệm thu/main merge API rồi đưa riêng các hunk#69 về nhánh thật, không nhập toàn bộ nhánh người khác.

Các phần riêng đã bảo toàn:
- D:/Temp/pr69-review/orders-frontend.patch: UI Orders và test phụ thuộc; D:/Temp/pr69-review/orders-api.patch: patch backend thử#76, không nhập nguyên patch này vào#69. Source thật mới nhất ở3143/js/admin/orders.js và css/admin-orders.css; đối chiếu source khi áp vì patch được xuất trước một số lượt cập nhật tài liệu.
- D:/Temp/pr69-review/promotions78.patch: nền thử#78; D:/Temp/pr69-review/promotions69-ui.patch: chỉnh CSS/module/test riêng#69. Khoảng cách form mới nhất ở3143/css/admin-promotions.css được sửa sau khi xuất patch, nên phải ghép thêm hunk này. Panel admin.html dùng admin-panel/bỏ crumb; sidebar đã có Khuyến mãi trên Voucher; chỉ thêm panel thật/CSS/script một lần khi đủ nền. Giữ route#78 một bản và không làm mất routes#49/#67/#77.
- Bản3142 HEAD12d9a72 MERGE_HEADc5ae102 không conflict index; vẫn có kết quả merge staged và fix nghiệm thu unstaged. Snapshot có ích đã đưa theo từng file về nhánh thật, không cần commit bản3142 hoặc chép cả thư mục.

HTTP mới trên nhánh thật3144/DB local riêng:26Users, tìm mã/email/phone ngoài trang1, total/total_all đối chiếu SQL; guest401/customer403; reply/edit/hide/show và delta Dashboard khớp;2ảnh QA HTTP200; danh mục4mẫu/CRUD/đọc lại và products.categories khớp. Fixture Reviews/Danh mục được khôi phục/dọn. Chưa kiểm ảnh UI bằng trình duyệt, người dùng kiểm lại Dashboard/Users/Reviews/#categories tại3144 sau ghép. Bằng chứng R2/PNG#49 trước đây tái sử dụng vì model không đổi; không phát sinh upload R2 lượt này.

SQL rollback ảnh nguồn/sticker trên DB PR69Schema thử lại bị ELOGIN do credential hiện dùng không truy cập DB schema đó; chưa đổi quyền/mật khẩu. Không tuyên bố3ca SQL này đạt ở lượt hiện tại. Test mock ownership/link/rollback trong npm test và bằng chứng SQL cũ còn nguyên; cần đúng credential schema riêng nếu muốn chạy lại SQL opt-in. Không dùng Azure thay thế.

Migration: nhánh thật có023-product-categories.sql/verify và026-admin-studio-assets.sql→027-admin-studio-asset-media.sql. File024-product-promotions.sql/verify ở3143 chưa nhập. Cặp023/024 trùng số chờ Huy/người quản lý schema chốt cho môi trường chung, dùng tên đầy đủ/điều kiện schema, không auto-run. License7mẫu vẫn bàn giao riêng, nguồn/bằng chứng/người duyệt còn chờ, không đổi confirmed/pending.

PR69 hiện có tiêu đề feat(admin): tích hợp các màn quản trị và chi tiết đơn hàng (không chứa tên giai đoạn). Đề xuất tiêu đề cuối: feat(admin): integrate management screens, dashboard and production files. Người dùng tự đổi bằng gh pr edit69, tự push. Không đổi lịch sử commit/tên nhánh/đường dẫn tài liệu.

Kiểm tra cuối trên nhánh thật Node24.24.0: npm test839ca,833pass/0fail/4skip/2TODO (Studio/cart thiếu SQL trong testTODO);53test tập trung đạt. npm run check611JS/1120links đạt; npm run build391file đạt. Log riêng D:/Temp/pr69-review/final-npm-test.log, final-focused.log. SQL opt-in3ca bị ELOGIN ghi riêng, không tính vào npm test. Không nói toàn bộ phạm vi Đơn hàng/Khuyến mãi đã sẵn sàng push; phần này vẫn3143/chờ#76/#78.


## Yêu cầu tự commit/push — kiểm kê và bàn giao cuối

Yêu cầu mới thay thế quyền tạo commit: không tạo commit/mergecommit mới, không stage ngoài việc đánh dấu conflict (lượt này không có conflict cần đánh dấu), không push. Hai commit16720cd và0c2e832 đã tồn tại từ lượt được ủy quyền trước; giữ nguyên, không sửa lịch sử. Cùng12d9a72, đây là3commit first-parent local chưa push.

Nhánh thật feature/admin-commit-ready: HEAD0c2e83210d7489b28c0773ec94eefd8d45f6a01b; remote6c54cf6b3e3fd9839e919ed19d2d7b00c46d960a; main7a6151a7de7d61853b88b14f5b7bdce0b01b6908 đã là tổ tiên HEAD. Không MERGE_HEAD, không unmerged. Đầu lượt index/workingtree sạch. Cuối lượt chỉ cập nhật tài liệu bàn giao/AI usage, chưa stage. Commit tiếp theo do người dùng tạo là commit tài liệu, không phải hoàn tất merge.

| Nhóm chức năng | Đã có ở nhánh đích | Bằng chứng kiểm tra | Còn riêng/phụ thuộc |
| --- | --- | --- | --- |
| Dashboard/hiệu ứng/CSV/so sánh/heatmap/card mới | Có:12d9a72+16720cd+fix#67 | Source Dashboard/CSS/report/service/SQL khớp3142; test tập trung và HTTP delta | Không thiếu phần Dashboard đã nghiệm thu |
| Users toàn danh sách/q/total/total_all/current_user_id, tự khóa/lastAdmin | Có | Source khớp3142; HTTP26tài khoản và tìm ngoài trang1; API auth; test bảo vệ Admin | Không cần áp Users patch lần nữa |
| Reviews ảnh/phản hồi/ẩn hiện, số chưa phản hồi | Có | HTTP reply/edit/hide/show và Dashboard delta khớp;2ảnh R2 QA200, phục hồi dữ liệu | Bản3142 còn merge staged/unstaged nhưng nội dung hữu ích đã gom |
| Danh mục#77, bỏ breadcrumb/tiêu đề/mount | Có | Panel/CSS/module/test khớp3143, hash/menu desktop/mobile JSDOM; HTTP CRUD/products.categories | Người dùng tự nghiệm thu hình ảnh3144 |
| Đơn hàng status/duyệt hủy/409/refresh | Chưa đưa nút hoạt động lên nhánh đích | API#76 chưa merge; nhánh đích giữ list/detail hiện có |3143/js/admin/orders.js,css/admin-orders.css,test; chờ#76c8c3c1f |
| Khuyến mãi panel/API/giá | Nhánh đích chỉ menu/placeholder độc lập | API#78 chưa merge; HTTP giá/Voucher đã thử3143 trước đây |3143 panel/CSS/module/API#78; chờ593e5e7 vào main |
| Tài nguyên/Thành phẩm/Voucher/Thanh toán/Vận chuyển | Giữ các commit đã có | Npm test và code hiện hữu; không chép đè thư mục | Retry thành phẩm vẫn chưa hoàn thành |
| Ownership/ảnh nguồn/sticker cùng transaction | Giữ nguyên model so với12d9a72 |3ca SQL thật trên DB Integration QA đạt (mới), mock trong npm test; file nguồn model không đổi | PNG SP7/SP8 tái dùng bằng chứng trước, lượt này không tải lại PNG |

13đối chiếu nguồn→đích đều khớp, lưu D:/Temp/pr69-review/consolidation-source-map.json. Kiểm kê trước gom gồmHEAD/MERGE/index/workingtree/filemới của3worktree tại consolidation-latest-before.json. Bản3142 có61file staged/73status, MERGE_HEADc5ae102,0unmerged;3143 có152status, khôngMERGE_HEAD. Hai bản thử giữ nguyên.

GitHub API đọc lại xác nhận#76open/merged=false/headc8c3c1f và#78open/merged=false/head593e5e7. Không nhập nguyên nhánh thay người khác merge. Patch mới nhất ngoài repo:
- D:/Temp/pr69-review/orders69-latest.patch: nhánh đích→3143 cho OrdersJS/CSS/test, áp sau khi#76chính thức vào main và kiểm lại từng hunk/test theo API chính thức.
- D:/Temp/pr69-review/promotions69-latest.patch:593e5e7→3143 cho CSS/module/test, đã có khoảng cách form mới nhất. Sau#78merge chỉ áp chỉnh#69, panel hòa giải riêng thêmadmin-panel/bỏbreadcrumb và đảm bảo1CSS/1script/route; không áp lặp mã gốc#78.
- orders-api.patch/promotions78.patch vẫn là nền thử, không nhập nguyên vào#69. admin.html/admin.routes.js của3143 là nguồn đối chiếu đầy đủ, không sao chép cả file khi nền thay đổi.

SQL mới:3ca lưu nguồn+sticker/rollback lỗi nguồn/rollback lỗi sticker đạt trên MemoriaLab_CuongGD3_PR69Integration_8a12c69e. Dùng harness ngoài repo D:/Temp/pr69-review/final-version-links-qa.test.cjs: cùng test gốc, chỉ đổi đường dẫnrequire và guard thành đúng tênDBIntegration (vẫn127.0.0.1/EngineEdition4). Fixture sinh trong transaction và rollback, kiểm không còn dòng mồ côi. Việc ELOGIN trên DB PR69Schema ghi ở mục trước là lịch sử, đã có bằng chứng mới trên DBIntegration; không đổi credential/quyền hay validation ứng dụng.

HTTP mới tại3144: Users tìm ngoài trang1/đếmSQL; Reviews và delta Dashboard, ảnhR2QA200; Danh mục CRUD/products mapping. Fixture đã phục hồi. #76/#78 chưa đủ backend ở nhánh đích nên không tuyên bố đã kiểm Orders/giáKhuyến mãi trên3144; bằng chứng HTTP3143 ở mục trước còn áp dụng cho bản thử đó.

Migration/7mẫuStudio: giữ ghi chú tên đầy đủ/điều kiện schema và số023/024trùng ở migrations/README.md; không chạyAzure/không xác nhậnlicense. Bằng chứng nguồn/người duyệt7mẫu vẫn bàn giao riêng.

### File và lệnh người dùng tự thao tác

Đầu lượt không staged. Sau lượt: cần stage đúng docs/ban-giao/gd3-admin-pr69-review.md và docs/ai-usage/lam-phu-cuong/gd3-admin-shell.md nếu đồng ý nội dung bàn giao; không còn mã ứng dụng độc lập chưa gom. .env/.qa/credential/log/ảnh upload/fixture/patchQA giữ ngoài commit. Không có merge cần hoàn tất.

Chỉ dùng các lệnh dưới nếu người dùng quyết định push phần đã sẵn sàng hiện tại; đây chưa phải toàn bộĐơn hàng/Khuyến mãi. Nếu muốn một lượt push đầy đủ, chờ#76/#78 rồi gom và chạy kiểm tra lại trước khi thực hiện.

~~~powershell
Set-Location 'D:\Temp\Memoria-Lab-admin-commit-ready'
if ((git branch --show-current) -ne 'feature/admin-commit-ready') { throw 'Sai nhánh' }
if ((git rev-parse HEAD) -ne '0c2e83210d7489b28c0773ec94eefd8d45f6a01b') { throw 'HEAD đã đổi, cần đối chiếu lại' }
git status --short
git add -- docs/ban-giao/gd3-admin-pr69-review.md docs/ai-usage/lam-phu-cuong/gd3-admin-shell.md
git diff --cached --check
if ($LASTEXITCODE -ne 0) { throw 'Staged diff chưa đạt' }
git diff --cached --stat
git diff --cached
# Chỉ chạy tiếp sau khi tự rà staged diff:
git commit -m "docs(admin): record consolidation checks and pending dependencies"
if ($LASTEXITCODE -ne 0) { throw 'Commit chưa thành công' }
git push origin HEAD:feature/admin-commit-ready
~~~

Tiêu đề PR đề xuất: feat(admin): integrate management screens, dashboard and production files. Máy chưa cógh: sửa tiêu đề trực tiếp trên trangPR khi tự thao tác, không cầncàiCLI. Giữ nguyên tênfile/nhánh và lịch sử commit. Danh sách outgoing commit đầy đủ lưu D:/Temp/pr69-review/pr69-push-commits.txt.

Kết luận: đã gom phần sẵn sàng, còn chờ#76/#78. Bản chuẩn bị push để tự test: http://127.0.0.1:3144/admin.html; checklistDashboard badge/donut/tooltip/compare/CSV, Users tìm ngoài trang1, Reviews phản hồi/ẩnhiện/ảnh, #categories tìm/tạo/sửa/trạngthái và sidebar mobile. Orders/Khuyến mãi đầy đủ vẫn thử3143, chưa nằm trong bản3144.

Kết quả lượt tựcommit/push mới nhất: Node24.24.0;55test tập trung pass; npm test839=833pass/0fail/4skip/2TODO;3SQL transaction/rollback pass riêng; check611JS/1120links và build391file đạt; git diff --check/git diff --cached --check đạt,0unmerged. Hai bản thử xác nhận index/status trùng kiểm kê đầu lượt. Không tạo commit mới;0staged,2file tài liệu unstaged như danh sách trên.


## Conflict mới sau push da66204 — #78 đã vào main

Nguyên nhân mới: PR69 remote/local đã cùng da66204; sau đó origin/main từ7a6151a lêna4d9e3a (merge#78). Vì vậy xuất hiện4conflict mới admin.html,backend/database/migrations/README.md,backend/src/routes/admin.routes.js,backend/tests/admin-shell.test.js. Không phải thiếu push bản sửa8conflict cũ, không phải thiếu mã#76.

Đã nhận main bằng git merge --no-commit --no-ff origin/main và hòa giải4file theo hunk; chỉ git add đúng4đường dẫn để đánh dấu resolved. Không tạo commit/push. MERGE_HEAD=a4d9e3afe3389db804afb931ca00e155e51fb7ff; HEAD vẫnda66204. Commit tiếp theo của người dùng sẽ hoàn tất merge main/#78. Nhánh thật giờ có nền Khuyến mãi chính thức#78 và panel thật, sidebar trênVoucher; giữ style/spacing form, guard mount, test#69 từ3143. Orders status/duyệt hủy vẫn3143/chờ#76; không nhập API#76 thử.

92test Promotions/Shell/Cart/Checkout/Voucher/ProductsModel đạt. Npm test/check/build và HTTP QA đang được chốt ở mục cập nhật kết quả bên dưới. Server nhánh thật3144 đã khởi động lại để nhận route#78; thử lại admin.html#promotions tại3144 (Ctrl+F5). Hai bản3142/3143 vẫn giữ nguyên.

Sau khi tự rà và nghiệm thu, cần stage phần riêng#69 còn unstaged: backend/tests/product-promotions.test.js,css/admin-promotions.css,js/admin/promotions.js cùng docs/ban-giao/gd3-admin-pr69-review.md và docs/ai-usage/lam-phu-cuong/gd3-admin-shell.md. Các file chính thức#78 còn lại đã được Git stage khi merge. Không stage .qa/.env/credential/patch/log. Không dùng lệnhHEADguard0c2e832 ở mục cũ; HEAD hiệnda66204 và đangmerge.

~~~powershell
Set-Location 'D:\Temp\Memoria-Lab-admin-commit-ready'
if ((git branch --show-current) -ne 'feature/admin-commit-ready') { throw 'Sai nhánh' }
git status --short
git add -- backend/tests/product-promotions.test.js css/admin-promotions.css js/admin/promotions.js docs/ban-giao/gd3-admin-pr69-review.md docs/ai-usage/lam-phu-cuong/gd3-admin-shell.md
git diff --cached --check
if ($LASTEXITCODE -ne 0) { throw 'Staged diff chưa đạt' }
git diff --cached --stat
git ls-files -u
# Sau khi tự rà staged diff và bảo đảm không còn unmerged:
git commit -m "feat(admin): integrate product promotions with main"
if ($LASTEXITCODE -ne 0) { throw 'Commit chưa thành công' }
git push origin HEAD:feature/admin-commit-ready
~~~

Kết quả hòa giải main#78 mới nhất: npm test845=839pass/0fail/4skip/2TODO;92test tập trung pass; check617JS/1120links và build394file đạt; diff/cached-check đạt,0unmerged. HTTP trên3144: list/products/create/detail/edit/status Khuyến mãi đạt; SP1giá89000→71200→89000 khớp sản phẩm/giỏ/quote; Voucher sale-only bị loại; Dashboard Voucher không đổi; fixture giỏ/chương trình và biểu phí QA đã khôi phục. Lần gọi HTTP ngay sau restart bị fetch failed, thử lại khi server sẵn sàng đã đạt. Không commit/push. #76 vẫn chờ.


## Chốt toàn bộ Admin sau #76 merge — cập nhật ưu tiên

Origin/maince27d0aba7be5582e7cb1fdc06d61c939d8005cc đã merge#76 (API mới122e668 cùng docs26a8260);#78 đã trong main trước đó. Nhánh thật feature/admin-commit-ready HEAD7a20e302ffbc8901b2686ea2c40c1cd531caa98b, remote cùng HEAD ở đầu lượt. Đã nhận main bằng--no-commit/--no-ff, MERGE_HEADce27d0a; chỉ1conflict routes đã hòa giải và git add đúng đường dẫn. Không commit/push. Không còn phụ thuộc chờ#76/#78 cho phần Admin đã làm.

Nguồn3143 OrdersJS/CSS đã đưa về nhánh thật; giữ testOrders chính thức#76 và thêm UItest theo hợp đồng mới. Dashboard/Users/Reviews/Danh mục/Khuyến mãi/Assets/Thành phẩm/Voucher/Thanh toán/Vận chuyển được giữ. Route Admin đủGET detail/PATCH status/POST cancel approve/reject, không trùngGET detail hay mất routeprint#49. Không chép đè model/API từ bản thử cũ.

Khác bản3143: API mới cho phép SP7ready khi metadata fileQR đúngowner/purpose/mime/key/lineitem; yêu cầu hủy córequest_id và thêmreject. UI gửi đúngrequest_id khi duyệt/từ chối, hỏi lý do từ chối1–1000ký tự, hiển thị quyết định/lịch sử. Chỉ hiện bước sản xuất/bàn giao/hoàn thành kế tiếp; pendingcancel ưu tiên hai nút duyệt/từ chối. Khóa ghi trùng, reload list/detail giữfilter/page, lỗi409 hiển thịmessagebackend và đọc lại. Hoàn tiền chỉghi thủcông, không giả đãrefunded.

23test Orders/API đầu lượt đạt;14test OrdersUI cuối đạt gồm2ca approve/reject request_id. SQLQR chính thức#76 chạy riêng1ca pass trên DBIntegration (harness ngoài repo đổi guard thành đúngDBIntegration/requireabsolute, giữSQL/transaction). Npm test/check/build mới nhất ghi ở mục kết quả bên dưới, UI tự nghiệm thu.

HTTP thật trên3144/SQLExpress QA riêng: approved→production; lặp409; NOFILE409; yêu cầu hủy chặnproduction; từ chối requesthiệntại giữapproved; quyết địnhrequestcũ409; yêu cầu lại rồi duyệt200/refund_manualtrue/paidgiữ nguyên; duyệt lặp409; shippingchưađủ409; shipping→handed_over, chưadelivered chặncompleted, delivered→completed200; customerhủyUNPAID và Admin thấy thờiđiểm. Fixture tự động khôi phục order/status/reason/history/shipment. Users/Reviews/Dashboard/2ảnhR2HTTP200/Danh mục CRUD và Khuyến mãi89000→71200→89000 qua sản phẩm/giỏ/quote, Voucher sale-only/DashboardVoucher đềuđạt và fixture đãdọn.

SP7: fixturecũ cóready nhưng keykhông đúngprint/order-items/5 nênAPI chặn đúng. Đã thử pending/processing/failed vớifile_idNULL đúngCHECK đều409; metadataSQLQA tạm đápứngđúngkey/ready cho200. Đãrestorekey/file_id/statusgốc. Ca200 này là HTTP+metadataSQL môphỏng, không tạo/download lạiQR/R2object; không dùng để tuyên bố PNG E2E mới đã nghiệmthu. SQLtest#76 đã kiểmđúng chủ/dòng/fileđãxóa/filegốc. Bằngchứng tảiPNG#49 trước đây giữ nguyên vì code lưuownership/nguồn/sticker khôngđổi. Chưa ghiAzure/R2 hay giao dịchthật.

Để người dùng testUI, đã chuẩn bị cóchủđích2đơnQA sau khi testtựđộngrestore: QA-PRINT-e11504e9-READY(id1) ởapproved để thửBắt đầu sảnxuất; QA-PRINT-e11504e9-CANCELLED(id4) nayởapproved/córequestpending để thửDuyệt hoặcTừchối (mãcóCANCELLED là tênfixturelịch sử, khôngphải trạngtháihiện tại). NOFILE(id6) approved giữđểthửthiếufile. Người dùng tìmQA-PRINT-e11504e9 trongOrders. Snapshot trướcchuẩnbịmanual ởD:/Temp/pr69-review/orders-manual-before-final.json; restorehelper D:/Temp/pr69-review/orders-manual-restore.cjs. Haiđơnmanual đangđểlạichotest, khácfixturetựđộng đãkhôiphục. Chỉ DBQAriêng; khôngcommit dữliệu/helper.

URL cuối http://127.0.0.1:3144/admin.html#orders (Ctrl+F5). Checklist: READY→production;pendingcancel hiện2nút/lýdo/requestid, rejectgỡcờ/giữđơn, approvehủy/paidkhôngđổi/thôngbáohoànthủcông; NOFILE lỗiđúng; giữfilter/page sau thao tác; Dashboard/Users/Reviews/#categories/#promotions không mấtpanel/menu/route.

Toàn bộ phầnAdmin đãlàm đãcó trên nhánhthật; hai bản3142/3143 giữnguyênlàbằngchứng, khôngcầnchép thêm patchcũ. Retry thànhphẩm vẫnngoàiphầnđãhoànthành nhưbàngiao,7mẫuStudio vẫnchờhồsơlicense/ngườiduyệt; sốmigration023/024trùng chờquảnlýschema trướctriểnkhai chung, khôngphải chặncommitmã đãmergechínhthức. Không sửa lịch sửcommit/tênfile/nhánh.

Sau khi tự test/rà, người dùng stage đúng5file cònunstaged (js/admin/orders.js,css/admin-orders.css,backend/tests/admin-orders.test.js và hai tài liệu dưới) để hoàn tấtmerge; cácfilemain đãstage tựđộng. Chưacócommitmới.

~~~powershell
Set-Location 'D:\Temp\Memoria-Lab-admin-commit-ready'
if ((git branch --show-current) -ne 'feature/admin-commit-ready') { throw 'Sai nhánh' }
git add -- js/admin/orders.js css/admin-orders.css backend/tests/admin-orders.test.js docs/ban-giao/gd3-admin-pr69-review.md docs/ai-usage/lam-phu-cuong/gd3-admin-shell.md
git diff --cached --check
if ($LASTEXITCODE -ne 0) { throw 'Staged diff chưa đạt' }
git ls-files -u
git --no-pager diff --cached --stat
# Tự rà staged diff, chỉ chạy tiếp khi không còn unmerged:
git commit -m "feat(admin): complete order status and cancellation actions"
if ($LASTEXITCODE -ne 0) { throw 'Commit chưa thành công' }
git push origin HEAD:feature/admin-commit-ready
~~~

Kết quả cuối toàn bộ Admin sau#76: Node24.24.0; npm test866=860pass/0fail/4skip/2TODO;14testOrdersUI (gồm request_id approve/reject) đạt;23testOrders/API đầu lượt đạt;1SQLQRchínhthức trênDBQA riêng đạt; HTTP Orders và hồi quy Users/Reviews/ảnhR2/Dashboard/Danh mục/Khuyến mãi đềuđạt. Check621JS/1126links/build395file đạt; git diff --check/git diff --cached --check đạt,0unmerged. Haiđơnmanual id1/id4 đượcđểlạicóchủđíchchotest, snapshot/helperrestore ngoài repo. Khôngcócommit/pushmới; phầnđãlàm đãgomđủ,khôngcònchờ#76/#78. Người dùng nghiệmthuUIrồi tựstage5filevàcommitmerge/push.


## Rà các mục còn lại sau push83b4e0f

Phân biệt thiếu chức năng với kiểm thử opt-in:2TODO Studio/cart đã lỗi thời (ghi cart NOT_IMPLEMENTED và yêu cầu rejectdraft khi thêmgiỏ). Mã hiện hành cho phép lưu draft tronggiỏ, chặn lúc checkout. Đã thay bằng2test đi từ persistence/export Studio thật qua kiểm tra ownership/readiness dùng model giả:4SPready hợp lệ, chủkhác bịchặn; draft đượcgiữ nhưngcheckoutbịchặn, exportxongđủđiều kiện, filehỏnglạibịchặn. Không đổi nghiệp vụ/validation.71test Studio/cart/checkout pass,0TODO trong lượt này; không suy ra kết quả fullnpm mới chưa chạy.

Test SQL catalog opt-in đã bật RUN_SQL_INTEGRATION=true riêng trên DBIntegrationQA local và pass1/1. Đây là testSQLthật; npmtestmặcđịnh vẫn chủđíchskip nếu không bật biến. Các testmigrationavatar/uploads yêu cầu DBcóTesttrongtên và cờconfirm; không chạy migration trên DBQAđang có dữliệu hoặcAzure để ép hết skip. Skipkhông phải tuyên bố thiếu chức năngAdmin.

Retrythủcông: production-workspace.readPrintDetail vẫn can_retry_file=false và chưa có route Admin retry. print-file.service đã có lease,claimtoken,giớihạnlượt,queue tựthử lại; đây không phải toàn bộ tínhnăngchưa có. Phần cần bổ sung là endpointAdmin POST theoorder/item +requireAuthOrigin/role, transaction kiểmtrapaid/chưahủy/đúngSP7/snapshotnguồn/QR/filelỗi/chưahếtlượt, chốngtrùng và kíchhoạt dispatcherhiệncó, UIđọclạivàbáo lỗi. Không tựreset bộđếmlượt hoặcxóafile/R2 đểthử vôhạn. SP1–SP6/SP8 làfilethiếtkếđãmua, không dùng cùng thao tácghépQRSP7. Đây là phươngán kỹthuật, chưa có mãAPI/UIretry mới trong lượt này; cần thống nhấtphạmviAPI với chủmodule theo quy tắc dựán trước khi bổ sung luồngghi file.

License7mẫu: chủmẫu/Vanh cungcấp tệp/commitgốc, tácgiả, giấyphép/căn cứ quyềncủa các thànhphần; nhóm chỉđịnhngườiduyệt. Không thể tựxácnhậnconfirmed khi hồsơthiếu. Migration023/024trùngsố: thứtựtheotên/điềukiện đãghi; Huy/quảnlýschema chốt sốchínhthức cho toànnhóm, không tựrename lịch sử cóthểđãáp. Đây là đầu vào/quyếtđịnh chung còn chờ, không phải lỗiUI cóthể tựsửa.

Lượt này chỉ sửa backend/tests/studio-workflow.test.js và2tài liệu bàn giao/AIusage, chưastage/commit/push. Kết quả riêng lưu D:/Temp/pr69-review/remaining-studio-cart-tests.log.


## License đã duyệt / kiểm thử SQL còn skip — cập nhật tiếp theo

Người dùng xác nhận duyệt license7mẫu trong phiên hiện tại; không còn chờ quyết định duyệt license như các mục lịch sử. SQLQA xác nhận7phiên bản hiện hành confirmed/cólicense_source; SBv1 lịch sử vẫnpending, không sửa. Chi tiết cập nhật ở migrations/admin-studio-assets-deployment.md. Không ghiAzure hay tự coi lời xác nhận là giấyphép bênngoài; lưu hồsơnguồn kèm quyếtđịnh khi bàn giao chung.

Retrythủcông không được xácđịnh là yêu cầuMust riêng trong phạmviAdmin đãchốt. Lỗi tạm thời được backend tựchuyểnpending và dispatcher xử lý tốiđa5lượt, lease5phút, quét30giây; lỗi terminal/hếtlượt giữfailed cần người phụtrách điều tra, khôngreset bộđếmbằngnútgiả. Có thể giữ tựđộng và xem nút Admin retry là mởrộngtùychọn. Lưu ý thực tế: server.js khởiđộng worker, app.js củaVercel chưa khởiđộng worker; serverQA3144 cũng dùngcreateApp riêng nên không tự chạy nền. Huy/người triểnkhai cần bốtrí worker bềnvững hoặc lịch/kíchhoạt phùhợp trước khi tuyênbố production tựxửlýfile hoànchỉnh. Lượt này chỉ kiểm thử thuậttoánqueue/lease/mức5 bằng test, không bậtworker ghiR2 trênfixtureQA.

Đã chạy riêng các testskip: SQLcatalog1/1pass trênDBIntegration; avatar/uploads18/18pass trên DBmới MemoriaLab_CuongGD3_MigrationTest_83b4e0f1 (baseline46bảng chínhthức, khôngseed/nghiệpvụthật). UserQA chỉđược cấp db_owner trong DBTest mới, khôngđổi quyền DBchung/Azure. Không chạy migration trên DBIntegrationđangdùng. Avatar test trướcđó lỗi vì SET XACT_ABORT OFF ởRPCtrước khôngáp vàoINSERT RPCsau, đã sửa trong cùngbatch INSERT bịtừchối; giữ các CHECK/validation ứngdụng.

Ca Windowsfile-symlink EPERM đã đổi sang directoryjunction kiểmtra cùngescape ra ngoàipublic (khôngcần quyềnfilesymlink), deployment3/3pass khôngskip.2TODOStudio cũ đãthay kiểmthử đúngnghiệpvụ,71testliênquanpass. Không xóa test hoặc tắtCHECK đểépđạt.

Đang chạy toànbộnpmtest với NODE_OPTIONS preload riêng ngoài repo: chỉ3fileSQLopt-in được nhận cấu hình local tươngứng; các test khác khôngnhận secretSQL. Harness ởD:/Temp/pr69-review/remaining-sql-preload.cjs; logremaining-all-with-sql.log. Npmtestmặcđịnh vẫn có3SQLskip nếu khôngcấpfixture/cờconfirm, đólà chủđích antoàn; kếtquả lượt bậtSQL xem mục cuối. Không commit preloader/credential/.env/log/DBQA.


Kết quả cuối lượt license/testskip: toàn bộ npm test với preloadSQLQA theo từngfile đã chạy882/882pass,0fail/0skip/0TODO (logD:/Temp/pr69-review/remaining-all-with-sql.log). Check621JS/1126links và build395file đạt; diff-check đạt. Npmtestmặcđịnh khôngcấpDB vẫnskip3caSQL đểgiữguard, nhưng ba ca đó đãđược chạyđủ trong lượtQA này, không phải chưa kiểm. Preloader/credential/log giữ ngoài repo, không thay envproduction. Worker tựretry tốiđa5lượt là phươngán hiệncó; không đánh dấu thiếu nútmanual là lỗi bắtbuộcAdmin, nhưng cấu hình worker khi triểnkhai vẫn cần Huy xácnhận (server.js chạy; app.js Vercel chưakhởiđộngdispatcher).

8file hiệnchưa stage/commit: backend/database/migrations/admin-studio-assets-deployment.md; backend/tests/auth-avatar-migration.sql.test.js; backend/tests/deployment.test.js; backend/tests/studio-workflow.test.js; docs/ai-usage/lam-phu-cuong/gd3-admin-shell.md; docs/ban-giao/gd3-admin-pr69-review.md; docs/kiem-thu/ket-qua.csv; docs/kiem-thu/loi-va-kiem-tra-lai.csv. Khôngcommit/push trong lượt này. SQLTestDB mới giữ để đốichiếu/rerun, không dùng cho ứngdụng và không ghiAzure.

## Đóng feedback về catalog và license Studio

- Tài nguyên dùng `026-admin-studio-assets.sql`, `027-admin-studio-asset-media.sql`, `028-studio-approved-template-versions.sql` theo thứ tự này. Hai số 023/024 thuộc Danh mục/Khuyến mãi. Bảng nguồn và phiên bản duyệt nằm trong [hướng dẫn triển khai](../../backend/database/migrations/admin-studio-assets-deployment.md). Nếu mã băm khác, dừng trước khi phát hành API.
- API chi tiết sản phẩm chọn phiên bản active, confirmed mới nhất theo mã và thành phần. Photobooth chỉ cho chọn sản phẩm có mẫu khả dụng. Studio kiểm tra mẫu cho thiết kế mới. Thiết kế đã lưu tiếp tục mở bằng ID.
- Sticker hỗ trợ upload và đường dẫn tĩnh trong assets/studio. Trên màn có công cụ đổi nền, Studio cho chọn ảnh toàn cục hoặc đúng sản phẩm. Thiết kế lưu đường dẫn ổn định. Nền ngừng cung cấp có nhãn riêng khi mở lại. Nếu ảnh lỗi, cần thay nền hoặc tải lại trước khi xuất PNG.
- Khung Photobooth là bộ khung tích hợp sẵn. SP4/6/7/8 giữ giới hạn bố cục cố định. Catalog xác định phiên bản template cho phép lưu; canvas dùng các bố cục mà Studio đã hỗ trợ.
- SQL Express QA đã chạy 026 và 027 hai lượt; 028 chuyển tiếp và chạy lại trong transaction rollback. Qua API Customer đã tạo, lưu phiên bản và mở lại thiết kế của cả bảy mẫu SP1–SP7, đối chiếu ID phiên bản và nền trong canvas JSON, sau đó dọn thiết kế thử. Bộ chọn được kiểm tra bằng DOM giả lập.

- SQL Express riêng đã kiểm tra thêm phiên bản mới pending cùng mã. Truy vấn sản phẩm vẫn trả phiên bản confirmed và model lưu từ chối ID pending. Script 028 dừng với 51830 nếu cấu hình bị thay và 51831 nếu thiếu liên kết thành phần SP8. Đã rollback dữ liệu thử.
- Node 24.24.0 đạt 884/884 test, 0 fail, 0 skip, 0 TODO. Ba nhóm SQL dùng cấu hình riêng ngoài repo, tăng timeout kết nối và truy vấn cho môi trường thử sau khi gặp timeout mặc định. Check, build và diff-check đạt. Giữ bước nghiệm thu trực quan và xuất PNG trên trình duyệt cho người dùng.

## 14/12/2026 · Main 2b2acc8 và lịch sử ảnh nền

- Giữ một lần nạp Payment/Shipping sau shell. Lịch sử thanh toán dùng thẻ theo giao diện Admin và nhãn đối soát từ #80. Shipping giữ thông báo lỗi GET sau PATCH. Kiểm tra chuyển panel, hết phiên, thiếu quyền, lỗi mạng, xung đột, chuyển trạng thái đơn và request_id bằng test tự động. Giữ nonce VNPay và CANCEL_REQUEST_PENDING của #82.
- Lưu nền ảnh tra cứu chính xác một asset background đủ điều kiện và kiểm tra mapping theo sản phẩm và thành phần của template. Liên kết nằm trong transaction cùng phiên bản, ảnh nguồn, sticker. Màn Admin sử dụng in_history để chặn thay file. Media của nền lịch sử cần license confirmed và file hợp lệ. SP8 dựng bản xuất từ nền riêng của từng thành phần.
- [Thứ tự triển khai và đối chiếu thiết kế cũ](../../backend/database/migrations/README.md). 025 dành cho địa giới. Studio dùng 026 → 027 → 028. Đã thử script đối chiếu, bổ sung, chạy lại trong transaction trên SQL Express QA. Chưa áp dụng Azure.
- Giới hạn đã rà: lớp chữ lưu font_family theo tên, chưa có ID/version file. Font Admin đổi tên, thay file hoặc ngừng cung cấp có thể làm bản mở lại dùng font thay thế và thay đổi độ rộng chữ. Muốn bảo toàn cần lưu định danh phiên bản font và nạp font lịch sử. Sticker đã có liên kết qua mã hoặc ID. Khung cài sẵn và ảnh nền tĩnh phụ thuộc nội dung file triển khai. Lưu cùng đường dẫn không bảo vệ được khi thay nội dung trực tiếp trong kho tệp.
- Test SQL dùng metadata file QA và rollback. Test media giả lập luồng đọc kho tệp. Konva chạy với DOM, Image và canvas giả lập để đối chiếu lệnh vẽ và chặn xuất khi lỗi. Chưa đối chiếu pixel PNG hoặc object R2 thật trong lượt này.

### 14/12/2026 · Lịch sử font tải lên

- Studio lưu cặp mã tài nguyên và file trong tên font nội bộ. Cùng transaction lưu phiên bản, mỗi font chỉ tạo một liên kết trong `design_version_assets`. Admin có thể đổi tên hoặc tắt font. Muốn thay nội dung file đã dùng, tạo tài nguyên mới.
- Bản nháp cũ chỉ có tên hiển thị không chứng minh được file gốc. Không tự gán theo tên hoặc sửa canvas cũ. Nếu không nhận diện được font, Studio báo lỗi. Cần đối chiếu file gốc trước khi khôi phục các bản này. Font hệ thống và font có sẵn vẫn dùng tên như trước.
- SQL Express riêng đã thử upload TTF qua controller, lưu hai lớp chữ cùng font, chặn thay file, đổi tên và tắt, đọc lại đúng byte, lưu lại thiết kế cũ và chặn dùng cho thiết kế mới. Kho tệp mô phỏng trong bộ nhớ, rollback dữ liệu thử. Không chạy Azure.
- Konva và DOM mô phỏng kiểm tra chờ font, chặn xuất khi lỗi và thử tải lại. Khi nghiệm thu trên trình duyệt, mở lại bản nháp sau khi tắt font, đối chiếu vị trí chữ, thử giới hạn mạng và chặn URL font trước khi tải PNG. Chưa kiểm chứng PNG trực quan hoặc R2 thật.
