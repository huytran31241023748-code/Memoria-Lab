-- Create or validate only the Studio-owned tables.
SET NOCOUNT ON;

IF OBJECT_ID(N'dbo.users', N'U') IS NULL
   OR OBJECT_ID(N'dbo.products', N'U') IS NULL
   OR OBJECT_ID(N'dbo.files', N'U') IS NULL
   OR OBJECT_ID(N'dbo.templates', N'U') IS NULL
   OR OBJECT_ID(N'dbo.template_products', N'U') IS NULL
    THROW 52001, N'Run the approved Users, Products, Files, and Templates schemas first.', 1;

IF COL_LENGTH(N'dbo.design_combos', N'combo_group_id') IS NOT NULL
    THROW 52002, N'Legacy dbo.design_combos exists; inspect it manually before migration.', 1;

IF OBJECT_ID(N'dbo.combo_groups', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.combo_groups (
        combo_group_id INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_designs_combo_groups PRIMARY KEY,
        user_id INT NOT NULL,
        created_at DATETIME2 NOT NULL CONSTRAINT DF_designs_combo_groups_created_at DEFAULT SYSUTCDATETIME(),
        CONSTRAINT FK_designs_combo_groups_users FOREIGN KEY (user_id) REFERENCES dbo.users(user_id)
    );
END;

IF OBJECT_ID(N'dbo.designs', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.designs (
        design_id INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_designs_designs PRIMARY KEY,
        user_id INT NOT NULL,
        product_id INT NOT NULL,
        combo_group_id INT NULL,
        created_at DATETIME2 NOT NULL CONSTRAINT DF_designs_designs_created_at DEFAULT SYSUTCDATETIME(),
        CONSTRAINT CK_designs_product_combo CHECK (
            (product_id = 8 AND combo_group_id IS NOT NULL)
            OR (product_id <> 8 AND combo_group_id IS NULL)
        ),
        CONSTRAINT UQ_designs_identity_user_product UNIQUE (design_id, user_id, product_id),
        CONSTRAINT FK_designs_users FOREIGN KEY (user_id) REFERENCES dbo.users(user_id),
        CONSTRAINT FK_designs_products FOREIGN KEY (product_id) REFERENCES dbo.products(product_id),
        CONSTRAINT FK_designs_combo_groups FOREIGN KEY (combo_group_id) REFERENCES dbo.combo_groups(combo_group_id)
    );
END;

IF OBJECT_ID(N'dbo.design_versions', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.design_versions (
        version_id INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_designs_versions PRIMARY KEY,
        design_id INT NOT NULL,
        version_no INT NOT NULL,
        template_id INT NOT NULL,
        physical_size VARCHAR(20) NOT NULL,
        canvas_config_json NVARCHAR(MAX) NOT NULL,
        preview_file_id INT NULL,
        print_file_id INT NULL,
        created_at DATETIME2 NOT NULL CONSTRAINT DF_designs_versions_created_at DEFAULT SYSUTCDATETIME(),
        CONSTRAINT CK_designs_versions_version_no CHECK (version_no > 0),
        CONSTRAINT CK_designs_versions_canvas_config_json CHECK (ISJSON(canvas_config_json) = 1),
        CONSTRAINT UQ_designs_versions_design_version UNIQUE (design_id, version_id),
        CONSTRAINT UQ_designs_versions_design_no UNIQUE (design_id, version_no),
        CONSTRAINT FK_designs_versions_designs FOREIGN KEY (design_id) REFERENCES dbo.designs(design_id),
        CONSTRAINT FK_designs_versions_templates FOREIGN KEY (template_id) REFERENCES dbo.templates(template_id),
        CONSTRAINT FK_designs_versions_preview_files FOREIGN KEY (preview_file_id) REFERENCES dbo.files(file_id),
        CONSTRAINT FK_designs_versions_print_files FOREIGN KEY (print_file_id) REFERENCES dbo.files(file_id)
    );
END;

IF EXISTS (
    SELECT 1
    FROM (VALUES
        (N'combo_groups', N'combo_group_id', N'int', 4, 0),
        (N'combo_groups', N'user_id', N'int', 4, 0),
        (N'combo_groups', N'created_at', N'datetime2', 8, 0),
        (N'designs', N'design_id', N'int', 4, 0),
        (N'designs', N'user_id', N'int', 4, 0),
        (N'designs', N'product_id', N'int', 4, 0),
        (N'designs', N'combo_group_id', N'int', 4, 1),
        (N'designs', N'created_at', N'datetime2', 8, 0),
        (N'design_versions', N'version_id', N'int', 4, 0),
        (N'design_versions', N'design_id', N'int', 4, 0),
        (N'design_versions', N'version_no', N'int', 4, 0),
        (N'design_versions', N'template_id', N'int', 4, 0),
        (N'design_versions', N'physical_size', N'varchar', 20, 0),
        (N'design_versions', N'canvas_config_json', N'nvarchar', -1, 0),
        (N'design_versions', N'preview_file_id', N'int', 4, 1),
        (N'design_versions', N'print_file_id', N'int', 4, 1),
        (N'design_versions', N'created_at', N'datetime2', 8, 0)
    ) AS expected(table_name, column_name, type_name, max_length, is_nullable)
    LEFT JOIN sys.tables AS t
      ON t.name = expected.table_name AND SCHEMA_NAME(t.schema_id) = N'dbo'
    LEFT JOIN sys.columns AS c
      ON c.object_id = t.object_id AND c.name = expected.column_name
    WHERE c.column_id IS NULL
       OR TYPE_NAME(c.system_type_id) <> expected.type_name
       OR c.max_length <> expected.max_length
       OR c.is_nullable <> expected.is_nullable
)
    THROW 52003, N'Studio table columns do not match the approved baseline contract.', 1;

IF COL_LENGTH(N'dbo.design_versions', N'canvas_json') IS NOT NULL
   OR COL_LENGTH(N'dbo.design_versions', N'preview_url') IS NOT NULL
   OR COL_LENGTH(N'dbo.design_versions', N'png_url') IS NOT NULL
   OR COL_LENGTH(N'dbo.design_versions', N'version_number') IS NOT NULL
    THROW 52004, N'Legacy design_versions columns exist; inspect manually before migration.', 1;

IF NOT EXISTS (
    SELECT 1 FROM sys.check_constraints
    WHERE parent_object_id = OBJECT_ID(N'dbo.design_versions')
      AND definition LIKE N'%ISJSON%canvas_config_json%'
      AND is_disabled = 0 AND is_not_trusted = 0
)
    THROW 52005, N'design_versions.canvas_config_json needs an enabled, trusted ISJSON constraint.', 1;

IF EXISTS (
    SELECT expected.parent_table, expected.parent_column, expected.referenced_table, expected.referenced_column
    FROM (VALUES
        (N'combo_groups', N'user_id', N'users', N'user_id'),
        (N'designs', N'user_id', N'users', N'user_id'),
        (N'designs', N'product_id', N'products', N'product_id'),
        (N'designs', N'combo_group_id', N'combo_groups', N'combo_group_id'),
        (N'design_versions', N'design_id', N'designs', N'design_id'),
        (N'design_versions', N'template_id', N'templates', N'template_id'),
        (N'design_versions', N'preview_file_id', N'files', N'file_id'),
        (N'design_versions', N'print_file_id', N'files', N'file_id')
    ) AS expected(parent_table, parent_column, referenced_table, referenced_column)
    WHERE NOT EXISTS (
        SELECT 1
        FROM sys.foreign_keys AS fk
        JOIN sys.foreign_key_columns AS fkc ON fkc.constraint_object_id = fk.object_id
        JOIN sys.tables AS parent_table
          ON parent_table.object_id = fkc.parent_object_id
        JOIN sys.columns AS parent_column
          ON parent_column.object_id = fkc.parent_object_id
         AND parent_column.column_id = fkc.parent_column_id
        JOIN sys.tables AS referenced_table
          ON referenced_table.object_id = fkc.referenced_object_id
        JOIN sys.columns AS referenced_column
          ON referenced_column.object_id = fkc.referenced_object_id
         AND referenced_column.column_id = fkc.referenced_column_id
        WHERE SCHEMA_NAME(parent_table.schema_id) = N'dbo'
          AND parent_table.name = expected.parent_table
          AND parent_column.name = expected.parent_column
          AND SCHEMA_NAME(referenced_table.schema_id) = N'dbo'
          AND referenced_table.name = expected.referenced_table
          AND referenced_column.name = expected.referenced_column
          AND fk.is_disabled = 0
          AND fk.is_not_trusted = 0
    )
)
    THROW 52006, N'Studio foreign keys do not match the approved module relationships.', 1;

SELECT N'dbo.combo_groups' AS table_name, COUNT(*) AS column_count
FROM sys.columns WHERE object_id = OBJECT_ID(N'dbo.combo_groups')
UNION ALL
SELECT N'dbo.designs', COUNT(*)
FROM sys.columns WHERE object_id = OBJECT_ID(N'dbo.designs')
UNION ALL
SELECT N'dbo.design_versions', COUNT(*)
FROM sys.columns WHERE object_id = OBJECT_ID(N'dbo.design_versions');
