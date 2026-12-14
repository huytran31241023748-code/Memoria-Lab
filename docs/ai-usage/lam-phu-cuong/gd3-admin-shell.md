# Khai báo sử dụng AI — Khung Admin GĐ3

- Người phụ trách là Lâm Phú Cường. Công cụ hỗ trợ là ChatGPT/Codex.
- Yêu cầu là thực hiện bước chuẩn hóa khung Admin theo kế hoạch đã thống nhất,
  dựa trên `main` tại `5796999` và phạm vi hiện hành trong Docs.
- AI hỗ trợ đổi mục file sản xuất, chuyển liên kết `#approval` cũ sang `#print`,
  chống khởi tạo lặp, phát sự kiện đổi panel, bổ sung kiểu trạng thái chung,
  hướng dẫn ghép màn và kiểm thử DOM hồi quy.
- Kiểm chứng ngày 11/12/2026 với Node v26.13.1; repo khai báo `engines.node`
  là `24.x`, nên đây là kết quả trên phiên bản ngoài dải hỗ trợ đã khai báo.
  `node ai-development-skills/scripts/verify-installation.cjs` đạt: 15 skill,
  82 checksum upstream và 2 bản native được xác minh. Bộ shell/frontend đạt
  23/23; `npm.cmd run check` đạt (460 tệp JavaScript, 1004 liên kết); build đạt
  (277 tệp công khai); `git diff --check` đạt. Toàn bộ `npm.cmd test`: 382 ca,
  376 đạt, 0 lỗi, 4 bỏ qua, 2 todo. Các skip gồm SQL local/integration chưa có,
  thiếu quyền symlink trên Windows; hai todo giỏ hàng bị chặn do service chưa
  triển khai và thiếu cấu hình SQL, không tính là đạt.
- Đã kiểm tra trình duyệt ở 390/768/1366 px trên `127.0.0.1:3001`, gồm menu,
  focus/Escape, trạng thái panel, `#approval` → `#print` và kiểu nút phụ.
  Không có phiên Admin hợp lệ; API voucher trả 401 nên chưa kiểm chứng nghiệp
  vụ với backend thật. Cổng 3000 trả HTML cũ khớp `D:\Memoria-Lab\admin.html`,
  không phải workspace `D:\Memoria-Lab-studio-fix`; workspace sửa đã được thử
  ở cổng tạm 3001. Backend local phục vụ HTML nguồn, còn build `public/` đã
  chứa HTML cập nhật. Đối chiếu với Figma Admin đang chờ Yến hoàn thành Figma.
- Đã kiểm tra các vị trí Node thông dụng và `D:\Phát triển ứng dụng TMĐT\node.exe`;
  chỉ tìm thấy Node v26.13.1, không có runtime Node 24 khả dụng.
  Không thay đổi cấu hình Node toàn máy.
- Giới hạn nghiệp vụ: Dashboard, tài nguyên, xuất file và các màn chuyên môn
  vẫn đang hoàn thiện; chưa xác minh SQL/R2 thật. Màn payment/shipping PR #47
  cùng các màn chuyên môn được ghép ở bước tích hợp tiếp theo.

## Bổ sung 12/12/2026 — Tinh chỉnh giao diện khung

- Công cụ: Copilot SDK trong VS Code. Theo ảnh giao diện do người dùng cung
  cấp, tinh chỉnh lockup logo, header/sidebar desktop, nền và vùng Dashboard;
  giữ menu mobile, điểm ghép `Yêu cầu liên hệ` và module tài khoản dùng chung.
  Dashboard vẫn là placeholder; không đổi nghiệp vụ Voucher hay Studio.
- Dùng hai logo đã có trong repo: `images/favicon-style-2.png` và
  `images/logo-memoria-header.png`; blob đã đối chiếu khớp `origin/main`
  (`be34e854376a64655d203386bae8293d43d3357e`), không thêm tài nguyên mới.
- Đã kiểm chứng với Node v26.13.1 (ngoài `engines.node: 24.x`): bộ test liên
  quan 44/44 đạt; `npm.cmd test` 397 ca (391 đạt, 0 lỗi, 4 bỏ qua, 2 todo);
  `npm.cmd run check` đạt (462 tệp JavaScript, 1010 liên kết);
  `npm.cmd run build` đạt (278 tệp); `git diff --check` và
  `git diff --cached --check` đạt. Hai todo cart
  chưa thể xác nhận vì service chưa triển khai/SQL chưa cấu hình; không tính
  là đạt.
- `node ai-development-skills/scripts/verify-installation.cjs` đạt: 15 skills,
  upstream hashes và 2 native discovery copies được xác minh.
- Browser `http://127.0.0.1:3001/admin.html?visual=final20261212#dashboard` xác nhận
  worktree `D:\Memoria-Lab-studio-fix`; tại 1138×865 (cùng viewport ảnh mẫu),
  1366×900 và 768×900 sidebar 220px/header 64px, không tràn ngang. Chụp desktop
  so sánh 1138×865 và mobile 390×844 khi menu đóng/mở. Mobile mở menu dưới
  header, Escape đóng và trả focus; đổi breakpoint về desktop khôi phục sidebar.
- API phiên trả 401 nên tên/avatar thật chưa hiển thị; browser dùng fallback
  `Tài khoản`/avatar mặc định. Unit test mock xác nhận hợp đồng
  `auth/me`/`auth/avatar`, không đại diện phiên Admin thật; chưa thử Voucher
  bằng phiên Admin hợp lệ. Figma Admin vẫn chờ Yến; so sánh lần này dựa trên ảnh
  tham chiếu trực tiếp, chưa có đối chiếu Figma.
- Cổng 3001 (PID 12868; `node --env-file-if-exists=.env src/server.js`) phục
  vụ worktree sửa; cổng 3000 là checkout `D:\Memoria-Lab`. Dashboard nghiệp vụ,
  tài nguyên Studio và file
  sản xuất thuộc bước tiếp theo. Đã stage riêng 13 file khung Admin; các file
  verify bước 2 vẫn unstaged/untracked. Không commit/push.

## Bổ sung 12/12/2026 — Đưa thương hiệu lên header, tách nhóm liên hệ

- Công cụ: Copilot SDK trong VS Code. Di chuyển lockup khỏi sidebar thành vùng
  thương hiệu trong header trắng toàn chiều ngang; desktop giữ cột 220px và
  header 64px. Mobile chỉ hiện logo M, nút menu và tài khoản cùng một hàng;
  menu không còn hàng logo. Sắp lại sidebar theo hình 3 và chuyển mục liên hệ
  sang nhóm `Chăm sóc khách hàng`, giữ nguyên hash/container và nghiệp vụ.
- Test hồi quy mới đạt 45/45 (0 lỗi/skip/todo); `npm.cmd test`: 398 ca,
  392 đạt, 0 lỗi, 4 bỏ qua, 2 todo, exit 0. Bốn skip là kiểm tra SQL
  local/integration chưa có môi trường và quyền symlink Windows; hai todo
  cart chưa triển khai. `npm.cmd run check` đạt (462 tệp JS, 1010 liên kết),
  `npm.cmd run build` đạt (278 tệp). Node v26.13.1 chạy ngoài
  `engines.node: 24.x`; `git diff --check` và staged check đều đạt.
- Browser trên `http://127.0.0.1:3001/admin.html?layout=header-20261212#dashboard`:
  kiểm tra 390×844, 768×900 và 1366×900, không tràn ngang. Logo/nút/avatar
  mobile căn cùng đường giữa dọc; đóng/mở menu đều giữ logo và tài khoản.
  Đã chụp desktop 1366×900, mobile 390×844 đóng và mở menu. Test trực tiếp
  xác nhận Escape/focus, chọn mục, desktop giữ sidebar và `#approval` → `#print`.
- API `auth/me` trả 401, nên tên/avatar thật chưa kiểm chứng; đang dùng fallback.
  Figma Admin vẫn chờ Yến; ảnh người dùng là căn cứ so sánh. Không có phiên Admin
  hợp lệ để thử Voucher. Verify bước 2 tiếp tục unstaged/untracked; không
  commit/push.

## Bổ sung 12/12/2026 — Thương hiệu tĩnh và kiểm kê trước commit

- Thay anchor thương hiệu bằng `div[role="img"]` có nhãn truy cập; không có URL,
  handler click, cursor pointer hay tab stop. Test xác nhận click không đổi URL,
  Tab bỏ qua logo, còn account link chứa avatar/tên và trỏ `account.html`.
- Sau sửa: test liên quan 45/45 đạt; `npm.cmd run check` đạt (462 tệp JS,
  1010 liên kết), `npm.cmd run build` đạt (278 file). Node v26.13.1 ngoài
  `engines.node: 24.x`; `git diff --check` và staged check đạt. Không chạy full
  suite lần nữa vì thay đổi chỉ là markup/CSS Admin; full suite gần nhất trước
  lượt này: 398 ca, 392 đạt, 0 lỗi, 4 bỏ qua, 2 todo, exit 0.
- Browser `http://127.0.0.1:3001/admin.html?brand=static-20261212#dashboard`:
  kiểm tra/chụp desktop 1366×900 và mobile 390×844 đóng/mở menu. Logo luôn hiện,
  mobile chỉ thấy mark M; nút/avatar cùng hàng. API vẫn 401 nên profile thật chưa
  thử.
- Các thay đổi đã có trong shared `js/account/header.js` và
  `js/account/avatar.js` là cần thiết để Admin dùng cùng `auth/me`/`auth/avatar`
  thay vì nhân đôi API. Cờ `data-account-always-visible` chỉ có trên Admin; các
  trang khác giữ nhánh render cũ. Avatar editor/upload hiện hữu không bị thay.
  Hai module cùng test tài khoản liên quan vẫn trong commit set Admin; không có
  thay đổi mới ở chúng trong lượt logo tĩnh.
- `git fetch origin` thành công: `origin/main` hiện là
  `066a3d302f90e978bf18cdd27d5f3954302fe7d1`, branch sau 194 commit, ahead 0.
  Main cùng sửa `admin.html`/`css/admin.css`, thêm panel `#contacts`; cần hòa giải
  với `#contact-requests` khi tích hợp. Không merge/push.

## Tích hợp khung Admin và màn liên hệ từ main — 12/12/2026

- Hòa giải `admin.html`/`css/admin.css`: giữ layout header/sidebar, logo tĩnh,
  breakpoint/menu mobile và quy tắc `.admin-state` từ khung; nhận lại panel,
  các selector `data-contact-*` và quy tắc `.admin-contact-*` của Huy. Bỏ menu
  liên hệ trùng ở nhóm Tổng quan và panel placeholder cũ.
- Đặt một mục `Yêu cầu liên hệ` ở nhóm Chăm sóc khách hàng. Dùng contract main
  `#contacts`, `data-admin-link="contacts"`, `data-admin-panel="contacts"`,
  `#admin-contacts-content` và `js/admin/contacts.js`; ánh xạ hash cũ
  `#contact-requests` về `#contacts` trong shell. Không đổi API/backend nghiệp vụ.
- Xác minh: test Admin/account/frontend/contact 51/51 đạt; `npm.cmd test` 484
  ca (478 pass, 0 fail, 4 skip, 2 todo); project check đạt (490 JS, 1010 liên
  kết); build đạt (291 tệp công khai). Skip gồm SQL chưa cấu hình và quyền
  symlink Windows; todo là hai ca cart bị chặn do service chưa triển khai.
  Node v26.13.1, trong khi engines khai báo 24.x.
- Browser trên `http://127.0.0.1:3001/admin.html?merge=834854c#dashboard`:
  390×844, 768×900, 1366×900; không tràn ngang, mobile toggle hoạt động, 768/1366
  luôn hiện sidebar. `#contact-requests` được chuẩn hóa sang `#contacts`, panel
  hoạt động và chỉ một panel visible. API trả 401 do không có phiên Admin; không
  có dữ liệu phiên hoặc SQL thật được kiểm tra. Không commit/push.
- Duyệt nhãn sidebar: đổi Khuyến mãi trong nhóm Bán hàng thành Voucher; giữ #vouchers/data-admin-link, breadcrumb tự lấy nhãn mới; không đổi Sản phẩm khuyến mãi. Đồng bộ worktree thử3117, cập nhật kỳ vọng test shell.
- Duyệt điều hướng mới thay yêu cầu breadcrumb trước đó: bỏ breadcrumb ở toàn bộ màn Admin, gồm danh sách/xem/sửa sản phẩm; bỏ tham chiếu và CSS crumb không còn dùng. Màu chữ6nhóm menu đổi thành#9e365d, đúng màu chữ badge Voucher Đang hoạt động.37test shell/sản phẩm/Voucher đạt; Chrome1440/1024/390 xác nhận0breadcrumb,6nhóm trùng màu badge, không tràn ngang. Giữ URL/sidebar order và các chức năng cũ; đồng bộ3117, không stage/commit/push.


Chuẩn bị commit sạch 13/12/2026: Codex đối chiếu từng file/hunk, giữ UI cuối, tách mã PR còn mở và delta phụ thuộc, chọn lại bằng chứng tích hợp 3119. Kiểm tra Node24 và HTTP/SQL/R2 QA được phân biệt với bản sạch còn thiếu API. Chi tiết tại docs/ban-giao/gd3-admin-integration-ready.md; chưa stage/commit/push.

### Cập nhật tên và icon sidebar theo ảnh tham chiếu

Codex đổi Sản phẩm khuyến mãi thành Khuyến mãi và chuyển lên trước Voucher trong Bán hàng; nhóm Danh mục sản phẩm thành Danh mục; trang Danh mục thành Danh mục sản phẩm. Vẽ lại icon SVG inline theo ảnh, giữ URL và trạng thái chưa hoàn thành. Kiểm chứng Node 24: 40/40 test shell/frontend và git diff --check đạt; chưa commit/push.

Codex hỗ trợ bổ sung hiệu ứng sidebar, Dashboard và các điều khiển Admin. Kiểm tra bằng test frontend trên DOM giả lập; phần cảm nhận chuyển động, focus và bố cục theo kích thước màn hình dành cho kiểm tra trực tiếp.

Chuẩn bị PR69: Codex đối chiếu3worktree/index, commit Dashboard local, hòa giải main#67/#77 theo từngfile trên nhánh thật; giữ#76/#78 ở bản thử. HTTP QA3144 xác minh Users/Reviews/Dashboard/Danh mục, ảnh200; fixture phục hồi. Test SQL opt-in schema bị ELOGIN, không thay quyền. Kiểm tra cuối và giới hạn ghi tại bàn giao; người dùng tự nghiệm thu và push.

Theo yêu cầu tự commit/push: Codex kiểm kê3worktree/index, xác nhận13đối chiếu source khớp nhánh thật, lưu patch Orders/Promotions mới nhất ngoài repo. HTTP3144 QA đạt,3test SQL transaction nguồn/sticker/rollback trên DBIntegration riêng đạt bằng harness test riêng, không thay validation ứng dụng. Chỉ sửa bàn giao, không tạo thêm commit/stage/push. Phụ thuộc#76/#78 và license/migration vẫn ghi rõ; người dùng tự nghiệm thu UI.

Sau pushda66204, main merge#78 thànha4d9e3a tạo4conflict mới. Codex nhận main bằng--no-commit/--no-ff, hòa giải4file và stage đúng conflictresolved; ghép CSS/module/test#69 Khuyến mãi đã nghiệm thu. Không commit/push.92test liên quan đạt; kiểm tra cuối ghi ở bàn giao. #76 còn chờ, không nhập backend thử.

Hoàn tất nốiAdmin sau#76merge: Codex nhậnmaince27d0a khôngcommit, giữroutes#49/#67/#77/#78 và đưaUIOrders từ3143 theoAPIrequest_id/approve/reject/SP7ready chínhthức.23testAPI/14testOrdersUI và1SQLQRriêngđạt; HTTPQA chuyểnđơn/hủy/từchối/quyền/giákhuyếnmãi đãthử, fixturetựđộngrestore.2đơnmanual đểlạicó snapshotchongườidùngtest; SP7positiveHTTP làmetadatafixture, chưaghi/downloadR2mới. Khôngcommit/push/Azure; kếtquảfulltestghiởbàngiao.

Rà mục còn lại: Codex dùng systematic-debugging xác định2TODOcart lỗi thời và thay testworkflow đúngquytắc draftgiỏ/readinesscheckout;71testliênquanpass. CatalogSQLopt-in riêng trênDBQApass. KhôngđổiAPI nghiệpvụ, khôngépconfirml icense/đổi sốmigration chung, chưacodeAPIretry thủcông; phươngán vàđầuvàocònchờ ghi ởbàngiao. Khôngcommit/push.

Theo xác nhận mới, người dùng duyệt license7mẫu: Codex ghi quyếtđịnh/đối chiếu QA7confirmed/1phiênbản lịch sửpending, khôngghiAzure. Tạo SQLExpressDBTestriêng từbaseline chínhthức đểchạy18caseSQL migration thật; sửa fixtureXACT_ABORT, khôngđổiCHECKứngdụng. Ca Windowsjunction thay skipfilesymlinkEPERM,3deploymenttestpass. Retrymanual được phânbiệt vớiqueueautocó5lượt và điều kiện triểnkhaiworker; khôngtựbậtworkerR2QA. Khôngcommit/push.

Kếtquảchốt: fullnpmtest cóSQLQA882pass/0fail/0skip/0TODO;check/build/diffcheckđạt. BaSQLopt-in chỉcấpenvtheofilequa preloaderngoàirepo; npmtestmặcđịnhkhôngenvvẫnskipSQLcóchủđích. KhôngclaimretrybackgroundđãchạyVercel,khôngghiR2/Azure.8filechưastage/commit.

- Codex hỗ trợ xử lý review Studio, tách số migration, lọc mẫu theo license, sửa URL sticker và luồng chọn/lưu/mở nền. Đã thử bảy mẫu hiện hành bằng API Customer và SQL Express local. Bộ chọn được kiểm tra bằng DOM giả lập.

- 14/12/2026 · Codex hỗ trợ hòa giải Payment/Shipping với main, liên kết nền theo phiên bản Studio, sửa nền từng thành phần SP8 và chuẩn bị SQL đối chiếu lịch sử. Kiểm tra SQL Express riêng có rollback, DOM và kho tệp mô phỏng. Chưa chạy Azure hay nghiệm thu PNG trực quan.
- Codex đồng bộ số migration Studio 026–028 và tham chiếu sau khi main dùng 025 cho địa giới. Đã đối chiếu nội dung SQL ngoài dòng chú thích đầu file.

- 14/12/2026 · Codex hỗ trợ lưu tham chiếu font tải lên, kiểm tra file lịch sử và chờ font trước khi dựng chữ, xuất PNG. Đã kiểm tra SQL Express riêng với file TTF, mô phỏng kho tệp và lỗi tải font. Chưa kiểm tra R2 hoặc ảnh xuất trên trình duyệt thật.


### Menu khi cuộn trang trên iPad và desktop

Codex hỗ trợ sửa CSS theo yêu cầu giữ menu quản trị trong tầm nhìn từ 768 px. Đã đo vị trí header và menu bằng Edge headless trên HTML/CSS Admin với nội dung giả lập đủ dài để cuộn. Ca QA-GD3-ADMIN-MENU-SCROLL ghi kích thước và kết quả. Chưa thử trên Safari iPad thật.


### Liên kết chuyển tới nội dung chính — 14/12/2026

Theo yêu cầu Huy sau review PR #93, ChatGPT bổ sung z-index cho skip link khi focus để nằm trên header desktop (2) và mobile (46). Giữ nguyên điều hướng, trạng thái menu và breakpoint. Kiểm tra bằng đọc CSS và bộ test Admin shell; chưa xác nhận hiển thị trên trình duyệt/Safari iPad thật trong lượt bổ sung này.
