-- Kiểm tra metadata files trên DB Assets local; mọi INSERT đều rollback.
-- Cần một tài khoản thử đã đăng ký. Không ghi object R2.
SET NOCOUNT ON;
IF @@SERVERNAME <> N'PhuCuong\SQLEXPRESS02'
   OR DB_NAME() <> N'MemoriaLab_CuongGD3_AdminAssets'
   OR CONVERT(INT, SERVERPROPERTY('EngineEdition')) IN (5,8)
  THROW 51830, N'Chỉ kiểm tra DB Assets local.', 1;
DECLARE @user_id INT=(SELECT TOP (1) user_id FROM dbo.users WHERE role='customer' ORDER BY user_id);
IF @user_id IS NULL THROW 51831, N'Cần tài khoản Customer thử.', 1;

BEGIN TRANSACTION;
BEGIN TRY
  INSERT dbo.files(user_id,purpose,storage_key,mime_type,size_bytes,width,height,status)
  VALUES (@user_id,'studio_asset',N'studio/verify/'+CONVERT(NVARCHAR(36),NEWID()),
    'image/png',100,1,1,'ready');
  INSERT dbo.files(user_id,purpose,storage_key,mime_type,size_bytes,width,height,status)
  VALUES (@user_id,'studio_asset',N'studio/verify/'+CONVERT(NVARCHAR(36),NEWID()),
    'font/ttf',100,NULL,NULL,'ready');
  SELECT COUNT(*) AS valid_rows_in_transaction FROM dbo.files
    WHERE user_id=@user_id AND storage_key LIKE N'studio/verify/%';
  ROLLBACK TRANSACTION;
END TRY
BEGIN CATCH
  IF @@TRANCOUNT>0 ROLLBACK TRANSACTION;
  THROW;
END CATCH;

BEGIN TRANSACTION;
BEGIN TRY
  INSERT dbo.files(user_id,purpose,storage_key,mime_type,size_bytes,width,height,status)
  VALUES (@user_id,'studio_asset',N'studio/verify/'+CONVERT(NVARCHAR(36),NEWID()),
    'image/png',100,NULL,NULL,'ready');
  ROLLBACK TRANSACTION;
  THROW 51832, N'Ảnh ready thiếu dimensions không bị CHECK chặn.', 1;
END TRY
BEGIN CATCH
  DECLARE @error_number INT=ERROR_NUMBER();
  IF @@TRANCOUNT>0 ROLLBACK TRANSACTION;
  IF @error_number<>547 THROW;
  SELECT @error_number AS missing_image_dimensions_rejected;
END CATCH;

SELECT COUNT(*) AS persistent_verify_rows FROM dbo.files
  WHERE user_id=@user_id AND storage_key LIKE N'studio/verify/%';
