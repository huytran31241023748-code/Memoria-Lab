/* =====================================================================================
   003-provinces-zone-seed.sql — NẠP DỮ LIỆU DANH MỤC: 34 tỉnh/thành và vùng giao hàng (Vũ Huy)
   -------------------------------------------------------------------------------------
   Loại script : Nạp dữ liệu danh mục. Không thay đổi cấu trúc.
   Số thứ tự   : TẠM, Huy thống nhất khi gộp. Chạy SAU 002-shipping-zones-seed.sql.

   *** CHƯA CHẠY ĐƯỢC: CÒN CHỜ MÃ TỈNH ***
   Cột province_code bên dưới đang để NULL vì nhóm CHƯA có danh mục mã tỉnh/thành đã duyệt
   (đặc tả GĐ1 giao Yến cung cấp danh mục mã 34 tỉnh/thành; địa chỉ của Quang dùng cùng mã).
   Không tự tạo mã tỉnh. Khi có danh mục: điền province_code (và chỉnh `name` cho khớp tên
   trong danh mục) rồi mới chạy. Còn NULL thì script dừng bằng THROW, không ghi gì.

   Phân vùng: theo danh sách tỉnh/thành trong đặc tả GĐ1 của Vũ Huy (1 + 7 + 26 = 34) và hợp
   đồng dữ liệu GĐ2 (Lâm Đồng thuộc Z3). Huy xác nhận phân vùng trước khi áp dụng.

   Chạy lại    : AN TOÀN. Tỉnh đã có cùng mã, cùng vùng -> bỏ qua. Đã có nhưng khác vùng hoặc
                 trùng tên với mã khác -> THROW, rollback, không ghi đè.
   ===================================================================================== */
SET XACT_ABORT ON;
SET NOCOUNT ON;

IF OBJECT_ID(N'dbo.provinces', N'U') IS NULL
  THROW 51300, N'Dừng: chưa có bảng provinces. Chạy 001-shipping-payments-schema.sql trước.', 1;
IF (SELECT COUNT(*) FROM dbo.shipping_zones WHERE zone_code IN ('Z1', 'Z2', 'Z3')) <> 3
  THROW 51301, N'Dừng: chưa đủ vùng Z1/Z2/Z3. Chạy 002-shipping-zones-seed.sql trước.', 1;

DECLARE @map TABLE (province_code VARCHAR(10) NULL, name NVARCHAR(100) NOT NULL PRIMARY KEY, zone_code VARCHAR(10) NOT NULL);
INSERT INTO @map (province_code, name, zone_code) VALUES
  -- Z1 (1)
  (NULL, N'TP. Hồ Chí Minh', 'Z1'),
  -- Z2 (7)
  (NULL, N'Đồng Nai', 'Z2'), (NULL, N'Tây Ninh', 'Z2'), (NULL, N'Cần Thơ', 'Z2'), (NULL, N'Vĩnh Long', 'Z2'),
  (NULL, N'Đồng Tháp', 'Z2'), (NULL, N'Cà Mau', 'Z2'), (NULL, N'An Giang', 'Z2'),
  -- Z3 (26)
  (NULL, N'Hà Nội', 'Z3'), (NULL, N'Huế', 'Z3'), (NULL, N'Hải Phòng', 'Z3'), (NULL, N'Đà Nẵng', 'Z3'),
  (NULL, N'Lai Châu', 'Z3'), (NULL, N'Điện Biên', 'Z3'), (NULL, N'Sơn La', 'Z3'), (NULL, N'Lạng Sơn', 'Z3'),
  (NULL, N'Quảng Ninh', 'Z3'), (NULL, N'Cao Bằng', 'Z3'), (NULL, N'Tuyên Quang', 'Z3'), (NULL, N'Lào Cai', 'Z3'),
  (NULL, N'Thái Nguyên', 'Z3'), (NULL, N'Phú Thọ', 'Z3'), (NULL, N'Bắc Ninh', 'Z3'), (NULL, N'Hưng Yên', 'Z3'),
  (NULL, N'Ninh Bình', 'Z3'), (NULL, N'Thanh Hóa', 'Z3'), (NULL, N'Nghệ An', 'Z3'), (NULL, N'Hà Tĩnh', 'Z3'),
  (NULL, N'Quảng Trị', 'Z3'), (NULL, N'Quảng Ngãi', 'Z3'), (NULL, N'Gia Lai', 'Z3'), (NULL, N'Đắk Lắk', 'Z3'),
  (NULL, N'Khánh Hòa', 'Z3'), (NULL, N'Lâm Đồng', 'Z3');

/* ---------- Kiểm tra dữ liệu đầu vào ---------- */
IF EXISTS (SELECT 1 FROM @map WHERE province_code IS NULL)
  THROW 51302, N'Dừng: còn tỉnh/thành chưa có province_code. Chờ danh mục mã tỉnh đã duyệt (Yến), không tự tạo mã.', 1;
IF (SELECT COUNT(*) FROM @map) <> 34
   OR (SELECT COUNT(*) FROM @map WHERE zone_code = 'Z1') <> 1
   OR (SELECT COUNT(*) FROM @map WHERE zone_code = 'Z2') <> 7
   OR (SELECT COUNT(*) FROM @map WHERE zone_code = 'Z3') <> 26
  THROW 51303, N'Dừng: phân vùng phải đủ 34 tỉnh/thành (Z1 1, Z2 7, Z3 26).', 1;
IF EXISTS (SELECT province_code FROM @map GROUP BY province_code HAVING COUNT(*) > 1)
   OR EXISTS (SELECT 1 FROM @map WHERE province_code NOT LIKE '%[A-Za-z0-9]%' OR province_code LIKE '%[^A-Za-z0-9]%')
  THROW 51304, N'Dừng: province_code trùng hoặc không phải chữ/số (code chỉ nhận ^[A-Za-z0-9]{1,10}$).', 1;

BEGIN TRANSACTION;

IF EXISTS (SELECT 1 FROM dbo.provinces p WITH (UPDLOCK, HOLDLOCK) JOIN @map m ON m.province_code = p.province_code WHERE p.zone_code <> m.zone_code)
  THROW 51305, N'Dừng: tỉnh/thành đã có nhưng thuộc vùng khác. Không ghi đè; Huy đối chiếu trước.', 1;
IF EXISTS (SELECT 1 FROM dbo.provinces p JOIN @map m ON m.name = p.name WHERE p.province_code <> m.province_code)
  THROW 51306, N'Dừng: tên tỉnh/thành đã có với mã khác. Không ghi đè; Huy đối chiếu trước.', 1;

INSERT INTO dbo.provinces (province_code, name, zone_code)
SELECT m.province_code, m.name, m.zone_code
FROM @map m
WHERE NOT EXISTS (SELECT 1 FROM dbo.provinces p WHERE p.province_code = m.province_code);

COMMIT TRANSACTION;

/* Xác minh (chỉ đọc). Mong đợi: Z1 = 1, Z2 = 7, Z3 = 26; Lâm Đồng thuộc Z3. */
SELECT zone_code, COUNT(*) AS province_count FROM dbo.provinces GROUP BY zone_code ORDER BY zone_code;
SELECT province_code, name, zone_code FROM dbo.provinces WHERE name IN (N'TP. Hồ Chí Minh', N'Cần Thơ', N'Lâm Đồng', N'Hà Nội');
