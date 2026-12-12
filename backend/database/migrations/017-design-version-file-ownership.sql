SET XACT_ABORT ON;
SET NOCOUNT ON;
IF OBJECT_ID(N'dbo.design_version_files',N'U') IS NULL
  THROW 52501,N'Run migration 011 first.',1;
IF OBJECT_ID(N'dbo.design_versions',N'U') IS NULL OR OBJECT_ID(N'dbo.designs',N'U') IS NULL OR OBJECT_ID(N'dbo.files',N'U') IS NULL
  THROW 52504,N'Run the approved designs and files schemas first.',1;

BEGIN TRY
BEGIN TRANSACTION;

-- ---- dbo.design_version_files.user_id ----
IF COL_LENGTH(N'dbo.design_version_files',N'user_id') IS NULL
  ALTER TABLE dbo.design_version_files ADD user_id INT NULL;

-- check này KHÔNG đụng cột mới (chỉ so designs.user_id với files.user_id) nên giữ nguyên, không cần dynamic SQL
IF EXISTS (
  SELECT 1 FROM dbo.design_version_files svf
  JOIN dbo.designs d ON d.design_id=svf.design_id
  JOIN dbo.files f ON f.file_id=svf.file_id
  WHERE d.user_id<>f.user_id
)
  THROW 52502,N'File owner differs from design owner; resolve records before adding ownership constraints.',1;

EXEC sys.sp_executesql N'
  UPDATE svf SET user_id=d.user_id
  FROM dbo.design_version_files svf JOIN dbo.designs d ON d.design_id=svf.design_id
  WHERE svf.user_id IS NULL;';

DECLARE @n INT;
EXEC sys.sp_executesql N'SELECT @n = COUNT(*) FROM dbo.design_version_files WHERE user_id IS NULL;',
  N'@n INT OUTPUT', @n=@n OUTPUT;
IF @n > 0
  THROW 52503,N'Could not resolve owner for every design source file.',1;

ALTER TABLE dbo.design_version_files ALTER COLUMN user_id INT NOT NULL;

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'dbo.files') AND name=N'UX_files_file_user')
  CREATE UNIQUE INDEX UX_files_file_user ON dbo.files(file_id,user_id);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'dbo.designs') AND name=N'UX_designs_design_user')
  CREATE UNIQUE INDEX UX_designs_design_user ON dbo.designs(design_id,user_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.design_version_files') AND name=N'FK_design_version_files_design_owner')
  ALTER TABLE dbo.design_version_files WITH CHECK ADD CONSTRAINT FK_design_version_files_design_owner
    FOREIGN KEY(design_id,user_id) REFERENCES dbo.designs(design_id,user_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.design_version_files') AND name=N'FK_design_version_files_file_owner')
  ALTER TABLE dbo.design_version_files WITH CHECK ADD CONSTRAINT FK_design_version_files_file_owner
    FOREIGN KEY(file_id,user_id) REFERENCES dbo.files(file_id,user_id);

-- ---- dbo.design_versions.user_id ----
IF COL_LENGTH(N'dbo.design_versions',N'user_id') IS NULL
  ALTER TABLE dbo.design_versions ADD user_id INT NULL;

EXEC sys.sp_executesql N'
  UPDATE v SET user_id=d.user_id
  FROM dbo.design_versions v JOIN dbo.designs d ON d.design_id=v.design_id
  WHERE v.user_id IS NULL;';

EXEC sys.sp_executesql N'SELECT @n = COUNT(*) FROM dbo.design_versions v
  JOIN dbo.designs d ON d.design_id=v.design_id WHERE v.user_id<>d.user_id;',
  N'@n INT OUTPUT', @n=@n OUTPUT;
IF @n > 0
  THROW 52505,N'Design version owner differs from design owner; resolve records before adding ownership constraints.',1;

EXEC sys.sp_executesql N'SELECT @n = COUNT(*) FROM dbo.design_versions v
  JOIN dbo.files f ON f.file_id=v.preview_file_id WHERE v.user_id<>f.user_id;',
  N'@n INT OUTPUT', @n=@n OUTPUT;
IF @n > 0
  THROW 52506,N'Preview file owner differs from design version owner.',1;

EXEC sys.sp_executesql N'SELECT @n = COUNT(*) FROM dbo.design_versions v
  JOIN dbo.files f ON f.file_id=v.print_file_id WHERE v.user_id<>f.user_id;',
  N'@n INT OUTPUT', @n=@n OUTPUT;
IF @n > 0
  THROW 52507,N'Print file owner differs from design version owner.',1;

EXEC sys.sp_executesql N'SELECT @n = COUNT(*) FROM dbo.design_versions WHERE user_id IS NULL;',
  N'@n INT OUTPUT', @n=@n OUTPUT;
IF @n > 0
  THROW 52508,N'Could not resolve owner for every design version.',1;

ALTER TABLE dbo.design_versions ALTER COLUMN user_id INT NOT NULL;

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'dbo.design_versions') AND name=N'UX_design_versions_version_owner')
  CREATE UNIQUE INDEX UX_design_versions_version_owner ON dbo.design_versions(design_id,version_id,user_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.design_versions') AND name=N'FK_design_versions_design_owner')
  ALTER TABLE dbo.design_versions WITH CHECK ADD CONSTRAINT FK_design_versions_design_owner
    FOREIGN KEY(design_id,user_id) REFERENCES dbo.designs(design_id,user_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.design_versions') AND name=N'FK_design_versions_preview_owner')
  ALTER TABLE dbo.design_versions WITH CHECK ADD CONSTRAINT FK_design_versions_preview_owner
    FOREIGN KEY(preview_file_id,user_id) REFERENCES dbo.files(file_id,user_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.design_versions') AND name=N'FK_design_versions_print_owner')
  ALTER TABLE dbo.design_versions WITH CHECK ADD CONSTRAINT FK_design_versions_print_owner
    FOREIGN KEY(print_file_id,user_id) REFERENCES dbo.files(file_id,user_id);

COMMIT TRANSACTION;
END TRY
BEGIN CATCH
  IF XACT_STATE()<>0 ROLLBACK TRANSACTION;
  THROW;
END CATCH;