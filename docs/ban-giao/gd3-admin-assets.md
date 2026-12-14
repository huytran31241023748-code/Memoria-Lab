# Bàn giao GĐ3 — Quản lý tài nguyên Studio (Lâm Phú Cường)

## Kết quả hiện hành — R2 đã kết nối và người dùng xác nhận các ca còn lại đạt

Người dùng đã bổ sung đủ bốn biến R2 trong file local được Git bỏ qua. Codex xác minh đúng tiến trình Assets và khởi động lại cổng 3114 bằng cấu hình đó; readiness trả 200 với database connected; Admin API Guest trả 401. Không thay quyền bucket, cấu hình SQL hoặc server Dashboard; không công khai giá trị khóa.

**Kiểm tra kết nối tự động:** dùng một PNG thử 68 byte với khóa UUID riêng; PUT thành công, đọc lại đúng byte, xóa đúng object thử và xác nhận không còn object. Không ghi SQL trong ca này. Đây chỉ là bằng chứng backend kết nối R2, không phải kiểm thử browser hay upload qua form.

**Kiểm tra do người dùng thực hiện:** sau hướng dẫn upload/lưu/xem lại ảnh và chọn ảnh B sau lỗi lưu ảnh A, người dùng báo “test đạt hết rồi”. Khi được nhắc các ca tạo phiên bản template mới và chặn thay file sticker đã có thiết kế, người dùng xác nhận “tôi test đạt đủ rồi” và yêu cầu ghi hồ sơ. Ghi nhận upload thật, retry chọn file, tạo phiên bản template mới và bảo vệ file lịch sử đạt theo xác nhận người dùng trên local. Không có ảnh mới, ID tài nguyên/file/template, số phiên bản hoặc response chi tiết do người dùng cung cấp; không tự điền các dữ kiện này. Codex không mở browser hoặc kiểm tra độc lập từng thao tác UI.

Chi tiết ghi riêng trong ket-qua.csv và loi-va-kiem-tra-lai.csv; checklist tại [kiểm thử R2](../kiem-thu/admin-assets-r2-integration.md). Không mở rộng xác nhận này sang Azure, thiết bị thật, mọi định dạng file hoặc mọi ca phân quyền. Hai TODO giỏ hàng vẫn giữ nguyên theo mốc test tự động trước; lượt cập nhật này chỉ sửa tài liệu và không chạy lại suite/build. Chưa stage/commit/push.

## Lịch sử chuẩn bị kiểm thử R2 — trước khi người dùng bổ sung cấu hình

Đã kiểm tra file cấu hình Assets local bằng trạng thái có/không: cả bốn biến R2 bắt buộc đều thiếu. Chưa gửi request R2 hoặc tạo dữ liệu thử bổ sung. Đã chuẩn bị [checklist tích hợp R2](../kiem-thu/admin-assets-r2-integration.md), tách ca kết nối backend, API/SQL và browser do người dùng tự thử. Chờ người dùng bổ sung cấu hình local được phép dùng hoặc cho biết đường dẫn file có sẵn; không yêu cầu gửi secret vào hội thoại. Xác nhận giao diện đã đạt không bị thay đổi bởi bước chuẩn bị này.

## Sửa lỗi sau rà soát — giao diện được người dùng xác nhận đạt

Theo yêu cầu tiếp tục sau rà soát, sửa ba lỗi: ánh xạ mã sticker legacy khi ghi tham chiếu; chặn đổi file của asset đã có lịch sử bằng HTTP 409 `ASSET_FILE_IN_HISTORY` trong transaction (metadata/trạng thái vẫn sửa được); bỏ ID upload đã nhớ khi chọn file khác hoặc bỏ chọn và chặn lưu file cũ nếu đổi lựa chọn khi đang upload. Không đổi bố cục/header/chuông đã được người dùng xác nhận. Không thêm schema, không backfill snapshot và không thay cấu hình R2.

Ca tái hiện trước sửa: bốn assertion thất bại đúng nguyên nhân (mã sticker, thay file lịch sử, đổi/bỏ file sau lưu lỗi và đổi file khi upload đang chờ). Sau sửa, nhóm hồi quy liên quan đạt 33/33. Ca SQL `backend/tests/admin-assets-history.integration.js` kiểm tra marker legacy/custom ghi liên kết đúng, JSON không đổi, thay file lịch sử bị từ chối và đổi metadata được phép; toàn bộ fixture rollback và xác nhận không còn asset/design thử. Chỉ dùng `MemoriaLab_CuongGD3_AdminAssets` tại instance local; không tạo file/object R2. Trong quá trình viết fixture đã sửa hai lỗi test dùng nhầm cột users và thiếu license_source; không sửa schema để làm test đạt.

Các bằng chứng và xác nhận UI ở phần bên dưới là mốc trước ba bản sửa này. Upload thật và tạo phiên bản template mới vẫn chưa nghiệm thu vì local thiếu cấu hình R2; các ca upload mới hiện chỉ được kiểm tra qua jsdom/API giả lập. Không coi xác nhận UI trước là bằng chứng cho luồng upload mới.

Sau ba bản sửa bổ sung, người dùng xác nhận trong hội thoại: “tôi đã kiểm tra giao diện đạt rồi tiếp đi”. Ghi nhận giao diện bản mới đạt theo người dùng tự thử; Codex không mở browser hoặc chụp ảnh mới. Phản hồi không cung cấp chi tiết riêng từng viewport/ca upload, nên không bổ sung kết quả đo hoặc suy ra upload R2 thật, tạo phiên bản template mới hay toàn bộ luồng tích hợp đã đạt.

Kiểm tra cuối sau sửa: 33/33 ca liên quan đạt; chạy `node --env-file=backend/.env.auth-local --test backend/tests/admin-assets-history.integration.js backend/tests/admin-assets-names.integration.js` đạt 2/2 ca SQL/API local. `npm test`: 628 ca với 622 pass/4 skip/2 TODO (hai ca giỏ hàng DB_NOT_CONFIGURED cũ không tính là đạt). `npm run check`: 551 JS/1041 liên kết; `npm run build`: 354 file; `git diff --check` đạt. Backend Assets đã nạp lại bằng đúng cấu hình local cổng 3114; readiness 200 và Admin API Guest 401. Không ghi dữ liệu thử lâu dài hoặc thay schema/secret. Dữ liệu IDENTITY có thể tăng dù transaction đã rollback. Các số liệu tự động thuộc lượt sửa mã trước xác nhận người dùng; lượt ghi nhận này chỉ sửa tài liệu. R2 thật vẫn bị chặn bởi cấu hình còn thiếu.

## Cập nhật sau sửa tên và header — người dùng xác nhận đạt ngày 12/12/2026

Người dùng tự kiểm tra giao diện trên server local 3114 và xác nhận “test đạt rồi” sau checklist 390/768/1366 px: năm tên tài nguyên tại danh sách/tìm kiếm/drawer/form; header Assets và Orders; chuyển Assets → Orders → Assets; menu; tên/avatar và liên kết tài khoản; bố cục desktop; chuông thông báo cùng hàng tiêu đề Đơn hàng sát phải và mở được thông báo. Đây là kết quả người dùng báo trong hội thoại; Codex không mở/điều khiển browser hoặc chụp ảnh trong đợt sửa này. Không có ảnh kiểm thử mới; ảnh cũ bên dưới thuộc đợt trước.

Tên chuẩn: `TPL-SB-01` v2 — Scrapbook A5 — 3 ảnh; `TPL-PS-02` v1 — Photostrip chủ đề 1×4; `TPL-QR-01` v1 — Photostrip kèm vùng QR; `TPL-FR-01` v1 — Ảnh trong khung; `TPL-CD-01` v1 — Thiệp kỷ niệm. Hai tên không dấu có sẵn trong 007; ba tên mojibake đã tồn tại trong SQL/API trước sửa. Chưa xác định được lệnh nhập cũ. Cột NVARCHAR và bind NVarChar đúng; không vá tên ở frontend.

Đã thêm tên chuẩn vào manifest/seed và runner đọc SQL UTF-8 nghiêm ngặt. [Bản sửa local](../../backend/database/migrations/admin-assets-template-names.local.sql) có guard instance/DB Assets và transaction với giá trị cũ chính xác; sửa 5 dòng rồi chạy lại 0 dòng. Đối chiếu template/mapping/asset trước–sau xác nhận chỉ năm tên và updated_at thay đổi. Không chạy lại baseline/007/012; giữ cấu hình và dữ liệu lịch sử. Header dùng khung chung; bỏ CSS/MutationObserver riêng của Orders; chuông và nội dung thông báo thuộc panel Orders.

Bằng chứng tự động trong đợt này: 40/40 ca Assets/Unicode/header/Orders/verifier và 1/1 ca SQL/API thật/tìm kiếm tiếng Việt đạt sau sửa tên/header. Check đạt 549 JS/1039 liên kết; build 354 file; diff check exit 0. Suite 620 ca: 614 pass/4 skip/2 TODO; hai TODO giỏ hàng vẫn gặp DB_NOT_CONFIGURED và không tính là đạt. Sau khi chuyển nút thông báo lên hàng tiêu đề đã chạy lại 12/12 ca header/Orders và diff check đạt. Lần cuối đổi chữ thành SVG chuông chỉ sửa admin.html và kiểm tra diff; không chạy lại suite/check/build sau thay đổi SVG. Xác nhận giao diện cuối cùng do người dùng cung cấp, không suy ra từ các lượt tự động trước.

Phạm vi xác nhận chỉ local; R2/upload thật và tạo phiên bản template mới vẫn chưa nghiệm thu. Không thay cấu hình dịch vụ hoặc áp dụng Azure. Chưa stage/commit/push; các đoạn bên dưới giữ lịch sử bàn giao trước đợt sửa.

Phần GitHub: giao diện Admin desktop/mobile theo ảnh người dùng cung cấp; API danh mục/quản trị, upload, migration nháp, seed từ manifest và kiểm tra chỉ đọc. Hợp đồng chi tiết tại [admin-assets-handoff.md](../api/admin-assets-handoff.md). Phần Báo cáo: cần đưa mô tả luồng và bằng chứng SQL/browser thật vào mục do nhóm phân công sau khi kiểm chứng.

Catalog ban đầu đối chiếu từ verifier: 7 template hiện hành, 29 asset và 9 mapping; template SP6 v1 được giữ lịch sử. Không dùng số dòng toàn DB để kết luận seed đúng vì DB có thể có phiên bản khác. Dữ liệu và file Git có nguồn/license sẵn; tài nguyên mới mặc định license chờ xác nhận.

Đã kiểm tra trực tiếp SQL Server local `PhuCuong\SQLEXPRESS02`, DB riêng `MemoriaLab_CuongGD3_AdminAssets` (EngineEdition 4). Sau system shutdown, dịch vụ SQL dừng; khi chạy lại, kiểm tra không còn request migration. Baseline 46 bảng, seed sản phẩm, trường hồ sơ và migration avatar đã có. Lượt này chạy 006, 007 → 008 → 012, migration Assets nháp và migration CHECK media bổ sung; các script Assets chạy lặp exit 0. Không chạy lại baseline/seed toàn bộ, không sửa DB Dashboard hoặc Azure.

Seed manifest lượt 1 thêm 29 asset, 0 template, 0 mapping vì 8 template/10 mapping đã có từ 007/012; lượt 2 thêm 0/0/0. Verify chỉ đọc xác nhận 7 template hiện hành có license confirmed, 29 asset confirmed, 9 mapping hiện hành; SP6 v1 còn lại pending làm lịch sử. Truy vấn kiểm tra không có mã/phiên bản/mapping trùng. `CK_files_1`, `CK_files_purpose`, `CK_files_ready_dimensions` và `CK_files_studio_asset` đều trusted. `verify-schema.sql` gốc báo lệch duy nhất ở `assets.file_id` vì migration Assets chủ ý đổi NULL; chạy bản tạm chỉ đổi kỳ vọng cột đó đã đối chiếu đủ 46 bảng, không sửa file gốc. API local cổng 3114 trả `/api/ready` 200 (`database=connected`), `/api/assets?page=1&page_size=5` 200 với total 36, Admin API chưa đăng nhập trả 401. Readiness vẫn báo `schemaVerified=false` theo thiết kế, không tự coi là chứng nhận chức năng.

Sau khi có tài khoản thử do người dùng đăng ký, ca SQL `admin-assets-media-verify.sql` trong transaction xác nhận ảnh/font `ready` hợp lệ (2 dòng thử), ảnh `ready` thiếu width/height bị CHECK 547 chặn và 0 dòng thử còn lưu sau rollback. Người dùng chỉ định tài khoản Admin; tài khoản này được đối chiếu active và cấp role chỉ trong DB Assets local. Guest gọi Admin API nhận 401. Người dùng xác nhận Customer không vào được mục Tài nguyên; lượt này không tự đăng nhập Customer để kiểm tra 403 qua API.

Cốc Cốc với phiên Admin thật: 1366/768/390 px đều không tràn ngang; ô tìm kiếm và nút Bộ lọc cùng hàng, chỉ còn placeholder và icon kính lúp; nhấn icon lọc được mã `FNT-02`. Drawer, form, Escape, trạng thái loading/rỗng/lỗi mạng/thử lại và reduced motion đã kiểm tra. Ảnh chỉ chụp vùng Assets, tránh thông tin tài khoản, tại `docs/kiem-thu/bang-chung/admin-assets/`. Qua UI → API → SQL, sửa tên `FNT-02` rồi khôi phục; ngừng cung cấp làm catalog công khai không còn mã đó, bật lại thì xuất hiện; truy vấn SQL cuối xác nhận tên gốc, active, confirmed và đúng một bản ghi. API Admin thật từ chối license thiếu, mapping sai, file ID sai, config sai và bật mẫu lịch sử chưa xác nhận.

Chưa thử thêm tài nguyên/file mới hay tạo phiên bản template mới qua UI vì local chưa có cấu hình R2. Cấu hình local và môi trường không có biến R2; không công khai bucket ảnh khách để thử Assets. Chưa áp dụng Azure.

Kiểm tra cuối: verifier manifest đạt 7/29/9; 8/8 ca validator/nội dung file/catalog và 2/2 ca UI jsdom đạt. `npm run check` đạt (545 JS, 1038 liên kết), `npm run build` đạt (354 file), `git diff --check` exit 0. Suite chung có 616 ca: 610 pass, 4 skip, 2 TODO, exit 0. `studio-workflow.test.js:506` (`cart accepts Cart-ready designs from all four supported products`) ném `DB_NOT_CONFIGURED`; `:523` (`cart rejects drafts with CART_DESIGN_NOT_READY`) cũng nhận `DB_NOT_CONFIGURED` thay vì mã mong đợi. Cả hai đi qua `cart item service`; không coi hai ca này là đạt hoặc toàn suite đã sạch lỗi.


## UI cuối và bản chuẩn bị commit — 13/12/2026

URL nghiệm thu cuối: http://127.0.0.1:3119/admin.html#dashboard, dùng sidebar đến màn tương ứng. Giữ Voucher thuộc Bán hàng, nhãn Voucher/#vouchers, không breadcrumb; tiêu đề đồng bộ font/màu/cỡ/vị trí theo Voucher. Tài nguyên có thống kê gọn/cách mô tả; các nút Voucher và tiêu đề dialog dùng màu đậm đã duyệt. Bản sạch, cách tách PR phụ thuộc và bằng chứng cuối: [bàn giao tích hợp](gd3-admin-integration-ready.md). Chưa stage/commit/push.

## Seed danh mục Studio — 14/12/2026

Đã thử [seed SQL](../../backend/database/seed-studio-catalog-assets.sql) trên SQL Server Express local 16.0.1000.6, instance SQLEXPRESS, DB mới `MemoriaLab_StudioSeed_9f45f51_QA`, từ mã nguồn `9f45f51`. Đã chạy create-tables → verify-schema → seed baseline → 006 → auth-avatar → 007 → 008 → 012 → 026. Trước khi nạp, `dbo.assets` có 0 dòng.

| Lượt chạy | inserted_assets | Mã trả về khớp manifest |
| --- | ---: | ---: |
| Nạp lần đầu | 29 | 29/29 |
| Nạp lần hai | 0 | 29/29 |
| Kiểm tra với `@verify_only = 1` | 0 | 29/29 |

Cả 29 mã trả về `matches_manifest`. Truy vấn đếm trên bảng sau cùng cho 24 sticker, 3 nền và 2 font. Đã đối chiếu từng mã, loại, tên, đường dẫn, nguồn và thông tin license trong SQL với manifest và kiểm tra file trong worktree. Verifier của repository đạt với 7 template, 29 asset và 9 mapping. Phạm vi kiểm thử là DB và file local.
