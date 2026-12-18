-- Chỉ chạy bằng SQLCMD; áp dụng migration 006 hiện có trên database Assets riêng.
IF @@SERVERNAME <> N'PhuCuong\SQLEXPRESS02'
   OR DB_NAME() <> N'MemoriaLab_CuongGD3_AdminAssets'
   OR CONVERT(INT, SERVERPROPERTY('EngineEdition')) IN (5, 8)
  THROW 51920, N'Wrong local SQL instance or database.', 1;
GO
:r backend/database/migrations/006-uploads-files-schema.sql
