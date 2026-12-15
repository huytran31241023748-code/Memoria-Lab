# Khai báo sử dụng AI — GĐ3: Verify tài nguyên Studio và SQL

- Người phụ trách: Lâm Phú Cường.
- Công cụ: Copilot SDK trong VS Code.
- Yêu cầu: đồng bộ tài nguyên Studio và xác minh cấu hình file/SQL; không sửa engine Studio, không seed 29 asset vào database dùng chung.
- AI hỗ trợ đối chiếu migration 012 với manifest, giữ SP6 v1 làm lịch sử, thêm cấu hình và preview SP6 v2, cập nhật [trình kiểm tra manifest](../../../scripts/verify-studio-assets.cjs), [SQL verify chỉ đọc](../../../backend/database/verify-studio-templates-assets.sql), test và [README templates](../../../assets/studio/templates/README.md).
- Quyền sử dụng tài nguyên do chủ tài nguyên xác nhận. Verifier kiểm tra metadata nguồn/quyền và tệp được khai báo; không thay thế quyết định quyền hoặc thẩm định pháp lý.
- Mapping đối chiếu theo product/component trong seed baseline; chuẩn hóa hậu tố `cm` khi so khổ `5x15cm`/`10x15cm` với cách ghi `5x15`/`10x15`, không sửa dữ liệu nguồn.

## Kết quả đã kiểm chứng

- `node ai-development-skills/scripts/verify-installation.cjs`: đạt — Superpowers 7.0.2, 15 skills; upstream hashes và 2 native discovery copies hợp lệ. 244 tệp skill có checksum khớp HEAD/index; làm mới index không tạo diff nội dung.
- `node scripts/verify-studio-assets.cjs`: đạt — 7 template, 29 asset, 9 mapping; SP6 catalog hiện hành là v2, cấu hình/preview/resource/license tồn tại, SP8 có hai mapping.
- `node --test backend/tests/studio-assets-verify.test.js`: 16 pass, 0 fail, 0 skipped, 0 todo.
- `npm.cmd run check`: đạt — 489 tệp JavaScript, 1018 liên kết, 368 tệp có trách nhiệm, 48 dòng thành viên/giai đoạn, 230 mục báo cáo.
- `npm.cmd run build`: đạt — tạo `public/` gồm 292 tệp; `sb-01-v2.json` và `sb-01-v2.preview.svg` có trong output.
- Runtime Node là v26.13.1; repo khai báo `engines.node` là `24.x`. Máy hiện tại không có Node 24 để chạy đối chiếu.
- SQL Server local `PhuCuong\SQLEXPRESS02`, SQL Server 2022 Express 16.0.1000.6; database thử riêng `MemoriaLab_CuongGD3_StudioVerify`. Baseline, schema verify, seed và migrations 007/008/012 chạy theo thứ tự README; seed/migrations chạy lại đạt. SQL verify sau rollback exit 0: 7 template hiện hành, 5 component, 9 mapping và SP8 đều đạt; SP6 v2 đúng ba vùng; SP7 có QR độc lập; SP6 v1 được giữ với 4 ảnh và báo `HISTORICAL_PRESENT`.
- SQL thống kê 0 asset row và 0 file row (`NO_ASSET_DATA`); 29 asset chưa seed vào DB theo đúng phạm vi. Đã thử dữ liệu lệch SP6 v2 trong transaction, verifier phát hiện mismatch và transaction được rollback.
- Thử `sb-01-v2.preview.svg` qua HTTP local bằng thẻ `img`: trình duyệt không hiển thị các tham chiếu asset ngoài. Đã nhúng nền/sticker bằng data URI, giữ `data-source` để verifier kiểm tra provenance; chụp lại sau build và xác nhận nền, sticker cùng ba vùng ảnh hiển thị. Đây là preview tĩnh, không nghiệm thu engine Studio hoặc thao tác người dùng.

## Giới hạn

- Chưa có kết quả chạy bằng Node 24; các lệnh Node/npm ở trên dùng v26.13.1.
- Chỉ xác minh SQL Server local và database thử riêng; không kết nối hoặc thay đổi Azure, không seed asset và không xác nhận dịch vụ file thực.
- JSON template không lặp `physical_size`/canvas; verifier đối chiếu khổ theo manifest, vùng cấu hình trong canvas và geometry SP6 v2 theo migration 012.
- Công việc chỉ thuộc tài nguyên, metadata và verifier; engine/chụp/chỉnh ảnh vẫn thuộc Vanh. Vanh có thể dùng `TPL-SB-01` v2, `sb-01-v2.json`; SP8 gồm mapping component 1 → `TPL-PS-01` v1 và component 2 → `TPL-FR-01` v1. Chạy kiểm tra file bằng `node scripts/verify-studio-assets.cjs`; SQL verifier chỉ đọc nằm ở `backend/database/verify-studio-templates-assets.sql`.

Bổ sung bằng Codex: đối chiếu schema 026 và manifest để viết seed SQL danh mục 29 tài nguyên cùng chế độ verify và hướng dẫn chạy lại. Đối chiếu tĩnh từng mã, metadata và đường dẫn. Ngày 14/12/2026, Codex đã chạy trên SQL Server Express local với DB thử mới sau migration 026. Hai lượt nạp thêm lần lượt 29 và 0 dòng. Lượt verify-only khớp 29/29 mã. Chi tiết tại docs/ban-giao/gd3-admin-assets.md.


## 14/12/2026 · Bổ sung theo yêu cầu Huy

ChatGPT hỗ trợ sửa ngay file seed của Cường: bật SET options, đối chiếu NULL license_source và bổ sung có điều kiện preview của bảy mẫu bootstrap theo manifest/hash 028. Không đổi tác giả/lịch sử commit gốc; đây là lượt hỗ trợ Huy rà triển khai chung. Kiểm thử cấu trúc SQL, dữ liệu manifest và file repo; chưa chạy bản bổ sung trên SQL Server/Azure, chưa ghi dữ liệu chung.
