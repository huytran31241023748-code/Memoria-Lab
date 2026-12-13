# Admin Studio Assets — hợp đồng GĐ3

Nguồn chuẩn cho thao tác quản trị là `dbo.templates`, `dbo.template_products`, `dbo.assets`, `dbo.asset_products` và `dbo.files`. `assets/studio/manifest.json` cùng file trong repo chỉ là bộ đầu vào seed ban đầu. Lưu trong Admin không sửa manifest hoặc file Git. File tải mới dùng R2 private hiện có với `files.purpose='studio_asset'`; API media chỉ đọc đúng file thuộc tài nguyên đã công bố hoặc lịch sử. Ảnh nguồn của khách giữ quyền riêng.

## API

| Endpoint | Quyền | Nội dung |
| --- | --- | --- |
| `GET /api/admin/assets` | Admin | `search,type,status,product_id,page,page_size`; trả `items,total,summary,page,page_size`. `total` theo bộ lọc, `summary` toàn kho. |
| `GET /api/admin/assets/:kind/:id` | Admin | Chi tiết, mapping, license, nguồn, file, `in_history`. `kind` là `template` hoặc `asset`. |
| `POST /api/admin/assets` | Admin | Thêm. Body gồm `request_id` UUID, `code,name,type,file_id,source_url,license_source,license_status,is_active,products`; template thêm `physical_size,template_version,config_json`. |
| `PUT /api/admin/assets/:kind/:id` | Admin | Sửa, thêm `expected_updated_at`; thay đổi config/mapping template tạo version mới và cần preview file mới. |
| `PATCH /api/admin/assets/:kind/:id/status` | Admin | `{ "is_active": false }` hoặc `true`; không xóa cứng. |
| `POST /api/admin/assets/upload` | Admin | Body file thô PNG/JPEG/WebP/TTF/OTF tối đa 10 MB; trả `file_id`. Cần R2 thật. |
| `GET /api/admin/assets/:kind/:id/media` | Admin | Preview file R2 thuộc catalog. |
| `GET /api/assets` | Công khai | Chỉ tài nguyên đang bật, license `confirmed`, file sẵn sàng; cùng phân trang/lọc. |
| `GET /api/assets/sticker/:code` | Công khai | Sticker đã bật hoặc có tham chiếu trong phiên bản thiết kế, phục vụ mở lại lịch sử. |
| `GET /api/assets/:kind/:id/media` | Công khai | Chỉ media của tài nguyên đã công bố hoặc có lịch sử. |

Lỗi trả theo `AppError` của dự án: `ASSET_FILTER_INVALID`, `ASSET_CODE_DUPLICATE`, `ASSET_CONFIG_INVALID`, `ASSET_LICENSE_INCOMPLETE`, `ASSET_MAPPING_INVALID`, `ASSET_FILE_INVALID`, `ASSET_FILE_TYPE_INVALID`, `ASSET_FILE_IN_HISTORY`, `ASSET_VERSION_CONFLICT`, `ASSET_NOT_FOUND`. Route Admin dùng phiên và role ở backend; thao tác ghi dùng kiểm tra origin.

Với tài nguyên `asset` đã có tham chiếu trong `design_version_assets`, thay `file_id` khác trả HTTP 409 `ASSET_FILE_IN_HISTORY`; Admin tạo tài nguyên với mã mới nếu cần dùng hình khác. Sửa metadata/trạng thái và giữ nguyên file vẫn được phép. Kiểm tra lịch sử nằm trong transaction ghi với khóa bảo vệ tham chiếu đồng thời; không tạo schema/phiên bản asset mới. Marker cũ như `heart-pink` chỉ ánh xạ sang mã seed đã biết `stk_heart_pink` khi ghi tham chiếu; mã tùy chỉnh và JSON thiết kế giữ nguyên. Không backfill hoặc ghi lại snapshot lịch sử.

Form chỉ tái dùng file đã upload nếu vẫn chọn đúng file đó. Chọn file khác hoặc bỏ chọn sẽ bỏ ID upload đã nhớ; đổi file khi upload đang chạy sẽ chặn lưu file cũ và yêu cầu lưu lại. Không tự xóa các file upload chưa gắn tài nguyên; xử lý file mồ côi vẫn theo chính sách lưu/xóa đã duyệt.

## Điểm nối Studio cho Vanh

`js/studio/catalog.js` tải trang `/api/assets`, đăng ký sticker theo mã và font được công bố. `js/studio/page.js` dựng lựa chọn mới từ catalog. Marker sticker trong `text_layers.content` có dạng `[[sticker:CODE]]`; `insertVersion` ghi `design_version_assets` để sticker bị tắt vẫn mở trong thiết kế cũ. `findTemplateForProduct` chỉ chọn template đang bật, license đã xác nhận và phiên bản mới nhất. Phiên bản thiết kế cũ giữ `template_id` gốc. Nền ảnh đã có trong catalog nhưng Studio hiện mới dùng nền màu; Vanh cần nối render nền ảnh và kiểm tra xuất file trước khi cho chọn trong canvas.

## Giới hạn kiểm chứng

**Cập nhật hiện hành sau cấu hình R2:** Assets 3114 đã khởi động lại bằng file local; Codex kiểm tra PUT/đọc đúng byte/xóa/xác minh đã xóa một object PNG thử 68 byte đạt, không ghi SQL trong ca kết nối. Người dùng tự thử và xác nhận upload/retry chọn file đạt; sau khi nhắc các ca tạo phiên bản template mới và chặn thay file đã có lịch sử, người dùng xác nhận đã thử đủ và đạt. Ghi nhận các luồng này đạt theo người dùng trên local; không có ảnh mới hoặc ID/response chi tiết để đối chiếu độc lập. Không suy ra Azure hoặc mọi định dạng/ca phân quyền đều đã thử. Các đoạn dưới giữ lịch sử kiểm chứng trước khi bổ sung cấu hình R2.

Sau ba bản sửa bổ sung về mã sticker/lịch sử file/retry upload, người dùng xác nhận giao diện bản mới đạt trong hội thoại. Đây là kết quả tự kiểm tra của người dùng; không có ảnh mới hoặc kết quả chi tiết từng ca/viewport. Test mã và SQL được ghi riêng trong bàn giao. Không suy ra R2/upload thật hoặc tạo phiên bản template mới đã đạt từ phản hồi giao diện này.

Ngày 12/12/2026, sau sửa năm tên template và thống nhất header Orders theo Assets, người dùng tự kiểm tra checklist giao diện local 3114 (390/768/1366 px) và xác nhận đạt trong hội thoại; bao gồm nút chuông cùng hàng tiêu đề Đơn hàng sát phải. Codex không sử dụng browser trong đợt sửa này. SQL/API thật xác nhận tên có dấu và tìm kiếm đúng; bản sửa local chạy 5 dòng rồi 0 dòng khi chạy lại. Chi tiết mốc test tự động và xác nhận giao diện cuối tại [bàn giao](../ban-giao/gd3-admin-assets.md); không dùng kết quả UI cũ bên dưới để thay bằng chứng của bản mới. R2/upload thật và phiên bản template mới vẫn chưa nghiệm thu.

Ảnh giao diện do người dùng chụp được dùng làm tham chiếu; chưa truy cập trực tiếp ba frame Figma. SQL Server local `PhuCuong\SQLEXPRESS02` / `MemoriaLab_CuongGD3_AdminAssets` đã chạy 006, 007, 008, 012, migration Assets và CHECK media; seed manifest hai lượt cho kết quả thêm 29/0 asset, không nhân bản template/mapping. Catalog công khai qua API thật trả 36 tài nguyên; Admin API Guest trả 401. Phiên Admin thật trên Cốc Cốc đã thử tìm kiếm, chi tiết, sửa và khôi phục tên, tắt/bật tài nguyên; SQL cuối khớp tên/trạng thái gốc. Năm ca lỗi đầu vào API bị từ chối đúng mã. Người dùng tự xác nhận Customer không vào mục Tài nguyên; chưa thử độc lập API Customer 403. R2 chưa có cấu hình trong môi trường local, nên chưa có bằng chứng upload/file mới hay phiên bản template mới qua UI. Không suy ra hoàn thành R2 từ SQL hoặc test nội dung file.

## Migration và license sau review PR #69

Bộ triển khai đề xuất 023/024 và ma trận tương thích nằm trong [hướng dẫn migration](../../backend/database/migrations/admin-studio-assets-deployment.md). Không triển khai draft/local lên Azure. URL source không tự cấp license; seeder local giữ template pending khi chưa có quyết định và license_source. Cả bảy template hiện hành ở DB migration thử mới còn pending, nên chưa được phép chọn mới; ID/version/config và thiết kế lịch sử không bị chuyển hoặc xóa.

## Font tải lên trong Studio

`GET /api/assets` bổ sung `font_file_id` cho font tải lên. Trường `text_layers[].font_family` dùng tên nội bộ `MLFont_<asset_id>_<file_id>` để Konva và FontFace cùng tham chiếu đúng file. Tên hiển thị trong Admin có thể đổi.

Studio đọc `GET /api/assets/asset/:id/media?font_file_id=<file_id>`. API trả 404 nếu sai file, sai loại, license chưa xác nhận hoặc font đã tắt và chưa có lịch sử. Khi lưu, mã sai định dạng trả `FONT_INVALID`. File không khớp, chưa sẵn sàng hoặc không phù hợp sản phẩm trả `FONT_UNAVAILABLE`. Font đã tắt chỉ được lưu lại trong thiết kế đã liên kết với chính font đó. Không cần migration mới.
