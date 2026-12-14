-- Giá bản in thêm được lưu cùng dòng đơn để lịch sử không đổi khi bảng giá thay đổi.
-- NULL giữ công thức nhân đơn giá cho đơn cũ và sản phẩm bán nguyên bộ.
SET NOCOUNT ON;
SET XACT_ABORT ON;

BEGIN TRY
    BEGIN TRANSACTION;

    IF OBJECT_ID(N'dbo.order_items', N'U') IS NULL
        THROW 52901, N'Chưa có bảng dbo.order_items. Hãy kiểm tra database đích.', 1;

    IF COL_LENGTH(N'dbo.order_items', N'additional_copy_unit_price') IS NULL
        ALTER TABLE dbo.order_items ADD additional_copy_unit_price DECIMAL(19, 0) NULL;

    IF NOT EXISTS (
        SELECT 1
        FROM sys.columns
        WHERE object_id = OBJECT_ID(N'dbo.order_items')
          AND name = N'additional_copy_unit_price'
          AND TYPE_NAME(user_type_id) = N'decimal'
          AND precision = 19 AND scale = 0 AND is_nullable = 1
    )
        THROW 52902, N'Cột giá bản in thêm có cấu trúc khác dự kiến.', 1;

    IF OBJECT_ID(N'dbo.CK_order_items_copy_price', N'C') IS NULL
        EXEC(N'ALTER TABLE dbo.order_items WITH CHECK ADD CONSTRAINT CK_order_items_copy_price CHECK (
            unit_price >= 0 AND surcharge_per_unit >= 0 AND quantity > 0
            AND (additional_copy_unit_price IS NULL OR additional_copy_unit_price >= 0)
            AND line_total = unit_price
                + COALESCE(additional_copy_unit_price, unit_price) * (quantity - 1)
                + surcharge_per_unit * quantity
        );');

    ALTER TABLE dbo.order_items WITH CHECK CHECK CONSTRAINT CK_order_items_copy_price;

    IF OBJECT_ID(N'dbo.CK_order_items_3', N'C') IS NOT NULL
        ALTER TABLE dbo.order_items DROP CONSTRAINT CK_order_items_3;

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
