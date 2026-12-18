-- Chỉ chạy bằng SQLCMD để chuẩn bị các phụ thuộc Studio trên cơ sở dữ liệu Assets thử riêng.
IF @@SERVERNAME <> N'PhuCuong\SQLEXPRESS02'
   OR DB_NAME() <> N'MemoriaLab_CuongGD3_AdminAssets'
   OR CONVERT(INT, SERVERPROPERTY('EngineEdition')) IN (5, 8)
  THROW 51921, N'Wrong local SQL instance or database.', 1;
GO
:r backend/database/migrations/007-studio-template-seed.sql
:r backend/database/migrations/008-studio-template-background-value.sql
:r backend/database/migrations/012-product-photo-scope.sql
