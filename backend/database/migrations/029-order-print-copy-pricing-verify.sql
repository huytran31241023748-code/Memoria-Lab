-- Kiểm tra chỉ đọc sau khi chạy 029.
SET NOCOUNT ON;

IF COL_LENGTH(N'dbo.order_items', N'additional_copy_unit_price') IS NULL
    OR OBJECT_ID(N'dbo.CK_order_items_3', N'C') IS NOT NULL
    OR NOT EXISTS (
        SELECT 1 FROM sys.check_constraints
        WHERE object_id = OBJECT_ID(N'dbo.CK_order_items_copy_price', N'C')
          AND parent_object_id = OBJECT_ID(N'dbo.order_items')
          AND is_disabled = 0 AND is_not_trusted = 0
    )
    THROW 52903, N'Chưa áp dụng đầy đủ cấu trúc giá bản in thêm.', 1;

EXEC(N'SELECT DB_NAME() AS database_name,
    COUNT_BIG(*) AS order_item_count,
    COUNT_BIG(CASE WHEN additional_copy_unit_price IS NOT NULL THEN 1 END) AS items_with_copy_price,
    COUNT_BIG(CASE WHEN line_total <> unit_price
        + COALESCE(additional_copy_unit_price, unit_price) * (quantity - 1)
        + surcharge_per_unit * quantity THEN 1 END) AS inconsistent_amounts
FROM dbo.order_items;');
