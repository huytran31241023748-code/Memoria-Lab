-- Chạy sau baseline có dbo.addresses. Chạy trước khi triển khai code sổ địa chỉ mới.
-- Giữ NULL ở dữ liệu cũ chưa có số nhà/tên đường riêng.
-- API yêu cầu street_address, district và ward khi tạo/sửa địa chỉ.
SET XACT_ABORT ON;
IF OBJECT_ID(N'dbo.addresses', N'U') IS NULL
    THROW 51080, N'Cần bảng dbo.addresses trước migration số nhà/tên đường.', 1;

BEGIN TRANSACTION;
IF COL_LENGTH(N'dbo.addresses', N'street_address') IS NULL
    ALTER TABLE dbo.addresses ADD street_address NVARCHAR(255) NULL;

IF NOT EXISTS (
    SELECT 1 FROM sys.columns
    WHERE object_id = OBJECT_ID(N'dbo.addresses') AND name = N'street_address'
      AND system_type_id = TYPE_ID(N'nvarchar') AND max_length = 510 AND is_nullable = 1
)
    THROW 51081, N'street_address có kiểu khác dự kiến. Cần đối chiếu schema.', 1;

IF NOT EXISTS (
    SELECT 1 FROM sys.check_constraints
    WHERE parent_object_id = OBJECT_ID(N'dbo.addresses') AND name = N'CK_addresses_street_location'
)
    EXEC(N'ALTER TABLE dbo.addresses WITH CHECK
      ADD CONSTRAINT CK_addresses_street_location CHECK (
        street_address IS NULL OR (
          LEN(LTRIM(RTRIM(street_address))) > 0
          AND district IS NOT NULL AND LEN(LTRIM(RTRIM(district))) > 0
          AND ward IS NOT NULL AND LEN(LTRIM(RTRIM(ward))) > 0
        )
      );');

COMMIT TRANSACTION;
