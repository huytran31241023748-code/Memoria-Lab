# Tích hợp thử Admin với main — 19/12/2026

## Phạm vi và mốc đối chiếu

- Thực hiện trong `D:/Temp/Memoria-Lab-admin-integration-a94514c`, detached HEAD `a94514c`; nhánh thật `feature/admin-improvements` và đủ 33 commit giữ nguyên.
- Fetch origin xác nhận main vẫn `65bc046518a3b51a020f5e6dc626dafa53a6ea29`; merge base `09f353be6aa421e30f5500e60833cd8d5aae87b1`.
- Tận dụng auto-tree `16dd12b523cc074bb2ec442f919a34a920fbe5c3` và kiểm chứng đủ 104 bản đối chiếu. Không gọi git merge/read-tree/checkout để tạo cây thử, không sửa index; xuất blob và hòa giải từng hunk trong working tree.
- Từ main: 68 file source chỉ thay comment (đã so token), cùng một hồ sơ AI của Vũ Hà Phi Yến được giữ nguyên. Các comment của main ở Trang chủ/Studio/Memory là thay đổi hợp lệ từ main, không phải áp dụng stash hoặc thêm tính năng cá nhân hóa/gợi ý mới.
- 26 file xung đột, 35 hunk; các phần không xung đột giữ từ auto-tree. Mỗi hunk được chỉ định nội dung cụ thể trong script ngoài repo; không chọn nguyên ours/theirs hàng loạt.
- Còn ở mức bản tích hợp thử, chưa tạo merge commit, chưa stage/commit/push/rebase hoặc tác động stash.

## Từng xung đột và cách xử lý

| File | Số hunk | Cách hòa giải đã áp dụng |
| --- | ---: | --- |
| `backend/database/migrations/027-admin-studio-asset-media.sql` | 1 | Migration 027 chạy sau 026-admin-studio-assets.sql; giữ quyền truy cập tệp và kiểm tra dữ liệu hiện có. |
| `backend/database/migrations/028-studio-approved-template-versions.sql` | 1 | Yêu cầu đủ liên kết sản phẩm/thành phần mà bố cục Studio hiện hành sử dụng. |
| `backend/database/migrations/admin-assets-local-006.sql` | 1 | Chỉ chạy bằng SQLCMD để áp dụng migration 006 hiện có cho cơ sở dữ liệu Assets thử riêng. |
| `backend/database/migrations/admin-assets-local-studio.sql` | 1 | Chỉ chạy bằng SQLCMD để chuẩn bị các phụ thuộc Studio trên cơ sở dữ liệu Assets thử riêng. |
| `backend/database/migrations/admin-assets-template-names.local.sql` | 1 | Chỉ dùng cho Assets local; tên cũ lấy nguyên văn từ SQL trước đợt sửa ngày 12/12/2026. Nguồn đối chiếu: 007-studio-template-seed.sql, 012-product-photo-scope.sql và catalog GĐ1. Đọc bằng UTF-8 qua trình chạy Node đi kèm, tránh làm sai dấu khi truyền qua shell ANSI. |
| `backend/database/migrations/studio-background-links-backfill.sql` | 1 | Kiểm tra trước trên bản sao riêng; chỉ đặt @apply = 1 sau khi rà các bản ghi sẽ cập nhật. |
| `backend/database/queries/admin-dashboard.sql` | 2 | Thứ theo giờ địa phương lấy Thứ Hai = 0, độc lập với SET DATEFIRST. / order_id là khóa chính của lượt dùng voucher; tiền giảm lấy theo dữ liệu đã chốt lúc đặt hàng. |
| `backend/database/seed-studio-catalog-assets.sql` | 4 | Chạy sau migration 026–028 và sau khi tài nguyên assets/studio của repository đã được công bố. Chạy trước trên cơ sở dữ liệu thử riêng; đặt @verify_only = 1 để chỉ kiểm tra, không ghi dữ liệu. / Dữ liệu đối chiếu lấy từ assets/studio/manifest.json; các tệp có sẵn dùng public_path. / Chỉ gán đường dẫn xem trước cho đúng phiên bản mẫu khởi tạo đã xác nhận ở migration 028. Không tạo mẫu hoặc đổi hình học, giấy phép, liên kết hay phiên bản lịch sử. / Hiển thị ID thực tế và mọi sai khác danh mục trước khi báo thành công hoặc lỗi. |
| `backend/database/verify-studio-templates-assets.sql` | 1 | CHỈ ĐỌC. Chọn đúng cơ sở dữ liệu local hoặc thử nghiệm trước khi chạy. Danh mục đối chiếu lấy từ manifest.json và migration 007/008/012. Báo riêng SP6 v1 lịch sử vì các bản ghi tài nguyên có thể được nạp sau. |
| `backend/scripts/check-admin-print-local.js` | 2 | Tách bằng chứng đọc kho tệp khỏi lượt tải qua API print-files có kiểm tra quyền. / Chỉ vô hiệu hóa hai tài khoản QA tạm; giữ nguyên tài khoản Admin thật đang sử dụng. |
| `backend/scripts/repair-admin-assets-names-local.js` | 1 | Trình sửa tên dùng dữ liệu hiện có, không chạy lại seed baseline; đọc SQL bằng UTF-8 nghiêm ngặt. |
| `backend/src/models/admin/production-workspace.model.js` | 2 | Chỉ dùng ID phiên bản khách đã mua, không lấy TOP bản mới nhất hoặc metadata danh mục hiện tại. Tạo đủ hai vị trí SP8 để thành phần bị thiếu vẫn hiện thành công việc bị khóa. / Giữ khu vực sản xuất hoạt động khi cơ sở dữ liệu chưa có migration bổ sung tệp của PR49. Chỉ tham chiếu cột tùy chọn trong SQL sau khi xác nhận cả hai cột đều tồn tại. |
| `backend/src/services/orders/print-file.service.js` | 1 | Lease hết hạn cho phép nhận lại việc dựng PNG bị bỏ dở; claimToken ngăn worker cũ ghi đè kết quả lượt mới. |
| `backend/tests/admin-assets-history.integration.js` | 1 | Dùng lại transaction thật để dữ liệu thử từ model được rollback khi kết thúc ca. |
| `backend/tests/admin-assets-migrations-local.integration.js` | 1 | Chỉ chạy khi chủ động bật trên bản sao PR69Schema riêng để áp dụng và kiểm tra chạy lại migration triển khai. |
| `backend/tests/admin-assets-names.integration.js` | 1 | Hồi quy chỉ đọc trên cơ sở dữ liệu local dành riêng cho ca thử, không dùng database chung. |
| `backend/tests/admin-dashboard-local.integration.js` | 1 | Kiểm tra dòng đơn vẫn giữ phiên bản đã mua khi có bản nháp hoặc phiên bản mới hơn. |
| `backend/tests/admin-pr69-compat-local.integration.js` | 2 | Chạy handler giao diện in thực, gồm kiểm tra quyền/tệp qua HTTP và tải Blob. / Dùng mẫu giả lập mới tạo cho ca hợp lệ; giữ nguyên trạng thái các mẫu thật đang chờ xác nhận. |
| `backend/tests/admin-print-sp7-local.integration.js` | 1 | Ca HTTP/SQL/R2 thật chỉ chạy khi chủ động bật, nằm ngoài bộ *.test.js mặc định. Cung cấp môi trường SQL riêng, APP_BASE_URL, ADMIN_PRINT_QA_MANIFEST, đường dẫn module giải mã QR/PNG bên ngoài và ADMIN_PRINT_SP7_REPORT; xem hướng dẫn bàn giao SP7 local. |
| `backend/tests/admin-vouchers-browser.cjs` | 1 | Kiểm tra trình duyệt riêng với phản hồi giả lập, tách khỏi SQL, R2 và phiên đăng nhập thật. |
| `css/admin-dashboard.css` | 1 | Giới hạn định dạng trong báo cáo, kể cả điều khiển được dựng sau khi API trả dữ liệu. |
| `css/admin.css` | 2 | Giữ liên kết điều hướng bàn phím trên lớp đầu trang desktop (2) và mobile (46). / Báo cáo mở rộng dùng hàng riêng; hộp thoại gốc hiển thị lại cùng biểu đồ khi phóng to. |
| `js/admin/dashboard.js` | 2 | Chỉ giữ kết quả cũ khi làm mới đúng khoảng ngày đang xem; đổi khoảng phải dùng trạng thái tải riêng. / Đánh số request cùng AbortController để phản hồi bộ lọc cũ không ghi đè Dashboard hiện tại. |
| `js/admin/motion.js` | 1 | Chừa sẵn chiều rộng theo nhãn cuối; trình đọc màn hình luôn nhận giá trị thật. |
| `js/admin/reviews.js` | 1 | Giữ toàn bộ hàm statistics và ý nghĩa thống kê; Việt hóa chú thích quét toàn bộ; giữ chú thích main trước loadProducts. |
| `js/admin/vouchers.js` | 1 | Nếu làm mới thất bại, chỉ thử đọc lại để tránh gửi lặp thao tác ghi đã thành công. |

Riêng `js/admin/reviews.js`: giữ toàn hàm `statistics`, Việt hóa chú thích quét toàn bộ và thêm lại chú thích main ngay trước hàm lập chỉ mục `loadProducts`. Đã so token để xác nhận không mất khối thống kê hoặc thay hành vi.

## Bảo toàn nghiệp vụ và phạm vi

- Token thực thi của mọi source thay đổi so với Admin a94514c giữ nguyên; toàn bộ source do main thay đổi cũng có token giống merge base. Vì vậy hai phía tương thích ở phần thực thi; các khác biệt còn lại là chú thích và tài liệu. JavaScript của cây thử đã parse thành công.
- Giữ nguyên test Dashboard cố định ngày ở `backend/tests/admin-dashboard-frontend.test.js`, 83 mục chú thích đã rà, các hồ sơ AI/kiểm thử cũ và mã thành viên khác.
- Không phục hồi ba API 501: `POST /api/admin/orders/:orderId/approve`, `/request-revision`, `POST /api/orders/:orderId/revisions`. Giữ duyệt/từ chối hủy đơn, thanh toán, approved, tải SP7/SP8 và sản xuất.
- Không đổi schema, không chạy SQL/migration/seed, không nạp .env, không ghi database/R2/VNPay hoặc dữ liệu QA lên môi trường chung. Không áp dụng stash gợi ý sản phẩm.

## Tài nguyên và điều tra baseline

- Trước khi bắt đầu: C trống 5.582.327.808 byte, D trống 52.567.601.152 byte. Máy có 8.065.780 KiB RAM, lần đo kế tiếp còn 343.248 KiB RAM và 2.679.900 KiB virtual memory khả dụng. Không đóng tiến trình người dùng hoặc xóa dữ liệu/cache.
- Log baseline cũ: 1006 test, 999 đạt, 4 lỗi, 3 bỏ qua. Đã xác định lỗi tiến trình `admin-payments-shipping-ui.test.js` ngay sau V8 `NewSpace::EnsureCurrentCapacity ... heap out of memory`; `frontend.test.js` ngay sau V8 `Zone Allocation failed ... process out of memory`. Đây là bằng chứng trực tiếp cho hai lỗi file test.
- Hai assertion auth cũ: đăng ký đồng thời nhận [201,500] thay [201,409]; reset đồng thời nhận [200,500] thay [200,400]. Log cũ không giữ exception nội bộ tạo 500 nên không đủ để kết luận hai lỗi này do môi trường.
- Chạy lại cả hai file auth trên baseline a94514c nguyên vẹn với hook ngoài source, ghi riêng lỗi scrypt và lỗi middleware >=500: 26/26 đạt, khoảng 43,4 giây. Không tái hiện 500, không có lỗi scrypt; chỉ có 503 AUTH_CONFIG_REQUIRED do ca chủ động thiếu cấu hình.
- Mã đã rà: mỗi scrypt N=131072,r=8,p=1 dùng khoảng 128MiB, tối đa hai lượt đồng thời; native exception chưa có status đi qua middleware thành 500. Đây là khả năng cần theo dõi, KHÔNG phải bằng chứng khẳng định nguyên nhân lịch sử. Chưa sửa code auth hoặc giảm chi phí băm.
- Log focused từ phiên cũ 71/71 vẫn được giữ, không thay thế full suite mới.

## Kết quả kiểm chứng bản tích hợp

| Kiểm tra mới trên cây tích hợp | Kết quả thực tế |
| --- | --- |
| npm test, lượt đầu | 1010 ca: 1007 đạt, 0 lỗi, 3 bỏ qua; 133251 ms. Node test runner 24.24.0; npm workspace helper hệ thống dùng Node26 nên đã xác nhận lại bằng shim bên dưới. |
| npm test, lượt xác nhận toàn chuỗi Node24 | 1010 ca: 1007 đạt, 0 lỗi, 3 bỏ qua; 107176 ms. Npm shim tạm ghi nhận cả hai lượt gọi npm đều v24.24.0; không đổi cấu hình máy hoặc dependency. |
| npm run check | Đạt: 639 JS, 1550 liên kết, 368 file trách nhiệm, 48 dòng thành viên/giai đoạn, 230 mục báo cáo. |
| npm run build | Đạt: 403 file công khai, chỉ sinh public trong worktree. |
| git diff --check | Đạt; không còn marker xung đột trong các file tích hợp. Index của cả hai workspace không đổi. |
| Hai ca auth đồng thời trên cây tích hợp | 2/2 đạt với hook chẩn đoán; không có HTTP500 hoặc scrypt exception. Không thay thế kết luận về lỗi lịch sử. |
| Dashboard theo TZ=UTC, America/Los_Angeles, Asia/Tokyo | Mỗi múi giờ 21/21 đạt; giữ test ngày cố định, các ngày biên và khoảng rỗng. |
| Edge Đánh giá | Đạt ở 1672/1366/1024/768/390/320px; thống kê, phản hồi, ẩn/hiện, ảnh lỗi, loading/empty/error/403/retry; fixture riêng. |
| Edge Liên hệ | Đạt ở 1672/1366/1101/1024/768/390/320px; thống kê, lọc, chi tiết/quay lại, xử lý/mở lại, lỗi PATCH, toast, reduced motion, loading/empty/401/403/503/trang cursor lỗi và retry. |
| Edge header 8 bảng theo Đơn hàng | Đạt ở 1366/768/390px, typography khớp Đơn hàng; giữ layout/background/body, không tác động Dashboard/Voucher. |
| Script Edge Voucher gốc | KHÔNG ĐẠT assertion dòng83: Every page has breadcrumbs. Tái hiện cùng lỗi trên baseline a94514c và cây tích hợp. Không sửa source test hoặc giao diện để che lỗi. |
| Diagnostic Edge Voucher so với baseline | Đạt 1366/768/390px: 6 thẻ, 3/2/1 cột, không tràn ngang, dialog xem/tạo/đổi trạng thái, 14 tiêu đề đúng màu; so cấu trúc breadcrumbs của 13 panel với admin.html baseline giữ nguyên. Diagnostic này không phải script gốc đã đạt. |
| Kiểm chứng bảo toàn | Đủ33 commit đúng hash/thứ tự bàn giao,4stash đúng hash/nội dung,root sạch,hai index đúng SHA256,Dashboard test nguyên vẹn,hồ sơ AI main nguyên vẹn. |

Các nhóm hồi quy Admin nằm trong full suite: shell/header/account/quyền, Dashboard/API/báo cáo, Đơn hàng/hủy/chuyển trạng thái, Thanh toán/Vận chuyển/UI, Khuyến mãi, Voucher, Danh mục/Sản phẩm, Người dùng, Đánh giá/quyền ảnh/phản hồi, Tài nguyên/validation/lịch sử/encoding, Sản xuất/workspace/print/download SP7/SP8 và Liên hệ. Kết quả này là unit/mock/local HTTP/JSDOM; chỉ các nhóm Edge liệt kê ở bảng có browser fixture thật, không tuyên bố E2E có DB cho toàn bộ trang. Ba ca SQL opt-in bỏ qua không được tính là đạt.

Đã xem trực tiếp ảnh desktop Đánh giá và mobile chi tiết Liên hệ sau chạy Edge: bố cục/bo góc/trạng thái chọn phù hợp, không tràn ngang. Dữ liệu hiển thị trong bằng chứng browser là fixture có nhãn, không được đưa vào số liệu sản phẩm hoặc database.

### Lỗi diagnostic đã xử lý, không phải lỗi ứng dụng

Bản sao script diagnostic Voucher đầu dùng root có dấu / trong khi guard tệp so đường dẫn Windows dấu \, dẫn tới HTTP404 và lỗi Cards must load. Đã chuẩn hóa bằng path.resolve và chạy lại đạt; giữ log lần lỗi riêng để không bỏ dấu vết. Không sửa source, không coi lần lỗi diagnostic là hồi quy của ứng dụng.

### Tồn tại phải nêu trước khi tích hợp chính thức

1. Hai HTTP500 trong auth baseline cũ chưa tái hiện được; log lịch sử thiếu exception nội bộ nên chưa kết luận được nguyên nhân. Có hook và các lần chạy mới đạt để theo dõi. Không gọi việc điều tra bốn lỗi là đã khép lại hoàn toàn.
2. Browser script Voucher cũ vẫn sai kỳ vọng breadcrumbs so với baseline hiện tại; cả hai cây cùng lỗi. Diagnostic kiểm tra tiếp không thay thế ca gốc. Sửa script này là đầu việc kiểm thử độc lập cần được thống nhất, không tự sửa ngoài phạm vi hòa giải.
3. Chưa nghiệm thu SQL/Azure/R2/VNPay thật, không chạy migration/seed hoặc ghi dữ liệu chung.


## Bằng chứng và giới hạn

- Thư mục ngoài repo: `D:/Temp/memoria-integration-a94514c`.
- `candidate-resolution-report.json`: danh sách 69 file từ main, 26 quyết định/35 hunk, kết quả token và dấu vân tay bảo vệ.
- `prepare-candidate.cjs`: script xuất blob/hòa giải; đã dùng, không chạy lại trên worktree có thay đổi.
- `resolved/`: snapshot 26 file đã hòa giải.
- `baseline-auth-diagnostic.log`, `auth-diagnostic-events.jsonl`, `auth-diagnostic-hook.cjs`: kết quả và công cụ chẩn đoán không sửa source.
- Các log baseline cũ được giữ nguyên, không ghi đè. Hồ sơ này không khẳng định nghiệm thu Azure/SQL/R2 hoặc thiết bị thật.

## Đường dẫn log và ảnh mới

- `D:/Temp/memoria-integration-a94514c/integrated-full-test.log`
- `D:/Temp/memoria-integration-a94514c/integrated-node24-full-test.log`
- `D:/Temp/memoria-integration-a94514c/node24-npm-dispatch.log`
- `D:/Temp/memoria-integration-a94514c/integrated-check.log`
- `D:/Temp/memoria-integration-a94514c/integrated-build.log`
- `D:/Temp/memoria-integration-a94514c/baseline-auth-diagnostic.log`
- `D:/Temp/memoria-integration-a94514c/integrated-auth-concurrency-diagnostic.log`
- `D:/Temp/memoria-integration-a94514c/auth-diagnostic-events.jsonl`
- `D:/Temp/memoria-integration-a94514c/integrated-dashboard-UTC.log`
- `D:/Temp/memoria-integration-a94514c/integrated-dashboard-America-Los_Angeles.log`
- `D:/Temp/memoria-integration-a94514c/integrated-dashboard-Asia-Tokyo.log`
- `D:/Temp/memoria-integration-a94514c/integrated-browser-reviews.log`
- `D:/Temp/memoria-integration-a94514c/integrated-browser-contacts.log`
- `D:/Temp/memoria-integration-a94514c/baseline-browser-vouchers.log`
- `D:/Temp/memoria-integration-a94514c/integrated-browser-vouchers.log`
- `D:/Temp/memoria-integration-a94514c/integrated-browser-voucher-comparison.log`
- `D:/Temp/memoria-integration-a94514c/integrated-browser-voucher-comparison-final.log`
- `D:/Temp/memoria-integration-a94514c/integrated-browser-table-headers.log`
- `D:/Temp/memoria-integration-a94514c/integrated-preservation-verification.json`
- `D:/Temp/memoria-reviews-ui-G6Y4Ov`
- `D:/Temp/memoria-contacts-ui-oA1E9i`
- `D:/Temp/memoria-voucher-ui-mjHr2D`
- `D:/Temp/memoria-table-headers-IinLjP`

## Phương án tích hợp chính thức giữ lịch sử

Chỉ người dùng thực hiện khi đã đọc các tồn tại. Dùng merge commit hai cha, không rebase/squash/cherry-pick thay 33 commit. Hồ sơ/command ở `D:/Temp/memoria-integration-a94514c`:

1. `prepare-official-merge.ps1`: CHƯA chạy. Kiểm tra root sạch/nhánh/HEAD/main/stash; người dùng chủ động chạy script sẽ bắt đầu merge --no-ff --no-commit vào nhánh thật, kiểm tra đúng26file xung đột rồi chép đúng29file đã kiểm chứng. Script không stage/commit/push. Dừng nếu mốc Git thay đổi, không tự chọn main khác.
2. `official-stage-and-commit.ps1`: CHƯA chạy. Liệt kê đủ29 đường dẫn cụ thể để người dùng tự stage, chạy lại test/check/build và diff cached check, rồi tự tạo merge commit Conventional Commits. Không git add . hoặc -A.
3. `official-manifest.json` và `official-files/`: SHA256 và snapshot29file, không ZIP/bundle, không chứa node_modules/.env/QA/cache.

Các file thuộc main ngoài26xung đột đã được merge tự động hợp lệ sẽ ở index khi người dùng chạy git merge; không stage lại theo một danh sách ngoài phạm vi. Trước commit, đọc git status và git diff --cached. Nếu origin/main khác65bc046 hoặc HEAD kháca94514c, dừng và chuẩn bị lại bản tích hợp, không áp dụng mù snapshot.

## Danh sách đầy đủ 72 file khác HEAD trong worktree thử

Các thay đổi bên ngoài Admin ở danh sách này chỉ là comment/hồ sơ đã có từ main; không phải tính năng mới hoặc lấy từ stash.

| Đường dẫn | Nguồn |
| --- | --- |
| `backend/database/migrations/027-admin-studio-asset-media.sql` | Hòa giải từng hunk; main + Admin |
| `backend/database/migrations/028-studio-approved-template-versions.sql` | Hòa giải từng hunk; main + Admin |
| `backend/database/migrations/admin-assets-local-006.sql` | Hòa giải từng hunk; main + Admin |
| `backend/database/migrations/admin-assets-local-studio.sql` | Hòa giải từng hunk; main + Admin |
| `backend/database/migrations/admin-assets-template-names.local.sql` | Hòa giải từng hunk; main + Admin |
| `backend/database/migrations/designs-schema.sql` | Auto-merge hợp lệ từ main |
| `backend/database/migrations/designs-seed.sql` | Auto-merge hợp lệ từ main |
| `backend/database/migrations/studio-background-links-backfill.sql` | Hòa giải từng hunk; main + Admin |
| `backend/database/queries/admin-dashboard.sql` | Hòa giải từng hunk; main + Admin |
| `backend/database/seed-studio-catalog-assets.sql` | Hòa giải từng hunk; main + Admin |
| `backend/database/verify-studio-templates-assets.sql` | Hòa giải từng hunk; main + Admin |
| `backend/scripts/check-admin-print-local.js` | Hòa giải từng hunk; main + Admin |
| `backend/scripts/repair-admin-assets-names-local.js` | Hòa giải từng hunk; main + Admin |
| `backend/src/controllers/orders/cancellation.controller.js` | Auto-merge hợp lệ từ main |
| `backend/src/controllers/payments/admin-payment.controller.js` | Auto-merge hợp lệ từ main |
| `backend/src/controllers/payments/cod.controller.js` | Auto-merge hợp lệ từ main |
| `backend/src/controllers/payments/idempotency.controller.js` | Auto-merge hợp lệ từ main |
| `backend/src/controllers/payments/signature.controller.js` | Auto-merge hợp lệ từ main |
| `backend/src/controllers/payments/vnpay-return.controller.js` | Auto-merge hợp lệ từ main |
| `backend/src/controllers/shipping/admin-shipment.controller.js` | Auto-merge hợp lệ từ main |
| `backend/src/controllers/shipping/quote.controller.js` | Auto-merge hợp lệ từ main |
| `backend/src/controllers/shipping/tracking.controller.js` | Auto-merge hợp lệ từ main |
| `backend/src/models/admin/production-workspace.model.js` | Hòa giải từng hunk; main + Admin |
| `backend/src/models/auth/users-management.model.js` | Auto-merge hợp lệ từ main |
| `backend/src/models/designs/version.model.js` | Auto-merge hợp lệ từ main |
| `backend/src/services/auth/users-management.service.js` | Auto-merge hợp lệ từ main |
| `backend/src/services/designs/persistence.service.js` | Auto-merge hợp lệ từ main |
| `backend/src/services/memories/sharing.service.js` | Auto-merge hợp lệ từ main |
| `backend/src/services/orders/cancellation.service.js` | Auto-merge hợp lệ từ main |
| `backend/src/services/orders/print-file.service.js` | Hòa giải từng hunk; main + Admin |
| `backend/src/services/uploads/r2-storage.service.js` | Auto-merge hợp lệ từ main |
| `backend/src/services/vouchers/management.service.js` | Auto-merge hợp lệ từ main |
| `backend/src/validators/orders/cancellation.validator.js` | Auto-merge hợp lệ từ main |
| `backend/tests/admin-assets-history.integration.js` | Hòa giải từng hunk; main + Admin |
| `backend/tests/admin-assets-migrations-local.integration.js` | Hòa giải từng hunk; main + Admin |
| `backend/tests/admin-assets-names.integration.js` | Hòa giải từng hunk; main + Admin |
| `backend/tests/admin-dashboard-local.integration.js` | Hòa giải từng hunk; main + Admin |
| `backend/tests/admin-pr69-compat-local.integration.js` | Hòa giải từng hunk; main + Admin |
| `backend/tests/admin-print-sp7-local.integration.js` | Hòa giải từng hunk; main + Admin |
| `backend/tests/admin-vouchers-browser.cjs` | Hòa giải từng hunk; main + Admin |
| `backend/tests/auth-avatar-migration.sql.test.js` | Auto-merge hợp lệ từ main |
| `backend/tests/designs-version-links-local.integration.js` | Auto-merge hợp lệ từ main |
| `backend/tests/order-cancel-request.test.js` | Auto-merge hợp lệ từ main |
| `backend/tests/products-frontend-api.test.js` | Auto-merge hợp lệ từ main |
| `backend/tests/studio-background-local.integration.js` | Auto-merge hợp lệ từ main |
| `css/admin-dashboard.css` | Hòa giải từng hunk; main + Admin |
| `css/admin-payments-shipping.css` | Auto-merge hợp lệ từ main |
| `css/admin.css` | Hòa giải từng hunk; main + Admin |
| `css/brand-footer.css` | Auto-merge hợp lệ từ main |
| `css/home-festive.css` | Auto-merge hợp lệ từ main |
| `css/home.css` | Auto-merge hợp lệ từ main |
| `css/photobooth.css` | Auto-merge hợp lệ từ main |
| `docs/ai-usage/vu-ha-phi-yen/gd4-kiem-thu.md` | Auto-merge hợp lệ từ main |
| `js/admin/dashboard.js` | Hòa giải từng hunk; main + Admin |
| `js/admin/motion.js` | Hòa giải từng hunk; main + Admin |
| `js/admin/orders.js` | Auto-merge hợp lệ từ main |
| `js/admin/reviews.js` | Hòa giải từng hunk; main + Admin |
| `js/admin/users.js` | Auto-merge hợp lệ từ main |
| `js/admin/vouchers.js` | Hòa giải từng hunk; main + Admin |
| `js/home-sections.js` | Auto-merge hợp lệ từ main |
| `js/memory/editor.js` | Auto-merge hợp lệ từ main |
| `js/memory/festive-effects.js` | Auto-merge hợp lệ từ main |
| `js/memory/public-effects.js` | Auto-merge hợp lệ từ main |
| `js/order-history/cancellation.js` | Auto-merge hợp lệ từ main |
| `js/pages/admin-account.js` | Auto-merge hợp lệ từ main |
| `js/pages/contact.js` | Auto-merge hợp lệ từ main |
| `js/pages/studio-preview.js` | Auto-merge hợp lệ từ main |
| `js/studio/canvas.js` | Auto-merge hợp lệ từ main |
| `js/studio/page.js` | Auto-merge hợp lệ từ main |
| `AI_USAGE_LOG.md` | Hồ sơ tích hợp/AI mới của Cường |
| `docs/ai-usage/lam-phu-cuong/admin-main-integration-2026-12-19.md` | Hồ sơ tích hợp/AI mới của Cường |
| `docs/kiem-thu/admin-main-integration-2026-12-19.md` | Hồ sơ tích hợp/AI mới của Cường |

### Lệnh stage và commit đích danh (chỉ người dùng chạy sau chuẩn bị merge)

Script `official-stage-and-commit.ps1` đã liệt kê29file tương ứng; chạy test/check/build và diff-check trước khi in lệnh commit để người dùng thực hiện riêng. Các lệnh cốt lõi:

```powershell
git add -- "backend/database/migrations/027-admin-studio-asset-media.sql" "backend/database/migrations/028-studio-approved-template-versions.sql" "backend/database/migrations/admin-assets-local-006.sql" "backend/database/migrations/admin-assets-local-studio.sql" "backend/database/migrations/admin-assets-template-names.local.sql" "backend/database/migrations/studio-background-links-backfill.sql" "backend/database/queries/admin-dashboard.sql" "backend/database/seed-studio-catalog-assets.sql" "backend/database/verify-studio-templates-assets.sql" "backend/scripts/check-admin-print-local.js" "backend/scripts/repair-admin-assets-names-local.js" "backend/src/models/admin/production-workspace.model.js" "backend/src/services/orders/print-file.service.js" "backend/tests/admin-assets-history.integration.js" "backend/tests/admin-assets-migrations-local.integration.js" "backend/tests/admin-assets-names.integration.js" "backend/tests/admin-dashboard-local.integration.js" "backend/tests/admin-pr69-compat-local.integration.js" "backend/tests/admin-print-sp7-local.integration.js" "backend/tests/admin-vouchers-browser.cjs" "css/admin-dashboard.css" "css/admin.css" "js/admin/dashboard.js" "js/admin/motion.js" "js/admin/reviews.js" "js/admin/vouchers.js" "AI_USAGE_LOG.md" "docs/ai-usage/lam-phu-cuong/admin-main-integration-2026-12-19.md" "docs/kiem-thu/admin-main-integration-2026-12-19.md"
git diff --cached --check
# Đọc git diff --cached và kết quả test/check/build trước khi tự chạy:
git commit -m "chore(admin): integrate main with reviewed conflict resolutions"
```
