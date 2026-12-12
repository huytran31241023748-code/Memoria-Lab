# Template Studio

`manifest.json` là danh mục hiện hành gồm 7 template và 9 mapping sản phẩm–thành phần. SP6 hiện hành là `TPL-SB-01` phiên bản 2, cấu hình `sb-01-v2.json`, khổ A5 300 ppi với ba vùng ảnh. `sb-01.json` và preview v1 được giữ nguyên ngoài danh mục hiện hành để các thiết kế lịch sử tiếp tục tham chiếu đúng phiên bản.

Các template hiện dùng nền màu `#F7EEE8`. Mỗi vùng ảnh và vùng QR được khai báo riêng trong cấu hình; preview chỉ dùng để xem bố cục, không phải tệp in.

## Preview SP6 v2

`sb-01-v2.preview.svg` mô tả ba vùng ảnh A5 xếp dọc theo tọa độ của migration 012. Nền A5 và sticker của dự án được nhúng dưới dạng data URI để thumbnail hiển thị đúng khi SVG được dùng qua thẻ `img`; thuộc tính `data-source` giữ liên kết provenance tới asset cục bộ có `license_status: "confirmed"` trong manifest. Preview kết hợp các mảng minh họa dạng vector, không dùng ảnh khách hàng hay ảnh gallery đang chờ nhóm xác nhận quyền.

## Thứ tự SQL

Trên một database thử local mới, chạy theo thứ tự:

1. [create-tables.sql](../../../backend/database/create-tables.sql)
2. [verify-schema.sql](../../../backend/database/verify-schema.sql)
3. [seed.sql](../../../backend/database/seed.sql)
4. [007-studio-template-seed.sql](../../../backend/database/migrations/007-studio-template-seed.sql)
5. [008-studio-template-background-value.sql](../../../backend/database/migrations/008-studio-template-background-value.sql)
6. [012-product-photo-scope.sql](../../../backend/database/migrations/012-product-photo-scope.sql)
7. [verify-studio-templates-assets.sql](../../../backend/database/verify-studio-templates-assets.sql) — chỉ đọc.

Trên database đã có baseline, seed, 007 và 008 thì không chạy lại baseline/seed; chạy 012 rồi SQL verify. Migration 012 giữ SP6 v1 và thêm v2. SQL verify đối chiếu phiên bản hiện hành theo mã/version, báo riêng SP6 v1 lịch sử, quy cách SP4/SP6/SP7/SP8, mapping, nền, vùng ảnh/QR và liên kết file. Nó không giả định tổng số template/mapping trong DB.

`assets` và `files` có cấu trúc trong baseline nhưng 29 tài nguyên chưa được nạp vào database ở bước này. Kết quả `NO_ASSET_DATA` là trạng thái dự kiến cho đến phần triển khai catalog/metadata tiếp theo; không được coi đó là xác minh liên kết asset thành công. Azure không được thay đổi trong lượt này.

## Kết quả xác minh SQL local

Đã chạy trên SQL Server 2022 Express local (`PhuCuong\SQLEXPRESS02`), database thử riêng `MemoriaLab_CuongGD3_StudioVerify`. Baseline, `verify-schema.sql`, seed và migrations 007/008/012 đã chạy theo thứ tự trên; seed và các migration được chạy lại để kiểm tra khả năng chạy lại. Sau kiểm tra mismatch có kiểm soát trong transaction, dữ liệu đã rollback và SQL verifier chạy lại với exit code 0.

Kết quả: 7 template hiện hành, geometry SP6 v2, vùng QR SP7, 5 component, 9 mapping và hai component SP8 đều khớp; SP6 v1 còn nguyên là phiên bản lịch sử với 4 ảnh. Database có 0 asset row và 0 file row nên báo `NO_ASSET_DATA`, đúng phạm vi chưa seed 29 asset. Chỉ database local được dùng; không kiểm tra hoặc thay đổi Azure.

## Kiểm tra local

Từ thư mục gốc repository:

```sh
node scripts/verify-studio-assets.cjs
node --test backend/tests/studio-assets-verify.test.js
npm.cmd run check
npm.cmd run build
```

Sau build, kiểm tra `public/assets/studio/templates/sb-01-v2.json` và `public/assets/studio/templates/sb-01-v2.preview.svg`, cùng các tài nguyên được SVG tham chiếu.
