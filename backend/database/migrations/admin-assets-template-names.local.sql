-- Chỉ dùng cho Assets local. Tên cũ được lấy nguyên văn từ SQL trước đợt sửa ngày 12/12/2026.
-- Sources: 007-studio-template-seed.sql, 012-product-photo-scope.sql and GĐ1 catalog.
-- Đọc bằng UTF-8 và dùng trình chạy Node đi kèm để tránh làm sai dấu khi truyền mã qua shell ANSI.
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME() <> N'MemoriaLab_CuongGD3_AdminAssets'
  OR CONVERT(NVARCHAR(128), SERVERPROPERTY('ServerName')) <> N'PhuCuong\SQLEXPRESS02'
  OR CONVERT(INT, SERVERPROPERTY('EngineEdition')) <> 4
  THROW 51820, N'ADMIN_ASSETS_LOCAL_DATABASE_REQUIRED', 1;
DECLARE @fix TABLE (code VARCHAR(64), version INT, old_name NVARCHAR(200), new_name NVARCHAR(200));
INSERT @fix VALUES
(N'TPL-CD-01',1,N'Thiep ky niem',N'Thiệp kỷ niệm'),
(N'TPL-FR-01',1,N'Anh trong khung',N'Ảnh trong khung'),
(N'TPL-PS-02',1,N'Photostrip chá»§ Ä‘á» 1Ã—4',N'Photostrip chủ đề 1×4'),
(N'TPL-QR-01',1,N'Photostrip kÃ¨m vÃ¹ng QR',N'Photostrip kèm vùng QR'),
(N'TPL-SB-01',2,N'Scrapbook A5 â€” 3 áº£nh',N'Scrapbook A5 — 3 ảnh');
BEGIN TRY
  BEGIN TRANSACTION;
  IF EXISTS (SELECT 1 FROM @fix f WHERE
    (SELECT COUNT(*) FROM dbo.templates t WITH (UPDLOCK,HOLDLOCK)
      WHERE t.template_code=f.code AND t.template_version=f.version)<>1)
    THROW 51821, N'ASSET_NAME_TARGET_MISSING', 1;
  IF EXISTS (SELECT 1 FROM dbo.templates t WITH (UPDLOCK,HOLDLOCK)
    JOIN @fix f ON t.template_code=f.code AND t.template_version=f.version
    WHERE CONVERT(VARBINARY(MAX),t.name) <> CONVERT(VARBINARY(MAX),f.old_name)
      AND CONVERT(VARBINARY(MAX),t.name) <> CONVERT(VARBINARY(MAX),f.new_name))
    THROW 51822, N'ASSET_NAME_CHANGED_REVIEW_REQUIRED', 1;
  UPDATE t SET name=f.new_name,updated_at=SYSUTCDATETIME()
    FROM dbo.templates t JOIN @fix f ON t.template_code=f.code AND t.template_version=f.version
    WHERE CONVERT(VARBINARY(MAX),t.name)=CONVERT(VARBINARY(MAX),f.old_name);
  SELECT @@ROWCOUNT AS repaired;
  COMMIT TRANSACTION;
END TRY
BEGIN CATCH
  IF XACT_STATE()<>0 ROLLBACK TRANSACTION;
  THROW;
END CATCH;
