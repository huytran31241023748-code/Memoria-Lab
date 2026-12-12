-- Chạy sau create-tables.sql trong đúng database Memoria Lab. Có thể chạy lại.
SET NOCOUNT ON;
SET XACT_ABORT ON;
SET ANSI_NULLS ON;
SET ANSI_PADDING ON;
SET ANSI_WARNINGS ON;
SET ARITHABORT ON;
SET CONCAT_NULL_YIELDS_NULL ON;
SET QUOTED_IDENTIFIER ON;
SET NUMERIC_ROUNDABORT OFF;

IF DB_NAME() IN (N'master', N'model', N'msdb', N'tempdb') OR OBJECT_ID(N'dbo.products', N'U') IS NULL
    THROW 51401, N'Chọn database Memoria Lab có bảng dbo.products.', 1;

BEGIN TRY
    BEGIN TRANSACTION;
    IF COL_LENGTH(N'dbo.products', N'admin_updated_at') IS NULL
        ALTER TABLE dbo.products ADD admin_updated_at DATETIME2(3) NULL;
    IF COL_LENGTH(N'dbo.products', N'admin_create_request_id') IS NULL
        ALTER TABLE dbo.products ADD admin_create_request_id UNIQUEIDENTIFIER NULL;
    IF COL_LENGTH(N'dbo.products', N'admin_removed_at') IS NULL
        ALTER TABLE dbo.products ADD admin_removed_at DATETIME2(3) NULL;
    IF NOT EXISTS (
        SELECT 1 FROM sys.indexes
        WHERE object_id = OBJECT_ID(N'dbo.products') AND name = N'UX_products_admin_create_request'
    )
        EXEC(N'CREATE UNIQUE INDEX UX_products_admin_create_request ON dbo.products(admin_create_request_id)
               WHERE admin_create_request_id IS NOT NULL;');
    IF NOT EXISTS (
        SELECT 1 FROM sys.check_constraints
        WHERE parent_object_id = OBJECT_ID(N'dbo.products') AND name = N'CK_products_admin_removed_inactive'
    )
        EXEC(N'ALTER TABLE dbo.products WITH CHECK ADD CONSTRAINT CK_products_admin_removed_inactive
               CHECK (admin_removed_at IS NULL OR is_active = 0);');
    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
