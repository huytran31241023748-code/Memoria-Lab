-- QR SP7. Chạy sau create-tables.sql và trước khi bật API kỷ niệm.
SET NOCOUNT ON;
SET XACT_ABORT ON;

IF DB_NAME() IN (N'master', N'model', N'msdb', N'tempdb')
    THROW 51001, N'Chọn database của Memoria Lab trước khi chạy.', 1;
IF OBJECT_ID(N'dbo.memories', N'U') IS NULL OR COL_LENGTH(N'dbo.order_items', N'memory_id') IS NULL
    THROW 51002, N'Cần baseline Memoria Lab có memories và order_items.memory_id.', 1;

BEGIN TRY
    BEGIN TRANSACTION;

    IF COL_LENGTH(N'dbo.memories', N'title') IS NULL
        ALTER TABLE dbo.memories ADD title NVARCHAR(120) NOT NULL
            CONSTRAINT DF_memories_title DEFAULT (N'') WITH VALUES;

    IF NOT EXISTS (
        SELECT 1 FROM sys.columns
        WHERE object_id = OBJECT_ID(N'dbo.memories') AND name = N'title'
          AND system_type_id = TYPE_ID(N'nvarchar') AND max_length = 240 AND is_nullable = 0
          AND default_object_id <> 0
    )
        THROW 51003, N'memories.title phải là NVARCHAR(120) NOT NULL và có DEFAULT.', 1;

    IF NOT EXISTS (
        SELECT 1 FROM sys.indexes
        WHERE object_id = OBJECT_ID(N'dbo.order_items') AND name = N'IX_order_items_memory_id'
    )
        CREATE INDEX IX_order_items_memory_id ON dbo.order_items(memory_id);

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
