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
-- Mở rộng CHECK đã có trong baseline, giữ mọi loại file hiện hữu.
IF OBJECT_ID(N'dbo.CK_files_1',N'C') IS NULL
    THROW 51082, N'Không thấy CHECK loại file baseline; cần đối chiếu trước khi chạy.', 1;
DECLARE @definition NVARCHAR(MAX)=(SELECT definition FROM sys.check_constraints
    WHERE parent_object_id=OBJECT_ID(N'dbo.files') AND name=N'CK_files_1');
IF @definition NOT IN (
    N'([purpose]=''music'' OR [purpose]=''share_copy'' OR [purpose]=''print'' OR [purpose]=''preview'' OR [purpose]=''source'')',
    N'([purpose]=''avatar'' OR [purpose]=''music'' OR [purpose]=''share_copy'' OR [purpose]=''print'' OR [purpose]=''preview'' OR [purpose]=''source'')'
)
    THROW 51083, N'CHECK loại file khác baseline dự kiến; không tự thay thế.', 1;
ALTER TABLE dbo.files DROP CONSTRAINT CK_files_1;
ALTER TABLE dbo.files WITH CHECK ADD CONSTRAINT CK_files_1
    CHECK (purpose IN ('source','preview','print','share_copy','music','avatar'));
IF OBJECT_ID(N'dbo.CK_files_avatar',N'C') IS NULL
    ALTER TABLE dbo.files WITH CHECK ADD CONSTRAINT CK_files_avatar
      CHECK (purpose<>'avatar' OR (size_bytes<=10000000 AND mime_type IN ('image/jpeg','image/png','image/webp')));
COMMIT TRANSACTION;
