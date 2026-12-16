-- Sau auth-address-street.draft.sql và bộ 025. Không gán mã tự động cho địa chỉ cũ.
SET XACT_ABORT ON;
SET QUOTED_IDENTIFIER ON;
IF COL_LENGTH('dbo.addresses','street_address') IS NULL OR OBJECT_ID('dbo.wards','U') IS NULL
    THROW 53001, N'Cần addresses.street_address và danh mục wards trước khi cập nhật.', 1;

BEGIN TRY
    BEGIN TRANSACTION;
    IF COL_LENGTH('dbo.addresses','ward_code') IS NULL
        ALTER TABLE dbo.addresses ADD ward_code VARCHAR(10) NULL;

    IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.addresses')
        AND name = 'ward_code' AND system_type_id = TYPE_ID('varchar') AND max_length = 10 AND is_nullable = 1)
        THROW 53002, N'Kiểu addresses.ward_code không đúng.', 1;

    IF OBJECT_ID('dbo.FK_addresses_ward_province','F') IS NULL
        EXEC(N'ALTER TABLE dbo.addresses WITH CHECK ADD CONSTRAINT FK_addresses_ward_province
              FOREIGN KEY (province_code, ward_code) REFERENCES dbo.wards(province_code, ward_code);');

    -- Thay điều kiện bắt buộc quận/huyện, giữ kiểm tra số nhà và tên phường/xã.
    IF OBJECT_ID('dbo.CK_addresses_street_location','C') IS NOT NULL
        ALTER TABLE dbo.addresses DROP CONSTRAINT CK_addresses_street_location;
    ALTER TABLE dbo.addresses WITH CHECK ADD CONSTRAINT CK_addresses_street_location CHECK (
        street_address IS NULL OR (
          LEN(LTRIM(RTRIM(street_address))) > 0
          AND ward IS NOT NULL AND LEN(LTRIM(RTRIM(ward))) > 0
        )
    );
    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
