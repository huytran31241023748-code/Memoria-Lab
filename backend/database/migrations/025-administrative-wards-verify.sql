-- 025 · Vũ Huy · Phần 3/3 KIỂM TRA (chỉ SELECT, không ghi dữ liệu).
-- Dữ liệu: Cục Thống kê, Web Service danh mục ĐVHC https://danhmuchanhchinh.nso.gov.vn/DMDVHC.asmx
--   (DanhMucTinh, DanhMucPhuongXa) với DenNgay = 13/12/2026; tải lúc 2026-12-13T16:34:33+0700. Phiên bản: NSO-2026-12-13.
--   34 tỉnh/thành; 3321 đơn vị cấp xã: 709 phường, 2599 xã, 13 đặc khu.
--   Đối chiếu độc lập với github.com/HuyChuong/vietnam-administrative-units (bản 2026-11-02, hiệu lực 20/09/2026):
--   trùng 100% mã xã và quan hệ tỉnh–xã; khác 25 tên chỉ ở cách viết dấu (Hoà/Hòa, ’/'), giữ nguyên chữ của Cục Thống kê.
-- Mong đợi: mọi dòng ở cột problem_rows = 0; resultset cuối liệt kê số xã từng tỉnh (expected = actual).
SET NOCOUNT ON;
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON; -- sqlcmd mặc định OFF, bật như quy ước của baseline

-- Chặn chạy sai bảng mã: tệp là UTF-8 (không BOM). Đọc sai (vd sqlcmd thiếu -f 65001) thì tên tiếng Việt bị hỏng.
IF UNICODE(N'ư') <> 432 OR LEN(N'Phường') <> 6
    THROW 52520, N'Dừng: tệp SQL bị đọc sai bảng mã. Mở/chạy dưới dạng UTF-8 (sqlcmd thêm -f 65001; SSMS: File > Open > Open With... > SQL Query Editor with Encoding > UTF-8).', 1;
PRINT CONCAT(N'Kiểm tra trên database: ', DB_NAME(), N' | máy chủ: ', @@SERVERNAME);
IF OBJECT_ID(N'dbo.wards', N'U') IS NULL
    THROW 52521, N'Chưa có dbo.wards. Chạy 025-administrative-wards.sql và 025-administrative-wards-seed.sql trước.', 1;

DECLARE @expected TABLE (province_code VARCHAR(10) PRIMARY KEY, ward_count INT NOT NULL);
INSERT INTO @expected (province_code, ward_count) VALUES
    ('01', 126),
    ('04', 56),
    ('08', 124),
    ('11', 45),
    ('12', 38),
    ('14', 75),
    ('15', 99),
    ('19', 92),
    ('20', 65),
    ('22', 54),
    ('24', 99),
    ('25', 148),
    ('31', 114),
    ('33', 104),
    ('37', 129),
    ('38', 166),
    ('40', 130),
    ('42', 69),
    ('44', 78),
    ('46', 40),
    ('48', 94),
    ('51', 96),
    ('52', 135),
    ('56', 65),
    ('66', 102),
    ('68', 124),
    ('75', 95),
    ('79', 168),
    ('80', 96),
    ('82', 102),
    ('86', 124),
    ('91', 102),
    ('92', 103),
    ('96', 64);

SELECT check_name, problem_rows FROM (
    SELECT 1 AS ord, N'01 Tổng xã hiện hành khác 3321' AS check_name,
           ABS((SELECT COUNT(*) FROM dbo.wards WHERE is_active = 1) - 3321) AS problem_rows
    UNION ALL SELECT 2, N'02 Số phường khác 709', ABS((SELECT COUNT(*) FROM dbo.wards WHERE is_active = 1 AND unit_type = N'Phường') - 709)
    UNION ALL SELECT 3, N'03 Số xã khác 2599', ABS((SELECT COUNT(*) FROM dbo.wards WHERE is_active = 1 AND unit_type = N'Xã') - 2599)
    UNION ALL SELECT 4, N'04 Số đặc khu khác 13', ABS((SELECT COUNT(*) FROM dbo.wards WHERE is_active = 1 AND unit_type = N'Đặc khu') - 13)
    UNION ALL SELECT 5, N'05 Tỉnh có số xã khác danh mục', (SELECT COUNT(*) FROM @expected e
           WHERE e.ward_count <> (SELECT COUNT(*) FROM dbo.wards w WHERE w.province_code = e.province_code AND w.is_active = 1))
    UNION ALL SELECT 6, N'06 Xã mồ côi (không có tỉnh)', (SELECT COUNT(*) FROM dbo.wards w WHERE NOT EXISTS (SELECT 1 FROM dbo.provinces p WHERE p.province_code = w.province_code))
    UNION ALL SELECT 7, N'07 Xã hiện hành thuộc tỉnh ngoài 34 mã', (SELECT COUNT(*) FROM dbo.wards w WHERE w.is_active = 1 AND NOT EXISTS (SELECT 1 FROM @expected e WHERE e.province_code = w.province_code))
    UNION ALL SELECT 8, N'08 Mã xã sai định dạng 5 chữ số', (SELECT COUNT(*) FROM dbo.wards WHERE ward_code NOT LIKE '[0-9][0-9][0-9][0-9][0-9]')
    UNION ALL SELECT 9, N'09 Tên xã không bắt đầu bằng loại đơn vị', (SELECT COUNT(*) FROM dbo.wards WHERE name NOT LIKE unit_type + N' %')
    UNION ALL SELECT 10, N'10 Tên trùng trong cùng tỉnh', (SELECT COUNT(*) FROM (SELECT province_code, name FROM dbo.wards GROUP BY province_code, name HAVING COUNT(*) > 1) x)
    UNION ALL SELECT 11, N'11 Tỉnh thiếu tên chính thức/loại', (SELECT COUNT(*) FROM dbo.provinces p JOIN @expected e ON e.province_code = p.province_code WHERE p.official_name IS NULL OR p.unit_type IS NULL)
    UNION ALL SELECT 12, N'12 Tỉnh hiện hành mất vùng giao hàng Z1/Z2/Z3', (SELECT COUNT(*) FROM @expected e
           WHERE NOT EXISTS (SELECT 1 FROM dbo.provinces p WHERE p.province_code = e.province_code AND p.zone_code IN ('Z1', 'Z2', 'Z3')))
    UNION ALL SELECT 13, N'13 Phân vùng khác Z1=1/Z2=7/Z3=26', CASE WHEN
           (SELECT COUNT(*) FROM dbo.provinces p JOIN @expected e ON e.province_code = p.province_code WHERE p.zone_code = 'Z1') = 1
           AND (SELECT COUNT(*) FROM dbo.provinces p JOIN @expected e ON e.province_code = p.province_code WHERE p.zone_code = 'Z2') = 7
           AND (SELECT COUNT(*) FROM dbo.provinces p JOIN @expected e ON e.province_code = p.province_code WHERE p.zone_code = 'Z3') = 26 THEN 0 ELSE 1 END
    UNION ALL SELECT 14, N'14 Thiếu ràng buộc/chỉ mục 025', 6 - (
           (SELECT COUNT(*) FROM sys.foreign_keys WHERE name IN (N'FK_wards_province', N'FK_orders_ward_province') AND is_disabled = 0 AND is_not_trusted = 0)
         + (SELECT COUNT(*) FROM sys.key_constraints WHERE name IN (N'UQ_wards_province_ward', N'UQ_wards_province_name'))
         + (SELECT COUNT(*) FROM sys.indexes WHERE name IN (N'IX_wards_province_active', N'IX_orders_ward_code')))
    UNION ALL SELECT 15, N'15 Đơn có ward_code không thuộc tỉnh của đơn', (SELECT COUNT(*) FROM dbo.orders o
           WHERE o.ward_code IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.wards w WHERE w.ward_code = o.ward_code AND w.province_code = o.province_code))
) c ORDER BY ord;

-- Tham khảo (không phải lỗi): đơn cũ chưa có ward_code vẫn giữ district/ward dạng chữ để hiển thị.
SELECT N'Tham khảo: đơn chưa có ward_code (đơn trước 025)' AS info, COUNT(*) AS so_don FROM dbo.orders WHERE ward_code IS NULL;
SELECT N'Tham khảo: xã đã ngừng dùng (is_active = 0, giữ cho đơn cũ)' AS info, COUNT(*) AS so_xa FROM dbo.wards WHERE is_active = 0;

SELECT e.province_code, p.name AS province, p.official_name, p.zone_code, e.ward_count AS expected,
       (SELECT COUNT(*) FROM dbo.wards w WHERE w.province_code = e.province_code AND w.is_active = 1) AS actual
FROM @expected e LEFT JOIN dbo.provinces p ON p.province_code = e.province_code
ORDER BY e.province_code;
