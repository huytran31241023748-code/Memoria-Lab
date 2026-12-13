-- backend/database/migrations/019-order-print-file-lease.sql
SET XACT_ABORT ON;
SET NOCOUNT ON;
IF OBJECT_ID(N'dbo.order_items', N'U') IS NULL
  THROW 52701, N'Run migration 015 (order print files) first.', 1;
IF COL_LENGTH(N'dbo.order_items', N'print_file_status') IS NULL
  THROW 52702, N'Run migration 015 before migration 019.', 1;

BEGIN TRY
BEGIN TRANSACTION;

IF COL_LENGTH(N'dbo.order_items', N'print_file_claimed_at') IS NULL
  ALTER TABLE dbo.order_items ADD print_file_claimed_at DATETIME2 NULL;
IF COL_LENGTH(N'dbo.order_items', N'print_file_claim_token') IS NULL
  ALTER TABLE dbo.order_items ADD print_file_claim_token UNIQUEIDENTIFIER NULL;
IF COL_LENGTH(N'dbo.order_items', N'print_file_attempts') IS NULL
  ALTER TABLE dbo.order_items ADD print_file_attempts INT NOT NULL CONSTRAINT DF_order_items_print_file_attempts DEFAULT 0;

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'dbo.order_items') AND name=N'IX_order_items_print_claim')
  CREATE INDEX IX_order_items_print_claim ON dbo.order_items(product_id, print_file_status, print_file_claimed_at)
    WHERE print_file_id IS NULL;

COMMIT TRANSACTION;
END TRY
BEGIN CATCH
  IF XACT_STATE()<>0 ROLLBACK TRANSACTION;
  THROW;
END CATCH;