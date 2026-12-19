# Khai báo sử dụng AI - Giai đoạn 2 (Module Studio)

- **Thành viên thực hiện:** Vương Thị Anh (Vanh)
- **Nhánh làm việc:** `feature/product-customization` ở lượt đầu; các lượt Studio tiếp theo được ghi nhận trên `feature/studio-konva`.
- **Công cụ AI sử dụng:** GitHub Copilot (Agent Mode)

## 1. Mục đích và phạm vi sử dụng AI
- **Đồng bộ cấu trúc lưu trữ Studio theo từ điển dữ liệu:** Hỗ trợ rà soát và chuẩn hóa migration, seed và API persistence (`/api/designs`) sang đúng schema chuẩn (`combo_groups`, `designs`, `design_versions`, `design_id`, `version_id`, `version_no`, `canvas_config_json`, `preview_file_id`, `print_file_id`) gắn với người sở hữu và lịch sử phiên bản.
- **Chuẩn hóa cấu trúc JSON canvas & giới hạn tích hợp:** Hỗ trợ đối chiếu schema `canvas_config_json` (`source_images`, `image_transforms`, `text_layers`, `sticker_layers`, `background`, `locked_zones`, `qr_zone`), xử lý ràng buộc `template_id` (`NOT NULL`) và trạng thái tích hợp với module `files` (trả `501 NOT_IMPLEMENTED` khi gắn `file_id` khác `NULL` trước khi `files` hỗ trợ kiểm tra quyền sở hữu).
- **Kiểm thử & cập nhật danh mục API:** Hỗ trợ viết unit test (`backend/tests/designs-persistence.test.js`) và cập nhật trường đầu vào, đầu ra, mã lỗi của `/api/designs` trong `docs/api/README.md`.

## 2. Tự kiểm tra, chỉnh sửa và chịu trách nhiệm
- Tôi đối chiếu migration, seed, API và kiểm thử với từ điển dữ liệu cùng hợp đồng của `templates` và `files`; loại bỏ các tên bảng/cột cũ (`design_combos`, `canvas_json`, `preview_url`, `png_url`) và không tạo fixture giả vượt ranh giới module.
- Tôi trực tiếp rà đầu vào, đầu ra, quyền sở hữu và trạng thái file trước khi bàn giao. Các kết quả ở từng lượt bên dưới chỉ áp dụng cho môi trường và ca kiểm tra đã ghi; phần chưa thử với SQL Server, Azure, R2 hoặc trình duyệt thật được nêu riêng.
- Bằng chứng ở lượt đầu: `node --test backend/tests/designs-persistence.test.js` đạt 7/7, `npm test` đạt 193/193, `npm run build` và `git diff --check` đạt.

## Cập nhật khi hợp nhất Uploads và Studio

- **Yêu cầu:** giải quyết merge PR #23/#25 trên nhánh `feature/studio-konva`, giữ auth/session của Quang, upload/private storage của Yến và persistence Studio.
- **AI hỗ trợ:** hợp nhất nội dung API/migration docs; điều chỉnh Studio gọi `files.findOwnedFile` theo hợp đồng `purposes`/`statuses` của Uploads; xác minh ảnh nguồn, preview và print phải thuộc user hiện tại, đúng purpose và ở trạng thái `ready`.
- **Tệp Vanh sửa trong lượt này:** `backend/src/services/designs/persistence.service.js`, `backend/tests/designs-persistence.test.js`, `backend/database/migrations/README.md`, `docs/api/README.md`, `docs/architecture/modules/designs.md`, `docs/database/tu-dien-du-lieu.md`, `backend/.env.example`. Code/schema upload của Yến được giữ nguyên.
- **Kiểm tra:** `npm test` PASS (199 đạt, 1 bỏ qua vì chưa cấu hình SQL Server local thử nghiệm); `node --test backend/tests/designs-persistence.test.js` PASS 8/8; `npm run build` PASS (173 file); `npm run check` PASS (416 JS, 928 liên kết); `git diff --check` PASS.
- **Giới hạn:** không chạy migration trên SQL Server/Azure, không cấu hình R2 thật; upload cần session, migration Files và cấu hình R2. Không push hoặc áp dụng SQL vào database.

## Triển khai trang Studio Konva

- **Yêu cầu:** xây trang `studio.html` theo luồng 4 bước; dùng Konva cho chỉnh sửa ảnh/chữ/lớp; nối session, upload ảnh nguồn và API persistence hiện có.
- **AI hỗ trợ:** đọc hợp đồng `/api/auth/me`, `/api/uploads` (POST → PUT presigned URL → complete) và `/api/designs` (GET/POST/PUT); tạo giao diện, Konva Stage/Transformer, cấu hình `canvas_config_json`, undo/redo, thao tác nền/chữ/lớp, xuất PNG 300 ppi và test tích hợp hợp đồng.
- **Tệp tạo/sửa:** `studio.html`, `css/studio.css`, `js/pages/studio.js`, `js/studio/{page,canvas,state,images,text,background,layers,history,persistence,export,preview,qr,combo,index}.js`, `js/vendor/konva.min.js`, `js/vendor/KONVA-LICENSE.txt`, `package.json`, `package-lock.json`, `scripts/build-public.js`, `backend/tests/studio-page.test.js`, `backend/tests/deployment.test.js`, `docs/architecture/file-map.md`, `docs/architecture/modules/designs.md`, `docs/kiem-thu/ket-qua.csv`.
- **Kiểm tra:** `cd backend && npm test` PASS (207 đạt, 0 lỗi, 1 test schema Uploads bỏ qua vì chưa bật xác nhận SQL local); `npm run build` PASS (178 file); `npm run check` PASS (419 tệp JavaScript, 943 liên kết); `git diff --check` PASS.
- **Giới hạn đã xác minh:** chưa chạy trình duyệt thật, SQL Server/Azure, R2 hoặc in thử. Upload hiện chỉ hỗ trợ `purpose=source`; preview/print ID giữ `null`, PNG chỉ tải về máy và chưa thể thêm giỏ/gửi sản xuất. Chưa có danh mục sticker được cấp quyền nên sticker bị khóa; không dùng asset ID giả. `TPL-CD-01` đang ghi 10x15 trong tài liệu template trong khi SP5 là A5; Studio cảnh báo và chặn xuất để in khi khổ API trả về không khớp. Mẫu/template active, quyền R2 và migration Files cần được chủ module xác nhận trước kiểm thử tích hợp.

## Tối giản màn hình Studio và sửa trạng thái khởi tạo (2026-12-09)

- **Yêu cầu:** chỉ giữ một mẫu Photostrip 1×3; hiển thị canvas trước khi kiểm tra phiên/tải thiết kế, hỗ trợ chỉnh sửa cục bộ, ảnh xem trước, 8 biểu tượng, quản lý lớp, lưu API có trạng thái rõ và xuất PNG.
- **AI hỗ trợ:** sắp xếp lại khởi tạo để Konva dựng mẫu mặc định trước yêu cầu mạng; bổ sung ảnh xem trước bằng object URL, fallback placeholder khi ảnh riêng tư chưa tải được, sửa chữ đang chọn trực tiếp, biểu tượng Konva kéo/xoay/xóa, snapshot undo/redo và thao tác export; bỏ chọn nhiều sản phẩm và nút checkout khỏi màn hình này.
- **Tệp cập nhật:** `studio.html`, `css/studio.css`, `js/studio/page.js`, `js/studio/canvas.js`, `js/studio/layers.js`, `js/studio/stickers.js`, `js/studio/export.js`, `backend/tests/studio-page.test.js`, `docs/architecture/modules/designs.md`, `docs/kiem-thu/ket-qua.csv`.
- **Kiểm tra:** `node --test backend/tests/studio-page.test.js` PASS 10/10; `cd backend && npm test` PASS 209, 0 lỗi, 1 test SQL local skipped do không bật xác nhận DB; `npm run build` PASS (178 file); `npm run check` và `git diff --check` PASS.
- **Giới hạn:** không có kiểm thử trình duyệt thật trong lượt này nên thời gian khởi tạo <200 ms chưa được đo. Chưa kiểm thử SQL Server/Azure, R2 hoặc API thật. Ảnh cục bộ chỉ lưu trong phiên làm việc cho tới khi upload thành công; các biểu tượng được lưu thành glyph trong `text_layers` để không tạo `asset_id` giả khi `/api/assets` chưa triển khai.

## Sửa viewport, clip slot và xuất PNG (2026-12-09)

- **Yêu cầu:** xử lý Stage tràn viewport, ảnh tràn slot, cache filter mờ, pattern nền không rõ và lỗi tải PNG.
- **AI hỗ trợ:** fit Stage cao 520 px; clip từng slot bằng Konva Group; cache filter theo pixel ratio tối thiểu 2; vẽ tile nền lặp có nền màu; đặt CORS cho ảnh, tạm ẩn/khôi phục Transformer và guides khi export, tạo blob PNG đúng khổ sản phẩm rồi tải xuống.
- **Tệp cập nhật:** `js/studio/canvas.js`, `js/studio/export.js`, `js/studio/page.js`, `css/studio.css`, `backend/tests/studio-page.test.js`, `docs/ai-usage/vuong-thi-anh/gd2-studio.md`, `docs/kiem-thu/ket-qua.csv`.
- **Kiểm tra:** `node --test backend/tests/studio-page.test.js` PASS 13/13; `npm run build` PASS (178 file); `cd backend && npm test` PASS 212, 0 lỗi, 1 SQL local test skipped; `npm run check`, cú pháp JS và `git diff --check` PASS.
- **Giới hạn:** không có browser thật để đo bố cục/render trực quan hoặc kiểm tra CORS của storage thật. Export yêu cầu pixel ratio tối thiểu 2 và giữ độ phân giải đầu ra theo khổ sản phẩm; không khẳng định đã thử tải trên thiết bị thật.

## Bỏ hoa văn nền và cố định slot ảnh (2026-12-09)

- **Yêu cầu:** chỉ giữ chọn màu nền; khóa vị trí slot và cho phép pan/scale ảnh bên trong vùng cắt.
- **AI hỗ trợ:** xóa dropdown và trạng thái pattern; tạo slot group với clip và backing cố định; ảnh nguồn được cover giữa slot, kéo bị clamp để không lộ khe, scale không nhỏ hơn khung; cập nhật cấu hình transform cho lần mở lại.
- **Tệp cập nhật:** `studio.html`, `js/studio/canvas.js`, `js/studio/state.js`, `js/studio/background.js`, `js/studio/page.js`, `backend/tests/studio-page.test.js`, `docs/ai-usage/vuong-thi-anh/gd2-studio.md`, `docs/kiem-thu/ket-qua.csv`.
- **Kiểm tra:** `node --test backend/tests/studio-page.test.js` PASS 14/14; `npm run build` PASS (178 file); `cd backend && npm test` PASS (213 đạt, 0 lỗi, 1 SQL local test skipped); `npm run check` và `git diff --check` PASS.
- **Giới hạn:** xác minh bằng unit test/build, chưa có trình duyệt để kiểm tra thao tác kéo/scale trực quan. Test SQL local bị skip vì chưa cấu hình xác nhận DB.

## Sticker SVG, phong cách khung và danh sách thiết kế đã lưu

- **Yêu cầu:** thêm 24 sticker nhiều màu, bốn phong cách khung, trạng thái đăng nhập, tải ảnh, lưu và mở thiết kế đã lưu.
- **AI hỗ trợ:** tạo catalog SVG data URI nội bộ; vẽ frame decor trên Konva Layer không nhận tương tác; tái dựng sticker từ marker ngắn trong `text_layers`; nối `/api/uploads` theo giao thức presigned PUT/complete thực tế; thêm `GET /api/designs` liệt kê thiết kế có phiên bản hợp lệ, lọc theo `req.user.id`; thêm dropdown đăng nhập, danh sách và mở lại thiết kế.
- **Tệp cập nhật:** `studio.html`, `css/studio.css`, `js/studio/{page,canvas,layers,persistence,state,sticker-catalog}.js`, `backend/src/{routes/designs.routes.js,controllers/designs/persistence.controller.js,services/designs/persistence.service.js,models/designs/design.model.js}`, `backend/tests/{studio-page.test.js,designs-persistence.test.js}`, `docs/api/README.md`, `docs/architecture/{file-map.md,modules/designs.md}`, `docs/kiem-thu/ket-qua.csv`.
- **Kiểm tra:** `node --test backend/tests/studio-page.test.js backend/tests/designs-persistence.test.js` PASS 25/25; `npm test` PASS 216, 0 lỗi, 1 test SQL local bị skip; `npm run build` PASS (179 file); `npm run check` PASS (420 tệp JavaScript, 945 liên kết); `git diff --check` PASS.
- **Giới hạn/đối chiếu hợp đồng:** repository không có `POST /api/files`; dùng đúng `/api/uploads` hai pha đã có, hiện chỉ hỗ trợ `purpose=source`. `/api/assets` chưa cấp ID asset, vì vậy sticker lưu marker `[[sticker:<id>]]` trong `text_layers` thay vì giả `asset_id`; Studio nhận diện marker khi mở lại. Chưa upload PNG preview/print, chưa gán `preview_file_id`/`print_file_id`; chưa kiểm thử API, SQL Server, R2 hoặc browser thật.

## Kiểm tra tích hợp SQL Server thật (2026-12-09)

- **Yêu cầu:** kiểm tra schema/dữ liệu và thử lưu/đọc sản phẩm đơn, SP8 combo cùng các ca lỗi trên cấu hình hiện tại; không chạy lại baseline SQL trên Azure dùng chung.
- **AI hỗ trợ:** truy vấn read-only metadata/dữ liệu `MemoriaLab_Dev`, kiểm tra API HTTP qua backend, ghi trạng thái và điều kiện chặn vào hồ sơ kiểm thử/API.
- **Kiểm chứng:** chín bảng Studio/phụ thuộc tồn tại; product 1 và 8 active; SP8 có hai component. `GET` thiếu phiên trả 401; GET/PUT tài nguyên vắng mặt trả 404 trong harness; test hồi quy `node --test backend/tests/designs-persistence.test.js` đạt 10/10.
- **Giới hạn:** DB chung hiện không có users, templates, template_products hoặc files; `.env` không có cấu hình R2. Upload trả 503, export trả 501. Không tạo fixture, file giả hoặc ghi nghiệp vụ; không có payload thành công hay ID thiết kế/phiên bản/file mới. Không thể thử quyền sửa thiết kế của user khác nếu chưa có account/design hợp lệ. Hợp đồng combo còn thiếu `component_no` và chưa đảm bảo đúng hai thành phần; chi tiết ở `docs/kiem-thu/ket-qua.csv` và mục Designs của API docs.

## Hoàn thiện lưu nháp và xuất bản Cart-ready (2026-12-10)

- **Yêu cầu:** tách lưu draft khỏi gắn preview/PNG in; chụp snapshot đồng bộ trước upload; kiểm tra quyền sở hữu, metadata file và tính bất biến của version đã tham chiếu đơn hàng; chỉ cho chủ thiết kế đọc asset riêng tư.
- **AI hỗ trợ:** triển khai luồng snapshot → lưu draft → upload/complete Files → xác minh và gắn cặp file trong API export; promote object staging sang key cuối trước khi đọc/xác minh; thêm kiểm tra 300 ppi cho PNG in, export dimensions, order references và regression tests. Cập nhật hợp đồng API/kiến trúc.
- **Tệp cập nhật:** `js/studio/{page,canvas,export,images,persistence,index}.js`, `studio.html`, các service/model/validator Designs và Uploads, `backend/tests/{designs-export,designs-persistence,uploads,studio-page}.test.js`, `docs/api/README.md`, `docs/architecture/{file-map.md,modules/designs.md,modules/uploads.md}`.
- **Kiểm chứng local:** `node --test backend/tests/uploads.test.js` đạt 6/6; `npm test` đạt 222/223, 0 lỗi, 1 test SQL local skipped; `npm run check` đạt (417 JavaScript, 935 liên kết); `npm run build` tạo 181 file; `git diff --check` đạt. Bằng chứng chi tiết ở `docs/kiem-thu/ket-qua.csv`.
- **Giới hạn:** chưa chạy SQL Server/Azure, R2 hoặc browser thật; chưa xác minh quyền CopyObject trên R2. Nếu upload lỗi, version vẫn draft với hai file ID null và UI báo lỗi; file hoàn tất chưa tự thêm giỏ hay duyệt sản xuất. Chưa quyết định dọn staging/orphan/unreferenced vì Q07 còn mở. Working tree chưa commit.

## Mở rộng Studio cho SP1, SP2, SP3 và SP5 (2026-12-10)

- **Yêu cầu:** nhận sản phẩm từ query hoặc thiết kế đã lưu; áp dụng đúng template/khổ/số khung; chặn mã ngoài phạm vi và bảo vệ thay đổi canvas chưa lưu khi đổi sản phẩm/mở thiết kế khác.
- **AI hỗ trợ:** cập nhật cấu hình sản phẩm Studio theo danh mục chung, chọn sản phẩm trên giao diện, khởi tạo canvas theo khổ, xác thực dữ liệu thiết kế trước khi nạp, đổi canvas khi sản phẩm khác và xác nhận bỏ thay đổi chưa lưu.
- **Tệp cập nhật:** `js/studio/{page,state,persistence,index}.js`, `studio.html`, `backend/tests/studio-page.test.js`, `docs/api/README.md`, `docs/architecture/{file-map.md,modules/designs.md}`, `docs/kiem-thu/ket-qua.csv`.
- **Kiểm chứng:** `node --test backend/tests/studio-page.test.js` đạt 19/19; `npm test` đạt 223/224, 0 lỗi, 1 test SQL local skipped; `npm run check` đạt (417 JavaScript, 935 liên kết); `npm run build` tạo 181 file; `git diff --check` đạt.
- **Giới hạn:** chưa chạy browser thật nên chưa nghiệm thu thao tác Konva trực quan; chưa chạy SQL Server/Azure/R2. Test xác minh cấu hình/template/khổ/số khung, từ chối sản phẩm ngoài phạm vi và dữ liệu thiết kế lệch bố cục; chưa kiểm thử tương tác UI qua browser. Working tree chưa commit.

## Bằng chứng lịch sử cho phần việc GD2

- Các commit do tôi tạo ghi nhận quá trình từ lưu thiết kế/phiên bản (`34a9a80`), triển khai Studio Konva và mở/lưu canvas (`131c343`), tới xuất file, quyền truy cập và hỗ trợ SP1/SP2/SP3/SP5 (`3ef231f`). Cập nhật kiểm tra SQL/API được ghi ở `a06d70d`; các chi tiết kiểm thử theo từng lượt nằm trong những mục phía trên và `docs/kiem-thu/ket-qua.csv`.
- Công cụ trong khai báo ban đầu là GitHub Copilot (Agent Mode). Commit `3ef231f` ghi nhận Copilot là đồng tác giả. Tôi rà lại hợp đồng và kết quả kiểm thử trước khi nhận các thay đổi; AI không thay thế trách nhiệm của tôi với schema, quyền sở hữu hay kết quả tích hợp.

## Bổ sung chú thích tiếng Việt cho mã nguồn thuộc GD2 (2026-12-18–19)

- **Công cụ:** Codex hỗ trợ đọc file, đề xuất và thêm chú thích; tôi yêu cầu chỉ thêm/sửa comment, đối chiếu diff và giữ nguyên code.
- **Phân loại theo lịch sử tính năng:**
  - HTML: `prototypes/studio/index.html` thuộc prototype Studio; `studio.html` được đánh dấu dùng chung với GD3 vì trang này trở thành một bước trong luồng Sáng tạo.
  - CSS: `css/studio.css` và các module canvas nền tảng dùng chung; hai file `studio-flow.css` và `studio-select.css` thuộc luồng GD3.
  - JavaScript GD2: `js/studio/export.js`, `history.js`, `layers.js` và `text.js`. `background.js`, `combo.js`, `images.js`, `page.js`, `preview.js`, `qr.js`, `state.js` và `stickers.js` có lịch sử ở GD2 nhưng được mở rộng/tái sử dụng ở GD3 nên ghi là dùng chung. `catalog.js`, `flow-effects.js`, `fonts.js`, `frame-options.js`, `media-url.js`, `template-api.js`, `js/pages/studio-preview.js` và `js/photobooth.js` được xếp GD3 theo lịch sử tích hợp.
  - Backend GD2: bốn controller Designs, `design.model.js`, `designs.routes.js`, hai service export/persistence, `export.validator.js`, cùng các test `designs-export.test.js`, `designs-persistence.test.js` và `studio-prototype.test.js`. `studio-page.test.js` dùng chung; `designs-version-links.test.js`, hai test tích hợp version/background local, `studio-preview-cart.test.js` và `studio-scope.test.js` được xếp GD3 theo lịch sử tạo và nội dung.
  - Trong nhóm rà comment F, `backend/database/migrations/designs-schema.sql` được xếp GD2 vì schema thiết kế có từ commit `34a9a80`. `js/studio/canvas.js` là file dùng chung; comment ở hàng đợi render nằm cạnh phần xử lý canvas được mở rộng sau đó.
- Những file được ghi là dùng chung không được tính toàn bộ vào riêng GD2; khai báo GD3 mô tả phần luồng sau này.
- **Tự kiểm tra:** tôi đọc toàn bộ file theo từng nhóm, rà từng diff để xác nhận chỉ có comment mới hoặc nội dung comment được hiệu chỉnh, rồi chạy `git diff --check`. Không chạy test chức năng trong đợt chỉ bổ sung chú thích.
- **Bằng chứng:** HTML `ce5f567` (81 comment/5 file); CSS `4e476cc` (50/3); JavaScript `a9bbe75` (124/20); Backend `c8f0f83` (34/16); rà comment tiếng Anh `d6b0669` (2 comment dịch, 1 comment sửa cho đúng hành vi). Các commit nhóm B–F có cả file dùng chung/GD3; phạm vi GD2 được phân theo chức năng của file, không gán toàn bộ commit vào GD2.
