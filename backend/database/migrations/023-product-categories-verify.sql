-- Chỉ đọc. Kiểm tra migration 023 trong database dự kiến.
SET NOCOUNT ON;
IF OBJECT_ID(N'dbo.product_categories', N'U') IS NULL
    THROW 52303, N'Thiếu bảng dbo.product_categories.', 1;

IF NOT EXISTS (
    SELECT 1 FROM sys.foreign_keys
    WHERE object_id = OBJECT_ID(N'dbo.FK_products_product_categories', N'F')
      AND is_disabled = 0 AND is_not_trusted = 0
) OR NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE object_id = OBJECT_ID(N'dbo.product_categories') AND name = N'UQ_product_categories_name'
      AND is_unique = 1 AND is_disabled = 0
) OR EXISTS (
    SELECT code FROM (VALUES ('photostrip'), ('cards'), ('frames'), ('combo')) AS core(code)
    EXCEPT SELECT category_code FROM dbo.product_categories
)
    THROW 52304, N'Kiểm tra danh mục thất bại. Xem khóa ngoại, tên duy nhất và bốn mã danh mục gốc.', 1;

SELECT DB_NAME() AS database_name, c.category_code, c.name, c.is_active, c.updated_at, COUNT(p.product_id) AS product_count
FROM dbo.product_categories c
LEFT JOIN dbo.products p ON p.category_code = c.category_code AND p.admin_removed_at IS NULL
GROUP BY c.category_code, c.name, c.is_active, c.updated_at
ORDER BY c.category_code;
