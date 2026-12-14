# Migration triển khai Tài nguyên — đề xuất PR #69

## Phê duyệt license của người dùng — 13/12/2026

Người dùng đã xác nhận phê duyệt license của bảy mẫu trong phiên làm việc hiện tại. Quyết định này thay trạng thái chờ duyệt ghi ở các phần lịch sử bên dưới; không tự nhận đó là giấy phép do bên thứ ba cấp.

Đối chiếu SQL QA Integration: TPL-PS-01 v1, TPL-PS-02 v1, TPL-PC-01 v1, TPL-FR-01 v1, TPL-CD-01 v1, TPL-SB-01 v2, TPL-QR-01 v1 đều đã confirmed và có license_source từ trước. Không cần đổi dữ liệu QA hay tạo bản confirmed trùng. TPL-SB-01 v1 là phiên bản lịch sử, tiếp tục pending; không tự đổi mapping hay kích hoạt bản cũ. Khi bàn giao triển khai chung, lưu hồ sơ nguồn/giấy phép cùng quyết định phê duyệt để truy xuất; chưa thực hiện ghi Azure ở lượt này.

## Bộ script và thứ tự

Huy rà thứ tự 026 → 027 → 028 và database đích trước khi áp dụng chung. Lượt review chỉ chạy SQL Server local riêng, chưa chạy Azure. Không gọi migration từ start/build/request.

1. Đối chiếu baseline/schema đang có và lịch sử áp dụng. Cần 006 uploads và auth-avatar để có hai CHECK purpose chuẩn; Studio cần 007 → 008 → 012. Không chạy lại baseline/seed hoặc script local trên database chung.
2. [026-admin-studio-assets.sql](026-admin-studio-assets.sql): metadata, mặc định license pending, mapping asset và purpose studio_asset. Không tự công bố template hoặc sửa cấu hình/ID/version/mapping cũ. Định nghĩa CHECK lạ làm rollback, không bỏ qua validation.
3. [027-admin-studio-asset-media.sql](027-admin-studio-asset-media.sql): quy tắc ready cho font/ảnh và MIME/kích thước studio_asset. Chạy sau 026.
4. Chạy [028-studio-approved-template-versions.sql](028-studio-approved-template-versions.sql) trước khi phát hành code. Script đối chiếu đủ bảy mã, phiên bản, trạng thái, chín liên kết SP1–SP8 và SHA-256 cấu hình với bảng phê duyệt bên dưới. Nếu khác, dừng triển khai để rà mẫu cụ thể. Phiên bản mới vẫn mặc định pending.

Lưu thiết kế sau #49 cần migration 021 → 017 (ownership ảnh nguồn/phiên bản), SP7 cần 015/019; upload mới cần 020/022. Dùng thứ tự phụ thuộc #49 trong README, không sắp tên số để chạy mù.

## Rà script cũ

| Script | Phân loại |
| --- | --- |
| admin-assets-metadata.draft.sql | Giữ lịch sử local; bản triển khai thay bằng 026. Bản mới nhận CHECK purpose sau avatar, đã tái hiện và sửa lỗi whitelist cũ. |
| admin-assets-media-ready.draft.sql | Giữ lịch sử local; thay bằng 027 khi triển khai. |
| admin-assets-local-006.sql / admin-assets-local-studio.sql | Wrapper SQLCMD có guard DB local; không đưa vào lịch Azure. |
| admin-assets-template-names.local.sql | Bản sửa dữ liệu riêng, so khớp tên cũ chính xác; không dùng trên DB chung. Tên nào khác bản đã ghi nhận cần rà dữ liệu và bàn giao script riêng, không tự ghi đè. |
| admin-assets-media-verify.sql / admin-assets-verify.sql | Kiểm chứng local; không phải migration triển khai. |
| seed-admin-assets-local.js | Chỉ DB Assets local; đã bỏ việc tự confirmed template từ URL source. Không dùng làm seed Azure. |

## Đối chiếu local và hồ sơ phê duyệt

Clone MemoriaLab_CuongGD3_StudioVerify thành MemoriaLab_CuongGD3_PR69Schema_8a12c69e. 026/027 chạy rồi chạy lại, giữ **8 phiên bản template, 10 mapping**, ID/name/config_json/is_active và toàn bộ mapping giống trước. 21 CHECK liên quan đều trusted/enabled. Test chèn template thiếu license nhận pending rồi rollback. Không thay DB nguồn.

| Mã mẫu | Phiên bản | Sản phẩm | Nguồn hiện có (provenance) | Trạng thái và còn thiếu |
| --- | --- | --- | --- | --- |
| TPL-PS-01 | 1 | SP1; SP8 thành phần 1 | https://github.com/huytran31241023748-code/Memoria-Lab/blob/a06d70de100991afa710d61a419f09cf35e3fcab/js/studio/state.js | Người dùng đã phê duyệt 13/12/2026; QA phiên bản hiện hành confirmed, có license_source. Lưu hồ sơ nguồn cùng quyết định khi bàn giao. |
| TPL-PS-02 | 1 | SP2 | https://github.com/huytran31241023748-code/Memoria-Lab/blob/a06d70de100991afa710d61a419f09cf35e3fcab/js/studio/state.js | Người dùng đã phê duyệt 13/12/2026; QA phiên bản hiện hành confirmed, có license_source. Lưu hồ sơ nguồn cùng quyết định khi bàn giao. |
| TPL-PC-01 | 1 | SP3 | https://github.com/huytran31241023748-code/Memoria-Lab/blob/a06d70de100991afa710d61a419f09cf35e3fcab/js/studio/state.js | Người dùng đã phê duyệt 13/12/2026; QA phiên bản hiện hành confirmed, có license_source. Lưu hồ sơ nguồn cùng quyết định khi bàn giao. |
| TPL-FR-01 | 1 | SP4; SP8 thành phần 2 | https://github.com/huytran31241023748-code/Memoria-Lab/blob/a06d70de100991afa710d61a419f09cf35e3fcab/js/studio/state.js | Người dùng đã phê duyệt 13/12/2026; QA phiên bản hiện hành confirmed, có license_source. Lưu hồ sơ nguồn cùng quyết định khi bàn giao. |
| TPL-CD-01 | 1 | SP5 | https://github.com/huytran31241023748-code/Memoria-Lab/blob/a06d70de100991afa710d61a419f09cf35e3fcab/js/studio/state.js | Người dùng đã phê duyệt 13/12/2026; QA phiên bản hiện hành confirmed, có license_source. Lưu hồ sơ nguồn cùng quyết định khi bàn giao. |
| TPL-SB-01 | 2 | SP6 | https://github.com/huytran31241023748-code/Memoria-Lab/blob/066a3d302f90e978bf18cdd27d5f3954302fe7d1/backend/database/migrations/012-product-photo-scope.sql | Người dùng đã phê duyệt 13/12/2026; QA phiên bản hiện hành confirmed, có license_source. Lưu hồ sơ nguồn cùng quyết định khi bàn giao. |
| TPL-QR-01 | 1 | SP7 | https://github.com/huytran31241023748-code/Memoria-Lab/blob/a06d70de100991afa710d61a419f09cf35e3fcab/js/studio/state.js | Người dùng đã phê duyệt 13/12/2026; QA phiên bản hiện hành confirmed, có license_source. Lưu hồ sơ nguồn cùng quyết định khi bàn giao. |

TPL-SB-01 v1 lịch sử vẫn còn, pending; không xóa hoặc chuyển thiết kế cũ sang mẫu khác. Các README sticker/font/nền có căn cứ riêng cho asset nhưng chưa thay thế xác nhận license toàn template. Không suy ra đã đủ license từ việc PNG cũ tải được.

## Kiểm thử và xử lý lỗi

Test opt-in [admin-assets-migrations-local.integration.js](../../tests/admin-assets-migrations-local.integration.js) chỉ nhận DB PR69Schema local. Sau môi trường/credential ngoài repo: node --test --test-concurrency=1 backend/tests/admin-assets-migrations-local.integration.js. Các phép thử nguồn/sticker nằm trong designs-version-links-local.integration.js, cùng guard local. Cả bốn ca SQL thật đạt.

Nếu script lỗi: transaction rollback; lưu lỗi và kiểm tra dữ liệu/định nghĩa CHECK thực tế trước khi chạy lại. Không NOCHECK, không xóa dòng vi phạm. Schema thêm cột/mapping nên không có down script tự xóa; khi có dữ liệu phải lập phương án rollback riêng. SQL rollback không xóa object R2.

## Bằng chứng cần cung cấp trước khi xác nhận license

- Nếu nhóm tự tạo: Vanh/chủ mẫu Studio cần chỉ rõ người tạo, tệp/commit gốc và xác nhận toàn bộ bố cục/đồ họa là tự tạo; liệt kê thành phần lấy từ ngoài cùng giấy phép của chúng. Không dùng riêng URL repository làm xác nhận quyền.
- Nếu dùng nguồn bên ngoài: cung cấp URL gốc, tên tác giả/chủ sở hữu, bản giấy phép hoặc văn bản cho phép chỉnh sửa, in và sử dụng thương mại; ghi điều kiện ghi công, hạn chế phân phối lại và bằng chứng mua/cho phép nếu có.
- Nhóm cần chỉ định người chịu trách nhiệm duyệt quyền; chủ mẫu xác nhận nguồn/tác giả, Cường ghi license_source và quyết định đã được duyệt vào catalog, Huy chỉ rà/áp migration. Không tự coi người triển khai DB là người xác nhận license. Trước xác nhận 13/12/2026, cả bảy mẫu được ghi pending; trạng thái hiện hành theo mục phê duyệt đầu tài liệu.

Lượt tiếp theo đã thử trên PR69Integration: tạo template QA với hình học mới do test tự sinh, chỉ map SP1; catalog công khai thấy ở SP1 nhưng không ở SP2. Customer lưu/mở lại đúng template/version/canvas. Mẫu QA pending bị chặn tạo thiết kế; trạng thái license của toàn bộ TPL-* có sẵn giữ nguyên. Hai mẫu và thiết kế QA được dọn. Ca này xác nhận code chọn/lưu/mở mẫu đủ điều kiện; không chứng nhận license bảy mẫu thực tế.

## Nạp danh mục tài nguyên đóng gói

Sau migration 026–028 và khi bản web chứa đủ file của manifest, chạy [seed-studio-catalog-assets.sql](../seed-studio-catalog-assets.sql) trên DB thử riêng trước khi bàn giao Huy. Mở bằng SSMS, chọn đúng database và chạy toàn bộ file. Trên DB chưa có mã nào trong manifest, kết quả dự kiến là 29 dòng mới (24 sticker, 3 nền, 2 font). Chạy lần hai phải trả `inserted_assets = 0`. Đặt `@verify_only = 1` để đối chiếu riêng mà không ghi bảng. Kiểm tra ID, loại, đường dẫn, trạng thái và mở thử file từ bản web được triển khai.

Mã trùng khác loại hoặc thiếu mã khi verify sẽ báo lỗi. Các dòng đã được Admin đổi tên, nguồn, file, quyền hoặc trạng thái được giữ và hiện kết quả khác biệt để đối chiếu. Seed sử dụng đường dẫn tĩnh theo manifest, giữ nguyên mapping, cấu hình/phiên bản template, lịch sử thiết kế và dữ liệu upload; phần bổ sung preview còn thiếu được mô tả ngay dưới đây.

Kết quả SQL Server local ngày 14/12/2026 và thứ tự dựng DB thử được ghi tại [bàn giao tài nguyên Admin](../../../docs/ban-giao/gd3-admin-assets.md).


### Bổ sung preview mẫu và đối chiếu — 14/12/2026

Bản sửa theo yêu cầu Huy cập nhật ngay `seed-studio-catalog-assets.sql`, sau 026–028. Ngoài 29 asset, script chỉ điền preview_path đang NULL/rỗng của bảy phiên bản bootstrap khi chưa có preview_file_id, license confirmed, đúng khổ và SHA-256 cấu hình đã duyệt ở 028. Không tạo template, không đổi config_json, ID, phiên bản, mapping, license hoặc thiết kế; TPL-SB-01 v1 không nằm trong danh sách bổ sung.

Giữ nguyên preview/file đã có hoặc mẫu khác cấu hình. Bảng đối chiếu thứ hai trả `matches_manifest_preview`, `uploaded_preview`, `preview_changed`, `config_changed`, `publication_changed`, `missing_template` hoặc `missing_preview`; các dòng khác bản đóng gói cần rà riêng, không tự ghi đè. Kết quả cuối thêm `updated_template_previews`: với dữ liệu như ảnh Huy gửi (bảy mẫu confirmed đúng 028 và toàn bộ preview NULL) dự kiến 7; chạy lại phải bằng 0. Số này là kỳ vọng, chưa phải kết quả Azure.

Trước khi chạy, kiểm tra đúng database và bản sao lưu theo quy trình nhóm; mở file UTF-8. Có thể đặt `@verify_only = 1` để chỉ đọc cả assets lẫn templates. Chế độ mặc định `@verify_only = 0` ghi phần thiếu. Sau chạy, đổi sang 1 và đối chiếu lại; mở thử URL tài nguyên trên bản web cùng phiên bản. Không chạy lại baseline hoặc seed local. Script đã bật QUOTED_IDENTIFIER/ANSI_NULLS và sửa việc license_source NULL bị báo khớp.

Kiểm thử bổ sung là kiểm tra tự động dữ liệu manifest/file và các điều kiện bảo toàn trong SQL; chưa thực thi bản SQL bổ sung preview trên SQL Server/Azure trong lượt sửa này. Kết quả SQL local của bản seed gốc phía trên được giữ nguyên, không dùng làm kết quả của bản mới.
