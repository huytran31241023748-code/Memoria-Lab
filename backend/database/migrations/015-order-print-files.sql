SET XACT_ABORT ON;
SET NOCOUNT ON;
IF OBJECT_ID(N'dbo.order_items', N'U') IS NULL OR OBJECT_ID(N'dbo.files', N'U') IS NULL
  THROW 52301, N'Run order and files schemas first.', 1;

BEGIN TRY
BEGIN TRANSACTION;

IF COL_LENGTH(N'dbo.order_items', N'print_file_id') IS NULL
  ALTER TABLE dbo.order_items ADD print_file_id INT NULL;
IF COL_LENGTH(N'dbo.order_items', N'print_file_status') IS NULL
  ALTER TABLE dbo.order_items ADD print_file_status VARCHAR(16) NULL;

-- print_file_status có thể vừa được ADD ở trên; chạy UPDATE qua dynamic SQL để
-- câu lệnh được parse SAU khi cột đã tồn tại, không phụ thuộc GO.
EXEC sys.sp_executesql N'
  UPDATE dbo.order_items
    SET print_file_status = ''pending''
  WHERE product_id = 7 AND print_file_status IS NULL;';

-- Biên dịch các ràng buộc sau khi các cột mới đã được tạo.
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.order_items') AND name=N'FK_order_items_print_file')
  EXEC sys.sp_executesql N'
    ALTER TABLE dbo.order_items WITH CHECK ADD CONSTRAINT FK_order_items_print_file
      FOREIGN KEY (print_file_id) REFERENCES dbo.files(file_id);';

IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE parent_object_id=OBJECT_ID(N'dbo.order_items')
  AND name=N'CK_order_items_print_file_status' AND definition NOT LIKE N'%print_file_id IS NOT NULL%')
  ALTER TABLE dbo.order_items DROP CONSTRAINT CK_order_items_print_file_status;

-- Kiểm tra dữ liệu TRƯỚC khi thêm CHECK, báo lỗi rõ ràng thay vì để ALTER TABLE
-- thất bại mập mờ hoặc bị ai đó "sửa" bằng NOCHECK.
DECLARE @badPrintStatusRows INT;
EXEC sys.sp_executesql
  N'SELECT @n = COUNT(*) FROM dbo.order_items WHERE NOT (
      (product_id=7 AND print_file_status IN (''pending'',''processing'',''ready'',''failed'')
        AND ((print_file_status=''ready'' AND print_file_id IS NOT NULL)
          OR (print_file_status IN (''pending'',''processing'') AND print_file_id IS NULL)
          OR print_file_status=''failed''))
      OR (product_id<>7 AND print_file_status IS NULL AND print_file_id IS NULL));',
  N'@n INT OUTPUT', @n=@badPrintStatusRows OUTPUT;
IF @badPrintStatusRows > 0
  THROW 52302, N'Existing order_items rows violate the expected print_file_status rule; fix the data before CK_order_items_print_file_status is added.', 1;

IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE parent_object_id=OBJECT_ID(N'dbo.order_items') AND name=N'CK_order_items_print_file_status')
  EXEC sys.sp_executesql N'
  ALTER TABLE dbo.order_items WITH CHECK ADD CONSTRAINT CK_order_items_print_file_status
    CHECK ((product_id=7 AND print_file_status IN (''pending'',''processing'',''ready'',''failed'')
          AND ((print_file_status=''ready'' AND print_file_id IS NOT NULL)
            OR (print_file_status IN (''pending'',''processing'') AND print_file_id IS NULL)
            OR print_file_status=''failed''))
        OR (product_id<>7 AND print_file_status IS NULL AND print_file_id IS NULL));';

COMMIT TRANSACTION;
END TRY
BEGIN CATCH
  IF XACT_STATE()<>0 ROLLBACK TRANSACTION;
  THROW;
END CATCH;