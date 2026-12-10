-- DB riêng trước; Huy rà và áp dụng Azure. Cần users/files từ baseline.
SET XACT_ABORT ON;
IF OBJECT_ID(N'dbo.users',N'U') IS NULL OR OBJECT_ID(N'dbo.files',N'U') IS NULL
    THROW 51080, N'Cần users và files trước migration avatar.', 1;
BEGIN TRANSACTION;
IF COL_LENGTH(N'dbo.users',N'avatar_file_id') IS NULL
    ALTER TABLE dbo.users ADD avatar_file_id INT NULL;
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id=OBJECT_ID(N'dbo.users')
    AND name=N'avatar_file_id' AND system_type_id=TYPE_ID(N'int') AND is_nullable=1)
    THROW 51081, N'avatar_file_id khác kiểu dự kiến.', 1;
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.users') AND name=N'FK_users_avatar_file')
    ALTER TABLE dbo.users WITH CHECK ADD CONSTRAINT FK_users_avatar_file FOREIGN KEY(avatar_file_id) REFERENCES dbo.files(file_id);
-- Chạy sau migration 006. Baseline có CK_files_1; 006 có thể bổ sung
-- CK_files_purpose hoặc tạo bảng chỉ có CK_files_purpose. Phải mở rộng tất cả
-- CHECK loại file đang có, vì SQL Server áp dụng đồng thời mọi CHECK.
DECLARE @purposeChecks TABLE (name SYSNAME PRIMARY KEY, definition NVARCHAR(MAX));
INSERT INTO @purposeChecks(name, definition)
SELECT name, definition FROM sys.check_constraints
WHERE parent_object_id=OBJECT_ID(N'dbo.files')
    AND name IN (N'CK_files_1', N'CK_files_purpose');
IF NOT EXISTS (SELECT 1 FROM @purposeChecks)
    THROW 51082, N'Không thấy CHECK loại file baseline/006; cần đối chiếu trước khi chạy.', 1;
-- Chỉ thay các định nghĩa đã biết, không vô tình xóa quy tắc bổ sung của nhóm.
IF EXISTS (SELECT 1 FROM @purposeChecks WHERE definition NOT IN (
    N'([purpose]=''music'' OR [purpose]=''share_copy'' OR [purpose]=''print'' OR [purpose]=''preview'' OR [purpose]=''source'')',
    N'([purpose]=''avatar'' OR [purpose]=''music'' OR [purpose]=''share_copy'' OR [purpose]=''print'' OR [purpose]=''preview'' OR [purpose]=''source'')'
))
    THROW 51083, N'CHECK loại file khác baseline dự kiến; không tự thay thế.', 1;
DECLARE @checkName SYSNAME, @checkSql NVARCHAR(MAX);
WHILE EXISTS (SELECT 1 FROM @purposeChecks)
BEGIN
    SELECT TOP (1) @checkName=name FROM @purposeChecks ORDER BY name;
    SET @checkSql=N'ALTER TABLE dbo.files DROP CONSTRAINT '+QUOTENAME(@checkName)+N'; '
      +N'ALTER TABLE dbo.files WITH CHECK ADD CONSTRAINT '+QUOTENAME(@checkName)
      +N' CHECK (purpose IN (''source'',''preview'',''print'',''share_copy'',''music'',''avatar''));';
    EXEC sys.sp_executesql @checkSql;
    DELETE FROM @purposeChecks WHERE name=@checkName;
END;
IF OBJECT_ID(N'dbo.CK_files_avatar',N'C') IS NULL
    ALTER TABLE dbo.files WITH CHECK ADD CONSTRAINT CK_files_avatar
      CHECK (purpose<>'avatar' OR (size_bytes<=10000000 AND mime_type IN ('image/jpeg','image/png','image/webp')));
COMMIT TRANSACTION;
