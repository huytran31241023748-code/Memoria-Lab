-- Draft: Huy chốt số thứ tự trước khi áp dụng trên DB chung.
-- Sau baseline, 007, 008, 012 và migration Auth avatar nếu dùng avatar.
-- Chỉ thêm metadata vào catalog hiện có; không tạo catalog thứ hai.
SET NOCOUNT ON;
SET XACT_ABORT ON;
SET QUOTED_IDENTIFIER ON;
SET ANSI_NULLS ON;
IF @@SERVERNAME <> N'PhuCuong\SQLEXPRESS02'
   OR DB_NAME() <> N'MemoriaLab_CuongGD3_AdminAssets'
   OR CONVERT(INT, SERVERPROPERTY('EngineEdition')) IN (5,8)
    THROW 51801, N'Chỉ chạy trên MemoriaLab_CuongGD3_AdminAssets local.', 1;
IF OBJECT_ID(N'dbo.assets', N'U') IS NULL OR OBJECT_ID(N'dbo.templates', N'U') IS NULL
   OR OBJECT_ID(N'dbo.files', N'U') IS NULL OR OBJECT_ID(N'dbo.product_components', N'U') IS NULL
    THROW 51800, N'Thiếu schema baseline Studio.', 1;
BEGIN TRY
  BEGIN TRANSACTION;
  IF COL_LENGTH(N'dbo.assets', N'public_path') IS NULL ALTER TABLE dbo.assets ADD public_path NVARCHAR(512) NULL;
  IF COL_LENGTH(N'dbo.assets', N'source_url') IS NULL ALTER TABLE dbo.assets ADD source_url NVARCHAR(1000) NULL;
  IF COL_LENGTH(N'dbo.assets', N'license_status') IS NULL ALTER TABLE dbo.assets ADD license_status VARCHAR(16) NOT NULL CONSTRAINT DF_assets_license_status DEFAULT 'pending';
  IF COL_LENGTH(N'dbo.assets', N'updated_at') IS NULL ALTER TABLE dbo.assets ADD updated_at DATETIME2(3) NOT NULL CONSTRAINT DF_assets_updated_at DEFAULT SYSUTCDATETIME();
  IF COL_LENGTH(N'dbo.assets', N'create_request_id') IS NULL ALTER TABLE dbo.assets ADD create_request_id UNIQUEIDENTIFIER NULL;
  IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id=OBJECT_ID(N'dbo.assets') AND name=N'file_id' AND is_nullable=0)
    ALTER TABLE dbo.assets ALTER COLUMN file_id INT NULL;
  IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'dbo.assets') AND name=N'UX_assets_create_request')
    EXEC(N'CREATE UNIQUE INDEX UX_assets_create_request ON dbo.assets(create_request_id) WHERE create_request_id IS NOT NULL');
  IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE parent_object_id=OBJECT_ID(N'dbo.assets') AND name=N'CK_assets_license_status')
    EXEC(N'ALTER TABLE dbo.assets WITH CHECK ADD CONSTRAINT CK_assets_license_status CHECK (license_status IN (''pending'',''confirmed'',''rejected''))');
  IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE parent_object_id=OBJECT_ID(N'dbo.assets') AND name=N'CK_assets_location')
    EXEC(N'ALTER TABLE dbo.assets WITH CHECK ADD CONSTRAINT CK_assets_location CHECK (file_id IS NOT NULL OR public_path IS NOT NULL)');

  IF COL_LENGTH(N'dbo.templates', N'preview_path') IS NULL ALTER TABLE dbo.templates ADD preview_path NVARCHAR(512) NULL;
  IF COL_LENGTH(N'dbo.templates', N'config_path') IS NULL ALTER TABLE dbo.templates ADD config_path NVARCHAR(512) NULL;
  IF COL_LENGTH(N'dbo.templates', N'source_url') IS NULL ALTER TABLE dbo.templates ADD source_url NVARCHAR(1000) NULL;
  IF COL_LENGTH(N'dbo.templates', N'license_source') IS NULL ALTER TABLE dbo.templates ADD license_source NVARCHAR(1000) NULL;
  IF COL_LENGTH(N'dbo.templates', N'license_status') IS NULL ALTER TABLE dbo.templates ADD license_status VARCHAR(16) NOT NULL CONSTRAINT DF_templates_license_status DEFAULT 'pending';
  IF COL_LENGTH(N'dbo.templates', N'updated_at') IS NULL ALTER TABLE dbo.templates ADD updated_at DATETIME2(3) NOT NULL CONSTRAINT DF_templates_updated_at DEFAULT SYSUTCDATETIME();
  IF COL_LENGTH(N'dbo.templates', N'create_request_id') IS NULL ALTER TABLE dbo.templates ADD create_request_id UNIQUEIDENTIFIER NULL;
  IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'dbo.templates') AND name=N'UX_templates_create_request')
    EXEC(N'CREATE UNIQUE INDEX UX_templates_create_request ON dbo.templates(create_request_id) WHERE create_request_id IS NOT NULL');
  IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE parent_object_id=OBJECT_ID(N'dbo.templates') AND name=N'CK_templates_license_status')
    EXEC(N'ALTER TABLE dbo.templates WITH CHECK ADD CONSTRAINT CK_templates_license_status CHECK (license_status IN (''pending'',''confirmed'',''rejected''))');

  IF OBJECT_ID(N'dbo.asset_products', N'U') IS NULL
    CREATE TABLE dbo.asset_products (
      asset_id INT NOT NULL, product_id INT NOT NULL, component_no TINYINT NOT NULL,
      CONSTRAINT PK_asset_products PRIMARY KEY(asset_id,product_id,component_no),
      CONSTRAINT FK_asset_products_asset FOREIGN KEY(asset_id) REFERENCES dbo.assets(asset_id),
      CONSTRAINT FK_asset_products_component FOREIGN KEY(product_id,component_no) REFERENCES dbo.product_components(product_id,component_no)
    );

  -- Chỉ mở rộng hai CHECK loại purpose đã biết từ baseline/avatar và 006.
  -- Giữ nguyên các CHECK kích thước, MIME, trạng thái và quyền file khách.
  IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE parent_object_id=OBJECT_ID(N'dbo.files') AND name=N'CK_files_1')
     OR NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE parent_object_id=OBJECT_ID(N'dbo.files') AND name=N'CK_files_purpose')
    THROW 51802, N'Thiếu CHECK purpose baseline/006; dừng để đối chiếu.', 1;
  IF EXISTS (SELECT 1 FROM sys.check_constraints
      WHERE parent_object_id=OBJECT_ID(N'dbo.files') AND name=N'CK_files_1'
        AND definition NOT IN (
          N'([purpose]=''avatar'' OR [purpose]=''music'' OR [purpose]=''share_copy'' OR [purpose]=''print'' OR [purpose]=''preview'' OR [purpose]=''source'')',
          N'([purpose]=''studio_asset'' OR [purpose]=''avatar'' OR [purpose]=''music'' OR [purpose]=''share_copy'' OR [purpose]=''print'' OR [purpose]=''preview'' OR [purpose]=''source'')'))
     OR EXISTS (SELECT 1 FROM sys.check_constraints
      WHERE parent_object_id=OBJECT_ID(N'dbo.files') AND name=N'CK_files_purpose'
        AND definition NOT IN (
          N'([purpose]=''music'' OR [purpose]=''share_copy'' OR [purpose]=''print'' OR [purpose]=''preview'' OR [purpose]=''source'')',
          N'([purpose]=''studio_asset'' OR [purpose]=''avatar'' OR [purpose]=''music'' OR [purpose]=''share_copy'' OR [purpose]=''print'' OR [purpose]=''preview'' OR [purpose]=''source'')'))
    THROW 51803, N'CHECK purpose khác bản đã biết; không tự thay thế.', 1;
  IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE parent_object_id=OBJECT_ID(N'dbo.files')
      AND name=N'CK_files_1' AND definition NOT LIKE N'%studio_asset%')
  BEGIN
    ALTER TABLE dbo.files DROP CONSTRAINT CK_files_1;
    ALTER TABLE dbo.files WITH CHECK ADD CONSTRAINT CK_files_1
      CHECK (purpose IN ('source','preview','print','share_copy','music','avatar','studio_asset'));
  END;
  IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE parent_object_id=OBJECT_ID(N'dbo.files')
      AND name=N'CK_files_purpose' AND definition NOT LIKE N'%studio_asset%')
  BEGIN
    ALTER TABLE dbo.files DROP CONSTRAINT CK_files_purpose;
    ALTER TABLE dbo.files WITH CHECK ADD CONSTRAINT CK_files_purpose
      CHECK (purpose IN ('source','preview','print','share_copy','music','avatar','studio_asset'));
  END;
  COMMIT TRANSACTION;
END TRY
BEGIN CATCH
  IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
  THROW;
END CATCH;
