-- DB Assets thử riêng. Bổ sung ngoại lệ kích thước cho font Studio đã kiểm tra nội dung.
-- Chạy sau 006 và admin-assets-metadata.draft.sql; không sửa lại migration đã áp dụng.
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF @@SERVERNAME <> N'PhuCuong\SQLEXPRESS02'
   OR DB_NAME() <> N'MemoriaLab_CuongGD3_AdminAssets'
   OR CONVERT(INT, SERVERPROPERTY('EngineEdition')) IN (5,8)
  THROW 51820, N'Chỉ chạy trên DB Assets local.', 1;
IF OBJECT_ID(N'dbo.files',N'U') IS NULL
  THROW 51821, N'Thiếu dbo.files.', 1;
BEGIN TRY
  BEGIN TRANSACTION;
  IF NOT EXISTS (SELECT 1 FROM sys.check_constraints
      WHERE parent_object_id=OBJECT_ID(N'dbo.files') AND name=N'CK_files_ready_dimensions')
    THROW 51822, N'Thiếu CHECK ready dimensions từ 006.', 1;
  IF EXISTS (SELECT 1 FROM sys.check_constraints
      WHERE parent_object_id=OBJECT_ID(N'dbo.files') AND name=N'CK_files_ready_dimensions'
        AND definition NOT LIKE N'%studio_asset%')
  BEGIN
    IF NOT EXISTS (SELECT 1 FROM sys.check_constraints
        WHERE parent_object_id=OBJECT_ID(N'dbo.files') AND name=N'CK_files_ready_dimensions'
          AND definition=N'([status]<>''ready'' OR [purpose]=''music'' OR [width] IS NOT NULL AND [height] IS NOT NULL)')
      THROW 51823, N'CHECK ready dimensions khác bản 006; dừng để đối chiếu.', 1;
    ALTER TABLE dbo.files DROP CONSTRAINT CK_files_ready_dimensions;
    ALTER TABLE dbo.files WITH CHECK ADD CONSTRAINT CK_files_ready_dimensions CHECK (
      status<>'ready' OR purpose='music'
      OR (purpose='studio_asset' AND mime_type IN ('font/ttf','font/otf'))
      OR (width IS NOT NULL AND height IS NOT NULL)
    );
  END;
  IF NOT EXISTS (SELECT 1 FROM sys.check_constraints
      WHERE parent_object_id=OBJECT_ID(N'dbo.files') AND name=N'CK_files_studio_asset')
    ALTER TABLE dbo.files WITH CHECK ADD CONSTRAINT CK_files_studio_asset CHECK (
      purpose<>'studio_asset' OR
      (size_bytes<=10000000 AND mime_type IN
        ('image/jpeg','image/png','image/webp','font/ttf','font/otf'))
    );
  COMMIT TRANSACTION;
END TRY
BEGIN CATCH
  IF @@TRANCOUNT>0 ROLLBACK TRANSACTION;
  THROW;
END CATCH;
