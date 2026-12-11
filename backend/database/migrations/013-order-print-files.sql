SET XACT_ABORT ON;
SET NOCOUNT ON;
IF OBJECT_ID(N'dbo.order_items', N'U') IS NULL OR OBJECT_ID(N'dbo.files', N'U') IS NULL
  THROW 52301, N'Run order and files schemas first.', 1;
IF COL_LENGTH(N'dbo.order_items', N'print_file_id') IS NULL
  ALTER TABLE dbo.order_items ADD print_file_id INT NULL;
IF COL_LENGTH(N'dbo.order_items', N'print_file_status') IS NULL
  ALTER TABLE dbo.order_items ADD print_file_status VARCHAR(16) NULL;
UPDATE dbo.order_items SET print_file_status='pending'
WHERE product_id=7 AND print_file_status IS NULL;
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.order_items') AND name=N'FK_order_items_print_file')
  ALTER TABLE dbo.order_items WITH CHECK ADD CONSTRAINT FK_order_items_print_file
    FOREIGN KEY (print_file_id) REFERENCES dbo.files(file_id);
IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE parent_object_id=OBJECT_ID(N'dbo.order_items')
  AND name=N'CK_order_items_print_file_status' AND definition NOT LIKE N'%print_file_id IS NOT NULL%')
  ALTER TABLE dbo.order_items DROP CONSTRAINT CK_order_items_print_file_status;
IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE parent_object_id=OBJECT_ID(N'dbo.order_items') AND name=N'CK_order_items_print_file_status')
  ALTER TABLE dbo.order_items WITH CHECK ADD CONSTRAINT CK_order_items_print_file_status
    CHECK ((product_id=7 AND print_file_status IN ('pending','processing','ready','failed')
          AND ((print_file_status='ready' AND print_file_id IS NOT NULL)
            OR (print_file_status IN ('pending','processing') AND print_file_id IS NULL)
            OR print_file_status='failed'))
        OR (product_id<>7 AND print_file_status IS NULL AND print_file_id IS NULL));
