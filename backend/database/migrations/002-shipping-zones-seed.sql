/* =====================================================================================
   002-shipping-zones-seed.sql — NẠP DỮ LIỆU DANH MỤC: ba vùng giao hàng Z1/Z2/Z3 (Vũ Huy)
   -------------------------------------------------------------------------------------
   Loại script : Nạp dữ liệu danh mục. Không thay đổi cấu trúc.
   Số thứ tự   : TẠM, Huy thống nhất khi gộp. Chạy SAU 001-shipping-payments-schema.sql.
   Nguồn       : hợp đồng dữ liệu GĐ2 (Z1 TP.HCM; Z2 miền Nam còn lại; Z3 miền Trung,
                 Tây Nguyên và miền Bắc, gồm Lâm Đồng).
   Chạy lại    : AN TOÀN. Vùng đã có cùng tên thì bỏ qua. Vùng đã có nhưng KHÁC tên -> THROW,
                 rollback, không ghi đè (Huy quyết định sửa).
   ===================================================================================== */
SET XACT_ABORT ON;
SET NOCOUNT ON;

IF OBJECT_ID(N'dbo.shipping_zones', N'U') IS NULL
  THROW 51200, N'Dừng: chưa có bảng shipping_zones. Chạy 001-shipping-payments-schema.sql trước.', 1;

DECLARE @zones TABLE (zone_code VARCHAR(10) PRIMARY KEY, zone_name NVARCHAR(100), description NVARCHAR(255));
INSERT INTO @zones VALUES
  ('Z1', N'TP. Hồ Chí Minh', N'Nội thành phố, nơi gửi hàng'),
  ('Z2', N'Miền Nam (trừ TP. Hồ Chí Minh)', N'Các tỉnh/thành miền Nam còn lại'),
  ('Z3', N'Miền Trung, Tây Nguyên và miền Bắc', N'Gồm Lâm Đồng');

BEGIN TRANSACTION;

IF EXISTS (SELECT 1 FROM dbo.shipping_zones s JOIN @zones z ON z.zone_code = s.zone_code WHERE s.zone_name <> z.zone_name)
  THROW 51201, N'Dừng: vùng đã có nhưng tên khác dữ liệu chuẩn. Không ghi đè; Huy đối chiếu trước.', 1;

INSERT INTO dbo.shipping_zones (zone_code, zone_name, description)
SELECT z.zone_code, z.zone_name, z.description
FROM @zones z
WHERE NOT EXISTS (SELECT 1 FROM dbo.shipping_zones s WITH (UPDLOCK, HOLDLOCK) WHERE s.zone_code = z.zone_code);

COMMIT TRANSACTION;

/* Xác minh (chỉ đọc). Mong đợi: 3 dòng Z1, Z2, Z3. */
SELECT zone_code, zone_name FROM dbo.shipping_zones WHERE zone_code IN ('Z1', 'Z2', 'Z3') ORDER BY zone_code;
