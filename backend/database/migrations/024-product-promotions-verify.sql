-- Kiểm tra cấu trúc đã triển khai, chỉ đọc.
SET NOCOUNT ON;
IF OBJECT_ID(N'dbo.promotion_campaigns', N'U') IS NULL
   OR OBJECT_ID(N'dbo.promotion_campaign_products', N'U') IS NULL
   OR OBJECT_ID(N'dbo.memoria_product_sale', N'IF') IS NULL
   OR (SELECT COUNT(*) FROM sys.foreign_keys WHERE parent_object_id = OBJECT_ID(N'dbo.promotion_campaign_products')
       AND is_disabled = 0 AND is_not_trusted = 0) <> 2
    THROW 52402, N'Chưa đủ bảng, khóa ngoại hoặc hàm giá khuyến mãi 024.', 1;

DECLARE @now DATETIME2(7) = SYSUTCDATETIME();
SELECT DB_NAME() AS database_name,
       (SELECT COUNT(*) FROM dbo.promotion_campaigns) AS campaign_count,
       (SELECT COUNT(*) FROM dbo.promotion_campaign_products) AS product_links,
       (SELECT COUNT(*) FROM dbo.product_promotions old
        WHERE NOT EXISTS (SELECT 1 FROM dbo.promotion_campaigns c WHERE c.legacy_promotion_id = old.promotion_id)) AS legacy_rows_not_imported;
SELECT p.product_id, p.name, p.base_price, sale.sale_price, sale.campaign_id
FROM dbo.products p
OUTER APPLY dbo.memoria_product_sale(p.product_id, p.base_price, @now) sale
WHERE p.is_active = 1 ORDER BY p.product_id;
