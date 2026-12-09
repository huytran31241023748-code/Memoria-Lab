-- Idempotent local/test fixture for Customer A and product 7.
-- Apply designs-schema.sql first. This seed does not create users/products or overwrite existing data.
SET NOCOUNT ON;
SET XACT_ABORT ON;

IF OBJECT_ID(N'dbo.users', N'U') IS NULL
    THROW 52010, N'Run the auth schema and seed before the design fixture.', 1;
IF OBJECT_ID(N'dbo.products', N'U') IS NULL
    THROW 52011, N'Run the products schema before the design fixture.', 1;
IF OBJECT_ID(N'dbo.designs', N'U') IS NULL OR OBJECT_ID(N'dbo.design_versions', N'U') IS NULL
    THROW 52012, N'Run designs-schema.sql before the design fixture.', 1;

DECLARE @user_id INT;
DECLARE @product_id INT;
DECLARE @design_id INT;
DECLARE @version_id INT;
DECLARE @new_design TABLE (design_id INT);
DECLARE @new_version TABLE (version_id INT);

SELECT @user_id = user_id
FROM dbo.users
WHERE email = 'khach.a@example.test'
  AND role = 'customer'
  AND status = 'active';

IF @user_id IS NULL
    THROW 52013, N'Active Customer A (khach.a@example.test) is required; run the approved auth seed first.', 1;

SELECT @product_id = product_id
FROM dbo.products
WHERE product_id = 7;

IF @product_id IS NULL
BEGIN
    PRINT N'SKIPPED: product_id 7 is not present; no design fixture was inserted.';
    RETURN;
END;

BEGIN TRY
    BEGIN TRANSACTION;

    DECLARE @canvas_json NVARCHAR(MAX) =
        N'{"attrs":{"width":600,"height":900,"name":"memoria-design-fixture"},"className":"Stage","children":[{"attrs":{"name":"background","width":600,"height":900,"fill":"#FFF9F2"},"className":"Rect"},{"attrs":{"x":48,"y":110,"text":"Kỷ niệm của chúng mình","fontSize":28,"fontFamily":"Arial","fill":"#392F32","width":504,"align":"center"},"className":"Text"}]}';

    IF NOT EXISTS (
        SELECT 1
        FROM dbo.designs AS d WITH (UPDLOCK, HOLDLOCK)
        JOIN dbo.design_versions AS v ON v.design_id = d.design_id
        WHERE d.user_id = @user_id
          AND d.product_id = @product_id
          AND d.template_id = 'TPL-QR-01'
          AND d.combo_group_id IS NULL
          AND JSON_VALUE(v.canvas_json, '$.attrs.name') = N'memoria-design-fixture'
    )
    BEGIN
        INSERT INTO dbo.designs (user_id, product_id, template_id)
        OUTPUT INSERTED.design_id INTO @new_design(design_id)
        VALUES (@user_id, @product_id, 'TPL-QR-01');
    END;

    IF EXISTS (SELECT 1 FROM @new_design)
        SELECT @design_id = design_id FROM @new_design;

    IF @design_id IS NULL
        SELECT TOP (1) @design_id = d.design_id
        FROM dbo.designs AS d
        JOIN dbo.design_versions AS v ON v.design_id = d.design_id
        WHERE d.user_id = @user_id
          AND d.product_id = @product_id
          AND d.template_id = 'TPL-QR-01'
          AND d.combo_group_id IS NULL
          AND JSON_VALUE(v.canvas_json, '$.attrs.name') = N'memoria-design-fixture';

    IF NOT EXISTS (
        SELECT 1
        FROM dbo.design_versions WITH (UPDLOCK, HOLDLOCK)
        WHERE design_id = @design_id AND version_no = 1
    )
    BEGIN
        INSERT INTO dbo.design_versions (
            design_id, version_no, canvas_json, preview_url, png_url
        )
        OUTPUT INSERTED.version_id INTO @new_version(version_id)
        VALUES (
            @design_id,
            1,
            @canvas_json,
            '/images/products/product-07.jpg',
            '/images/5.png'
        );

        SELECT @version_id = version_id FROM @new_version;
    END;
    ELSE
    BEGIN
        SELECT @version_id = version_id
        FROM dbo.design_versions
        WHERE design_id = @design_id AND version_no = 1;
    END;

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;

SELECT
    d.design_id,
    v.version_id,
    d.user_id,
    d.product_id,
    v.version_no AS version_number,
    v.preview_url,
    v.png_url
FROM dbo.designs AS d
JOIN dbo.design_versions AS v ON v.design_id = d.design_id
WHERE d.design_id = @design_id
  AND v.version_no = 1;
