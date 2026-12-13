-- Khuyến mãi giảm trực tiếp. Áp dụng sau 023 trong database Memoria Lab. Có thể chạy lại.
SET NOCOUNT ON;
SET XACT_ABORT ON;
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;

IF DB_NAME() IN (N'master', N'model', N'msdb', N'tempdb')
   OR OBJECT_ID(N'dbo.product_categories', N'U') IS NULL
   OR OBJECT_ID(N'dbo.product_promotions', N'U') IS NULL
    THROW 52401, N'Chọn database Memoria Lab đã áp dụng migration 023.', 1;

BEGIN TRY
    BEGIN TRANSACTION;

    IF OBJECT_ID(N'dbo.promotion_campaigns', N'U') IS NULL
    BEGIN
        CREATE TABLE dbo.promotion_campaigns (
            campaign_id INT IDENTITY(1, 1) NOT NULL CONSTRAINT PK_promotion_campaigns PRIMARY KEY,
            request_id UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_promotion_campaign_request DEFAULT NEWID(),
            name NVARCHAR(120) NOT NULL,
            description NVARCHAR(500) NOT NULL CONSTRAINT DF_promotion_campaign_description DEFAULT N'',
            discount_type VARCHAR(10) NOT NULL,
            discount_value DECIMAL(19, 0) NOT NULL,
            start_at DATETIME2(3) NOT NULL,
            end_at DATETIME2(3) NOT NULL,
            is_active BIT NOT NULL CONSTRAINT DF_promotion_campaign_active DEFAULT 1,
            updated_at DATETIME2(3) NOT NULL CONSTRAINT DF_promotion_campaign_updated DEFAULT SYSUTCDATETIME(),
            legacy_promotion_id INT NULL,
            CONSTRAINT UQ_promotion_campaign_request UNIQUE (request_id),
            CONSTRAINT CK_promotion_campaign_name CHECK (LEN(LTRIM(RTRIM(name))) > 0),
            CONSTRAINT CK_promotion_campaign_period CHECK (end_at > start_at),
            CONSTRAINT CK_promotion_campaign_discount CHECK (discount_value > 0 AND (
                (discount_type = 'percent' AND discount_value <= 99) OR discount_type = 'fixed'
            ))
        );
        CREATE TABLE dbo.promotion_campaign_products (
            campaign_id INT NOT NULL CONSTRAINT FK_promotion_campaign_products_campaign
                REFERENCES dbo.promotion_campaigns(campaign_id),
            product_id INT NOT NULL CONSTRAINT FK_promotion_campaign_products_product REFERENCES dbo.products(product_id),
            CONSTRAINT PK_promotion_campaign_products PRIMARY KEY (campaign_id, product_id)
        );
        CREATE INDEX IX_promotion_campaign_products_product ON dbo.promotion_campaign_products(product_id, campaign_id);

        -- Mỗi giá sale cũ hợp lệ trở thành một chương trình giảm số tiền cố định.
        INSERT dbo.promotion_campaigns
            (name, discount_type, discount_value, start_at, end_at, is_active, legacy_promotion_id)
        SELECT CONCAT(N'Khuyến mãi sản phẩm #', old.promotion_id), 'fixed',
               p.base_price - old.sale_price, old.start_at, old.end_at, old.is_active, old.promotion_id
        FROM dbo.product_promotions old
        JOIN dbo.products p ON p.product_id = old.product_id
        WHERE old.sale_price > 0 AND old.sale_price < p.base_price
          AND CONVERT(DATETIME2(3), old.start_at) < CONVERT(DATETIME2(3), old.end_at);

        INSERT dbo.promotion_campaign_products (campaign_id, product_id)
        SELECT c.campaign_id, old.product_id
        FROM dbo.promotion_campaigns c
        JOIN dbo.product_promotions old ON old.promotion_id = c.legacy_promotion_id;
    END;

    EXEC(N'CREATE OR ALTER FUNCTION dbo.memoria_product_sale (
      @product_id INT, @base_price DECIMAL(19, 0), @as_of DATETIME2(7)
    )
    RETURNS TABLE
    AS RETURN (
      SELECT TOP (1) c.campaign_id, v.sale_price, c.end_at AS promotion_ends_at
      FROM dbo.promotion_campaign_products link
      JOIN dbo.promotion_campaigns c ON c.campaign_id = link.campaign_id
      CROSS APPLY (VALUES (CONVERT(DECIMAL(19, 0), CASE
        WHEN c.discount_type = ''percent'' THEN ROUND(@base_price * (100 - c.discount_value) / 100.0, 0)
        ELSE @base_price - c.discount_value END))) v(sale_price)
      WHERE link.product_id = @product_id AND c.is_active = 1
        AND c.start_at <= @as_of AND @as_of < c.end_at
        AND v.sale_price > 0 AND v.sale_price < @base_price
      ORDER BY v.sale_price, c.start_at DESC, c.campaign_id DESC
    );');
    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
