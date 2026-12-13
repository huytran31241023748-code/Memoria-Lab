# Migration triển khai Tài nguyên — đề xuất PR #69

## Bộ script và thứ tự

Huy rà số thứ tự 023/024 và database đích trước khi áp dụng chung. Lượt review chỉ chạy SQL Server local riêng, chưa chạy Azure. Không gọi migration từ start/build/request.

1. Đối chiếu baseline/schema đang có và lịch sử áp dụng. Cần 006 uploads và auth-avatar để có hai CHECK purpose chuẩn; Studio cần 007 → 008 → 012. Không chạy lại baseline/seed hoặc script local trên database chung.
2. [023-admin-studio-assets.sql](023-admin-studio-assets.sql): metadata, mặc định license pending, mapping asset và purpose studio_asset. Không tự công bố template hoặc sửa cấu hình/ID/version/mapping cũ. Định nghĩa CHECK lạ làm rollback, không bỏ qua validation.
3. [024-admin-studio-asset-media.sql](024-admin-studio-asset-media.sql): quy tắc ready cho font/ảnh và MIME/kích thước studio_asset. Chạy sau 023.
4. Đối chiếu catalog, license và file trước khi công bố. Chỉ xác nhận từng mẫu khi có người chịu trách nhiệm phê duyệt và license_source lưu bằng chứng phù hợp. URL source của manifest không phải giấy phép. Chưa có migration tự chuyển confirmed cho bảy template hiện hành.

Lưu thiết kế sau #49 cần migration 021 → 017 (ownership ảnh nguồn/phiên bản), SP7 cần 015/019; upload mới cần 020/022. Dùng thứ tự phụ thuộc #49 trong README, không sắp tên số để chạy mù.

## Rà script cũ

| Script | Phân loại |
| --- | --- |
| admin-assets-metadata.draft.sql | Giữ lịch sử local; bản triển khai thay bằng 023. Bản mới nhận CHECK purpose sau avatar, đã tái hiện và sửa lỗi whitelist cũ. |
| admin-assets-media-ready.draft.sql | Giữ lịch sử local; thay bằng 024 khi triển khai. |
| admin-assets-local-006.sql / admin-assets-local-studio.sql | Wrapper SQLCMD có guard DB local; không đưa vào lịch Azure. |
| admin-assets-template-names.local.sql | Bản sửa dữ liệu riêng, so khớp tên cũ chính xác; không dùng trên DB chung. Tên nào khác bản đã ghi nhận cần rà dữ liệu và bàn giao script riêng, không tự ghi đè. |
| admin-assets-media-verify.sql / admin-assets-verify.sql | Kiểm chứng local; không phải migration triển khai. |
| seed-admin-assets-local.js | Chỉ DB Assets local; đã bỏ việc tự confirmed template từ URL source. Không dùng làm seed Azure. |

## Đối chiếu local và license còn chờ

Clone MemoriaLab_CuongGD3_StudioVerify thành MemoriaLab_CuongGD3_PR69Schema_8a12c69e. 023/024 chạy rồi chạy lại, giữ **8 phiên bản template, 10 mapping**, ID/name/config_json/is_active và toàn bộ mapping giống trước. 21 CHECK liên quan đều trusted/enabled. Test chèn template thiếu license nhận pending rồi rollback. Không thay DB nguồn.

| Mã mẫu | Phiên bản | Sản phẩm | Nguồn hiện có (provenance) | Trạng thái và còn thiếu |
| --- | --- | --- | --- | --- |
| TPL-PS-01 | 1 | SP1; SP8 thành phần 1 | https://github.com/huytran31241023748-code/Memoria-Lab/blob/a06d70de100991afa710d61a419f09cf35e3fcab/js/studio/state.js | pending: thiếu xác nhận tác giả/quyền sử dụng toàn mẫu, người duyệt và license_source |
| TPL-PS-02 | 1 | SP2 | https://github.com/huytran31241023748-code/Memoria-Lab/blob/a06d70de100991afa710d61a419f09cf35e3fcab/js/studio/state.js | pending: thiếu xác nhận tác giả/quyền sử dụng toàn mẫu, người duyệt và license_source |
| TPL-PC-01 | 1 | SP3 | https://github.com/huytran31241023748-code/Memoria-Lab/blob/a06d70de100991afa710d61a419f09cf35e3fcab/js/studio/state.js | pending: thiếu xác nhận tác giả/quyền sử dụng toàn mẫu, người duyệt và license_source |
| TPL-FR-01 | 1 | SP4; SP8 thành phần 2 | https://github.com/huytran31241023748-code/Memoria-Lab/blob/a06d70de100991afa710d61a419f09cf35e3fcab/js/studio/state.js | pending: thiếu xác nhận tác giả/quyền sử dụng toàn mẫu, người duyệt và license_source |
| TPL-CD-01 | 1 | SP5 | https://github.com/huytran31241023748-code/Memoria-Lab/blob/a06d70de100991afa710d61a419f09cf35e3fcab/js/studio/state.js | pending: thiếu xác nhận tác giả/quyền sử dụng toàn mẫu, người duyệt và license_source |
| TPL-SB-01 | 2 | SP6 | https://github.com/huytran31241023748-code/Memoria-Lab/blob/066a3d302f90e978bf18cdd27d5f3954302fe7d1/backend/database/migrations/012-product-photo-scope.sql | pending: thiếu xác nhận tác giả/quyền sử dụng toàn mẫu, người duyệt và license_source |
| TPL-QR-01 | 1 | SP7 | https://github.com/huytran31241023748-code/Memoria-Lab/blob/a06d70de100991afa710d61a419f09cf35e3fcab/js/studio/state.js | pending: thiếu xác nhận tác giả/quyền sử dụng toàn mẫu, người duyệt và license_source |

TPL-SB-01 v1 lịch sử vẫn còn, pending; không xóa hoặc chuyển thiết kế cũ sang mẫu khác. Các README sticker/font/nền có căn cứ riêng cho asset nhưng chưa thay thế xác nhận license toàn template. Không suy ra đã đủ license từ việc PNG cũ tải được.

## Kiểm thử và xử lý lỗi

Test opt-in [admin-assets-migrations-local.integration.js](../../tests/admin-assets-migrations-local.integration.js) chỉ nhận DB PR69Schema local. Sau môi trường/credential ngoài repo: node --test --test-concurrency=1 backend/tests/admin-assets-migrations-local.integration.js. Các phép thử nguồn/sticker nằm trong designs-version-links-local.integration.js, cùng guard local. Cả bốn ca SQL thật đạt.

Nếu script lỗi: transaction rollback; lưu lỗi và kiểm tra dữ liệu/định nghĩa CHECK thực tế trước khi chạy lại. Không NOCHECK, không xóa dòng vi phạm. Schema thêm cột/mapping nên không có down script tự xóa; khi có dữ liệu phải lập phương án rollback riêng. SQL rollback không xóa object R2.

## Bằng chứng cần cung cấp trước khi xác nhận license

- Nếu nhóm tự tạo: Vanh/chủ mẫu Studio cần chỉ rõ người tạo, tệp/commit gốc và xác nhận toàn bộ bố cục/đồ họa là tự tạo; liệt kê thành phần lấy từ ngoài cùng giấy phép của chúng. Không dùng riêng URL repository làm xác nhận quyền.
- Nếu dùng nguồn bên ngoài: cung cấp URL gốc, tên tác giả/chủ sở hữu, bản giấy phép hoặc văn bản cho phép chỉnh sửa, in và sử dụng thương mại; ghi điều kiện ghi công, hạn chế phân phối lại và bằng chứng mua/cho phép nếu có.
- Nhóm cần chỉ định người chịu trách nhiệm duyệt quyền; chủ mẫu xác nhận nguồn/tác giả, Cường ghi license_source và quyết định đã được duyệt vào catalog, Huy chỉ rà/áp migration. Không tự coi người triển khai DB là người xác nhận license. Chưa có xác nhận mới nên cả bảy mẫu tiếp tục pending.

Lượt tiếp theo đã thử trên PR69Integration: tạo template QA với hình học mới do test tự sinh, chỉ map SP1; catalog công khai thấy ở SP1 nhưng không ở SP2. Customer lưu/mở lại đúng template/version/canvas. Mẫu QA pending bị chặn tạo thiết kế; trạng thái license của toàn bộ TPL-* có sẵn giữ nguyên. Hai mẫu và thiết kế QA được dọn. Ca này xác nhận code chọn/lưu/mở mẫu đủ điều kiện; không chứng nhận license bảy mẫu thực tế.
