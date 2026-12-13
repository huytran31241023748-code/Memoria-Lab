-- Chạy sau 014-admin-product-catalog.sql trong database Memoria Lab. Có thể chạy lại.
SET NOCOUNT ON;
SET XACT_ABORT ON;
SET ANSI_NULLS ON;
SET ANSI_PADDING ON;
SET ANSI_WARNINGS ON;
SET ARITHABORT ON;
SET CONCAT_NULL_YIELDS_NULL ON;
SET QUOTED_IDENTIFIER ON;
SET NUMERIC_ROUNDABORT OFF;

IF DB_NAME() IN (N'master', N'model', N'msdb', N'tempdb')
   OR COL_LENGTH(N'dbo.products', N'admin_removed_at') IS NULL
    THROW 52301, N'Chọn database Memoria Lab đã áp dụng 014-admin-product-catalog.sql.', 1;

BEGIN TRY
    BEGIN TRANSACTION;
    IF OBJECT_ID(N'dbo.product_categories', N'U') IS NULL
        CREATE TABLE dbo.product_categories (
            category_code VARCHAR(32) NOT NULL CONSTRAINT PK_product_categories PRIMARY KEY,
            name NVARCHAR(120) COLLATE Latin1_General_100_CI_AI NOT NULL
                CONSTRAINT UQ_product_categories_name UNIQUE
                CONSTRAINT CK_product_categories_name CHECK (LEN(LTRIM(RTRIM(name))) >= 3),
            description NVARCHAR(500) NOT NULL CONSTRAINT DF_product_categories_description DEFAULT N'',
            is_active BIT NOT NULL CONSTRAINT DF_product_categories_active DEFAULT 1,
            updated_at DATETIME2(3) NOT NULL CONSTRAINT DF_product_categories_updated DEFAULT SYSUTCDATETIME()
        );

    INSERT INTO dbo.product_categories(category_code, name, description)
    SELECT seed.category_code, seed.name, seed.description
    FROM (VALUES
        ('photostrip', N'Dải ảnh', N'Dải ảnh Photostrip cá nhân hóa, gồm lựa chọn có mã QR kỷ niệm.'),
        ('cards', N'Thiệp & Postcard', N'Thiệp và bưu thiếp in ảnh, có thể thêm lời nhắn riêng.'),
        ('frames', N'Khung tranh & Scrapbook', N'Khung ảnh để bàn và scrapbook cá nhân hóa để trưng bày.'),
        ('combo', N'Combo', N'Bộ quà kết hợp dải ảnh Photostrip và khung tranh để bàn.')
    ) AS seed(category_code, name, description)
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.product_categories WITH (UPDLOCK, HOLDLOCK)
        WHERE category_code = seed.category_code
    );

    IF EXISTS (SELECT 1 FROM dbo.products p LEFT JOIN dbo.product_categories c ON c.category_code = p.category_code
               WHERE c.category_code IS NULL)
        THROW 52302, N'Có mã danh mục cũ chưa được ánh xạ. Đối chiếu dbo.products.category_code trước khi chạy lại.', 1;

    IF OBJECT_ID(N'dbo.FK_products_product_categories', N'F') IS NULL
        ALTER TABLE dbo.products WITH CHECK ADD CONSTRAINT FK_products_product_categories
        FOREIGN KEY (category_code) REFERENCES dbo.product_categories(category_code);

    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.products')
                   AND name = N'IX_products_category_admin')
        CREATE INDEX IX_products_category_admin ON dbo.products(category_code, admin_removed_at)
        INCLUDE (name, base_price);

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
