-- Run after the approved auth/users and products schema scripts.
-- This migration does not create or alter users/products and never deletes data.
SET XACT_ABORT ON;

IF OBJECT_ID(N'dbo.users', N'U') IS NULL
    THROW 52001, N'Run the auth schema first; dbo.users is required.', 1;
IF OBJECT_ID(N'dbo.products', N'U') IS NULL
    THROW 52002, N'Run the products schema first; dbo.products is required.', 1;
IF NOT EXISTS (
    SELECT 1
    FROM sys.columns
    WHERE object_id = OBJECT_ID(N'dbo.users')
      AND name = N'user_id'
      AND system_type_id = TYPE_ID(N'int')
      AND is_nullable = 0
)
    THROW 52003, N'dbo.users.user_id must be a non-null INT key.', 1;
IF NOT EXISTS (
    SELECT 1
    FROM sys.columns
    WHERE object_id = OBJECT_ID(N'dbo.products')
      AND name = N'product_id'
      AND system_type_id = TYPE_ID(N'int')
      AND is_nullable = 0
)
    THROW 52004, N'dbo.products.product_id must be a non-null INT key.', 1;
IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes AS i
    JOIN sys.index_columns AS ic
        ON ic.object_id = i.object_id AND ic.index_id = i.index_id AND ic.key_ordinal = 1
    JOIN sys.columns AS c
        ON c.object_id = ic.object_id AND c.column_id = ic.column_id
    WHERE i.object_id = OBJECT_ID(N'dbo.users')
      AND i.is_primary_key = 1
      AND c.name = N'user_id'
      AND NOT EXISTS (
          SELECT 1 FROM sys.index_columns AS extra
          WHERE extra.object_id = i.object_id
            AND extra.index_id = i.index_id
            AND extra.key_ordinal > 1
      )
)
    THROW 52008, N'dbo.users.user_id must be the primary key.', 1;
IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes AS i
    JOIN sys.index_columns AS ic
        ON ic.object_id = i.object_id AND ic.index_id = i.index_id AND ic.key_ordinal = 1
    JOIN sys.columns AS c
        ON c.object_id = ic.object_id AND c.column_id = ic.column_id
    WHERE i.object_id = OBJECT_ID(N'dbo.products')
      AND i.is_primary_key = 1
      AND c.name = N'product_id'
      AND NOT EXISTS (
          SELECT 1 FROM sys.index_columns AS extra
          WHERE extra.object_id = i.object_id
            AND extra.index_id = i.index_id
            AND extra.key_ordinal > 1
      )
)
    THROW 52009, N'dbo.products.product_id must be the primary key.', 1;

BEGIN TRY
    BEGIN TRANSACTION;

    IF OBJECT_ID(N'dbo.design_combos', N'U') IS NULL
    BEGIN
        CREATE TABLE dbo.design_combos (
            combo_group_id INT IDENTITY(1,1) NOT NULL
                CONSTRAINT PK_design_combos PRIMARY KEY,
            user_id INT NOT NULL,
            product_id INT NOT NULL,
            created_at DATETIME2 NOT NULL
                CONSTRAINT DF_design_combos_created_at DEFAULT SYSUTCDATETIME(),
            CONSTRAINT UQ_design_combos_owner_product
                UNIQUE (combo_group_id, user_id, product_id),
            CONSTRAINT FK_design_combos_users
                FOREIGN KEY (user_id) REFERENCES dbo.users(user_id),
            CONSTRAINT FK_design_combos_products
                FOREIGN KEY (product_id) REFERENCES dbo.products(product_id),
            CONSTRAINT CK_design_combos_product CHECK (product_id = 8)
        );
    END

    IF OBJECT_ID(N'dbo.designs', N'U') IS NULL
    BEGIN
        CREATE TABLE dbo.designs (
            design_id INT IDENTITY(1,1) NOT NULL
                CONSTRAINT PK_designs PRIMARY KEY,
            user_id INT NOT NULL,
            product_id INT NOT NULL,
            template_id VARCHAR(50) NOT NULL,
            combo_group_id INT NULL,
            component_no TINYINT NULL,
            created_at DATETIME2 NOT NULL
                CONSTRAINT DF_designs_created_at DEFAULT SYSUTCDATETIME(),
            updated_at DATETIME2 NOT NULL
                CONSTRAINT DF_designs_updated_at DEFAULT SYSUTCDATETIME(),
            CONSTRAINT FK_designs_users
                FOREIGN KEY (user_id) REFERENCES dbo.users(user_id),
            CONSTRAINT FK_designs_products
                FOREIGN KEY (product_id) REFERENCES dbo.products(product_id),
            CONSTRAINT FK_designs_combos
                FOREIGN KEY (combo_group_id, user_id, product_id)
                REFERENCES dbo.design_combos(combo_group_id, user_id, product_id),
            CONSTRAINT CK_designs_combo_component CHECK (
                (product_id = 8 AND combo_group_id IS NOT NULL
                    AND component_no IS NOT NULL AND component_no IN (1, 2))
                OR
                (product_id <> 8 AND combo_group_id IS NULL AND component_no IS NULL)
            )
        );
        CREATE UNIQUE INDEX UX_designs_combo_component
            ON dbo.designs(combo_group_id, component_no)
            WHERE combo_group_id IS NOT NULL;
        CREATE INDEX IX_designs_owner_updated
            ON dbo.designs(user_id, updated_at DESC, design_id DESC);
    END

    IF OBJECT_ID(N'dbo.design_versions', N'U') IS NULL
    BEGIN
        CREATE TABLE dbo.design_versions (
            version_id INT IDENTITY(1,1) NOT NULL
                CONSTRAINT PK_design_versions PRIMARY KEY,
            design_id INT NOT NULL,
            version_no INT NOT NULL,
            canvas_json NVARCHAR(MAX) NOT NULL,
            preview_url VARCHAR(255) NULL,
            png_url VARCHAR(255) NULL,
            created_at DATETIME2 NOT NULL
                CONSTRAINT DF_design_versions_created_at DEFAULT SYSUTCDATETIME(),
            CONSTRAINT FK_design_versions_designs
                FOREIGN KEY (design_id) REFERENCES dbo.designs(design_id),
            CONSTRAINT UQ_design_versions_design_version
                UNIQUE (design_id, version_no),
            CONSTRAINT CK_design_versions_version_no CHECK (version_no >= 1),
            CONSTRAINT CK_design_versions_canvas_json CHECK (
                ISJSON(canvas_json) = 1
                AND JSON_VALUE(canvas_json, '$.className') = N'Stage'
            )
        );
        CREATE INDEX IX_design_versions_latest
            ON dbo.design_versions(design_id, version_no DESC);
    END

    IF COL_LENGTH(N'dbo.design_combos', N'combo_group_id') IS NULL
       OR COL_LENGTH(N'dbo.design_combos', N'user_id') IS NULL
       OR COL_LENGTH(N'dbo.design_combos', N'product_id') IS NULL
       OR COL_LENGTH(N'dbo.designs', N'design_id') IS NULL
       OR COL_LENGTH(N'dbo.designs', N'user_id') IS NULL
       OR COL_LENGTH(N'dbo.designs', N'product_id') IS NULL
       OR COL_LENGTH(N'dbo.designs', N'template_id') IS NULL
       OR COL_LENGTH(N'dbo.designs', N'combo_group_id') IS NULL
       OR COL_LENGTH(N'dbo.designs', N'component_no') IS NULL
       OR COL_LENGTH(N'dbo.design_versions', N'version_id') IS NULL
       OR COL_LENGTH(N'dbo.design_versions', N'design_id') IS NULL
       OR COL_LENGTH(N'dbo.design_versions', N'version_no') IS NULL
       OR COL_LENGTH(N'dbo.design_versions', N'canvas_json') IS NULL
       OR COL_LENGTH(N'dbo.design_versions', N'preview_url') IS NULL
       OR COL_LENGTH(N'dbo.design_versions', N'png_url') IS NULL
        THROW 52005, N'A designs table already exists with an incompatible schema; inspect it before applying.', 1;

    IF EXISTS (
        SELECT 1
        FROM (VALUES
            (N'design_combos', N'combo_group_id', N'int', 4),
            (N'design_combos', N'user_id', N'int', 4),
            (N'design_combos', N'product_id', N'int', 4),
            (N'designs', N'design_id', N'int', 4),
            (N'designs', N'user_id', N'int', 4),
            (N'designs', N'product_id', N'int', 4),
            (N'designs', N'combo_group_id', N'int', 4),
            (N'designs', N'component_no', N'tinyint', 1),
            (N'design_versions', N'version_id', N'int', 4),
            (N'design_versions', N'design_id', N'int', 4),
            (N'design_versions', N'version_no', N'int', 4),
            (N'design_versions', N'canvas_json', N'nvarchar', -1),
            (N'design_versions', N'preview_url', N'varchar', 255),
            (N'design_versions', N'png_url', N'varchar', 255)
        ) AS expected(table_name, column_name, type_name, max_length)
        LEFT JOIN sys.tables AS t
            ON t.name = expected.table_name AND SCHEMA_NAME(t.schema_id) = N'dbo'
        LEFT JOIN sys.columns AS c
            ON c.object_id = t.object_id AND c.name = expected.column_name
        WHERE c.column_id IS NULL
           OR TYPE_NAME(c.system_type_id) <> expected.type_name
           OR c.max_length <> expected.max_length
    )
        THROW 52007, N'Existing design columns do not match the migration types; inspect before applying.', 1;

    IF NOT EXISTS (
           SELECT 1 FROM sys.foreign_keys
           WHERE name = N'FK_designs_users'
             AND parent_object_id = OBJECT_ID(N'dbo.designs')
             AND referenced_object_id = OBJECT_ID(N'dbo.users')
             AND is_disabled = 0 AND is_not_trusted = 0
       )
       OR NOT EXISTS (
           SELECT 1 FROM sys.foreign_keys
           WHERE name = N'FK_designs_products'
             AND parent_object_id = OBJECT_ID(N'dbo.designs')
             AND referenced_object_id = OBJECT_ID(N'dbo.products')
             AND is_disabled = 0 AND is_not_trusted = 0
       )
       OR NOT EXISTS (
           SELECT 1 FROM sys.foreign_keys
           WHERE name = N'FK_designs_combos'
             AND parent_object_id = OBJECT_ID(N'dbo.designs')
             AND referenced_object_id = OBJECT_ID(N'dbo.design_combos')
             AND is_disabled = 0 AND is_not_trusted = 0
       )
       OR NOT EXISTS (
           SELECT 1 FROM sys.foreign_keys
           WHERE name = N'FK_design_versions_designs'
             AND parent_object_id = OBJECT_ID(N'dbo.design_versions')
             AND referenced_object_id = OBJECT_ID(N'dbo.designs')
             AND is_disabled = 0 AND is_not_trusted = 0
       )
       OR NOT EXISTS (
           SELECT 1 FROM sys.foreign_keys
           WHERE name = N'FK_design_combos_users'
             AND parent_object_id = OBJECT_ID(N'dbo.design_combos')
             AND referenced_object_id = OBJECT_ID(N'dbo.users')
             AND is_disabled = 0 AND is_not_trusted = 0
       )
       OR NOT EXISTS (
           SELECT 1 FROM sys.foreign_keys
           WHERE name = N'FK_design_combos_products'
             AND parent_object_id = OBJECT_ID(N'dbo.design_combos')
             AND referenced_object_id = OBJECT_ID(N'dbo.products')
             AND is_disabled = 0 AND is_not_trusted = 0
       )
        THROW 52006, N'Required design foreign keys are missing; inspect existing tables before retrying.', 1;

    IF NOT EXISTS (
           SELECT 1 FROM sys.key_constraints
           WHERE name = N'PK_design_combos'
             AND parent_object_id = OBJECT_ID(N'dbo.design_combos')
       )
       OR NOT EXISTS (
           SELECT 1 FROM sys.key_constraints
           WHERE name = N'PK_designs'
             AND parent_object_id = OBJECT_ID(N'dbo.designs')
       )
       OR NOT EXISTS (
           SELECT 1 FROM sys.key_constraints
           WHERE name = N'PK_design_versions'
             AND parent_object_id = OBJECT_ID(N'dbo.design_versions')
       )
       OR NOT EXISTS (
           SELECT 1 FROM sys.key_constraints
           WHERE name = N'UQ_design_versions_design_version'
             AND parent_object_id = OBJECT_ID(N'dbo.design_versions')
       )
       OR NOT EXISTS (
           SELECT 1 FROM sys.check_constraints
           WHERE name = N'CK_design_versions_canvas_json'
             AND parent_object_id = OBJECT_ID(N'dbo.design_versions')
             AND is_disabled = 0 AND is_not_trusted = 0
       )
        THROW 52014, N'Required design keys or JSON validation constraint are missing.', 1;

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
