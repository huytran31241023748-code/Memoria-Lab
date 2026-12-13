-- 025 · Vũ Huy · Phần 1/3 CẤU TRÚC: danh mục phường/xã/đặc khu theo 34 tỉnh/thành (sau sắp xếp 2025).
-- Số 025: main 7a6151a đã có 023; các PR đang mở dùng 023/024 (#69, #78); không trùng số nào (rà 13/12/2026).
-- Dữ liệu: Cục Thống kê, Web Service danh mục ĐVHC https://danhmuchanhchinh.nso.gov.vn/DMDVHC.asmx
--   (DanhMucTinh, DanhMucPhuongXa) với DenNgay = 13/12/2026; tải lúc 2026-12-13T16:34:33+0700. Phiên bản: NSO-2026-12-13.
--   34 tỉnh/thành; 3321 đơn vị cấp xã: 709 phường, 2599 xã, 13 đặc khu.
--   Đối chiếu độc lập với github.com/HuyChuong/vietnam-administrative-units (bản 2026-11-02, hiệu lực 20/09/2026):
--   trùng 100% mã xã và quan hệ tỉnh–xã; khác 25 tên chỉ ở cách viết dấu (Hoà/Hòa, ’/'), giữ nguyên chữ của Cục Thống kê.
-- Thay đổi (chỉ bổ sung, tương thích ngược):
--   1. Bảng mới dbo.wards: mã xã chính thức (chuỗi 5 số, giữ số 0 đầu), tỉnh trực thuộc (FK provinces), tên, loại.
--   2. dbo.provinces: thêm official_name, unit_type (NULL). KHÔNG đổi province_code, name, zone_code
--      (giữ nguyên quan hệ tỉnh – vùng giao hàng Z1/Z2/Z3 và biểu phí).
--   3. dbo.orders: thêm ward_code (NULL) + FK (province_code, ward_code) -> wards để phường/xã phải thuộc đúng tỉnh.
--      Đơn cũ giữ nguyên district/ward dạng chữ, ward_code = NULL; không suy đoán, không cập nhật đơn lịch sử.
-- Không DROP, không TRUNCATE, không xóa dữ liệu, không tạo database/tài khoản, không có lệnh USE.
-- Chạy lại được (IF NOT EXISTS). Lỗi thì rollback toàn bộ.
-- Chạy sau baseline create-tables.sql + seed.sql (đã có 34 tỉnh). Sau đó: 025-...-seed.sql, rồi 025-...-verify.sql.
-- Khôi phục: khi lùi backend có thể giữ bảng/cột (không ảnh hưởng luồng cũ).
SET NOCOUNT ON;
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON; -- sqlcmd mặc định OFF, bật như quy ước của baseline
SET XACT_ABORT ON;

-- Chặn chạy sai bảng mã: tệp là UTF-8 (không BOM). Đọc sai (vd sqlcmd thiếu -f 65001) thì tên tiếng Việt bị hỏng.
IF UNICODE(N'ư') <> 432 OR LEN(N'Phường') <> 6
    THROW 52500, N'Dừng: tệp SQL bị đọc sai bảng mã. Mở/chạy dưới dạng UTF-8 (sqlcmd thêm -f 65001; SSMS: File > Open > Open With... > SQL Query Editor with Encoding > UTF-8).', 1;
PRINT CONCAT(N'Đang chạy trên database: ', DB_NAME(), N' | máy chủ: ', @@SERVERNAME);
IF DB_NAME() IN (N'master', N'model', N'msdb', N'tempdb')
    THROW 52501, N'Dừng: chọn database của Memoria Lab trước khi chạy (không chạy trên database hệ thống).', 1;
IF OBJECT_ID(N'dbo.provinces', N'U') IS NULL OR OBJECT_ID(N'dbo.orders', N'U') IS NULL
    THROW 52502, N'Dừng: cần baseline Memoria Lab có dbo.provinces và dbo.orders.', 1;
IF NOT EXISTS (SELECT 1 FROM sys.extended_properties WHERE class = 0 AND name = N'MemoriaLabBaseline')
    THROW 52503, N'Dừng: database chưa có dấu baseline MemoriaLabBaseline. Không chạy trên database lạ.', 1;
IF COL_LENGTH(N'dbo.orders', N'province_code') IS NULL
    THROW 52504, N'Dừng: dbo.orders thiếu province_code.', 1;

BEGIN TRY
    BEGIN TRANSACTION;

    IF OBJECT_ID(N'dbo.wards', N'U') IS NULL
    BEGIN
        CREATE TABLE dbo.wards (
            ward_code      VARCHAR(10)   NOT NULL CONSTRAINT PK_wards PRIMARY KEY,
            province_code  VARCHAR(10)   NOT NULL CONSTRAINT FK_wards_province REFERENCES dbo.provinces(province_code),
            -- Collation phân biệt dấu: trong cùng tỉnh có tên chỉ khác dấu (vd Xã Văn Lăng / Xã Vân Lang).
            name           NVARCHAR(100) COLLATE Latin1_General_100_CI_AS NOT NULL,
            unit_type      NVARCHAR(20)  COLLATE Latin1_General_100_CI_AS NOT NULL,
            is_active      BIT           NOT NULL CONSTRAINT DF_wards_is_active DEFAULT (1),
            source_version VARCHAR(40)   NOT NULL,
            created_at     DATETIME2(0)  NOT NULL CONSTRAINT DF_wards_created_at DEFAULT (SYSUTCDATETIME()),
            updated_at     DATETIME2(0)  NOT NULL CONSTRAINT DF_wards_updated_at DEFAULT (SYSUTCDATETIME()),
            CONSTRAINT CK_wards_code CHECK (ward_code LIKE '[0-9][0-9][0-9][0-9][0-9]'),
            CONSTRAINT CK_wards_unit_type CHECK (unit_type IN (N'Phường', N'Xã', N'Đặc khu')),
            CONSTRAINT CK_wards_name CHECK (LEN(LTRIM(RTRIM(name))) > 0),
            CONSTRAINT UQ_wards_province_ward UNIQUE (province_code, ward_code),
            CONSTRAINT UQ_wards_province_name UNIQUE (province_code, name)
        );
        PRINT N'Đã tạo dbo.wards.';
    END
    ELSE PRINT N'dbo.wards đã có, giữ nguyên.';

    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.wards') AND name = N'IX_wards_province_active')
        CREATE INDEX IX_wards_province_active ON dbo.wards(province_code, is_active) INCLUDE (name, unit_type);

    IF COL_LENGTH(N'dbo.provinces', N'official_name') IS NULL
        ALTER TABLE dbo.provinces ADD official_name NVARCHAR(100) NULL;
    IF COL_LENGTH(N'dbo.provinces', N'unit_type') IS NULL
        ALTER TABLE dbo.provinces ADD unit_type NVARCHAR(30) NULL;

    IF COL_LENGTH(N'dbo.orders', N'ward_code') IS NULL
        ALTER TABLE dbo.orders ADD ward_code VARCHAR(10) NULL;
    -- Câu lệnh dùng cột vừa thêm phải chạy động (biên dịch sau khi cột tồn tại).
    IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = N'FK_orders_ward_province')
        EXEC (N'ALTER TABLE dbo.orders WITH CHECK ADD CONSTRAINT FK_orders_ward_province
                FOREIGN KEY (province_code, ward_code) REFERENCES dbo.wards(province_code, ward_code);');
    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.orders') AND name = N'IX_orders_ward_code')
        -- Chỉ mục thường (không lọc): chỉ mục có lọc trên orders sẽ buộc mọi INSERT/UPDATE đơn chạy với QUOTED_IDENTIFIER ON.
        EXEC (N'CREATE INDEX IX_orders_ward_code ON dbo.orders(ward_code);');

    COMMIT TRANSACTION;
    PRINT N'025 cấu trúc: xong. Tiếp theo chạy 025-administrative-wards-seed.sql.';
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
