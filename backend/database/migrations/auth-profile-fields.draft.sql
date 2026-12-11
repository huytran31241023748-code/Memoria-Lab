-- Chạy sau khi đã có dbo.users. Không đặt giá trị cho tài khoản hiện hữu.
SET XACT_ABORT ON;
IF OBJECT_ID(N'dbo.users', N'U') IS NULL
    THROW 51070, N'Cần bảng dbo.users trước khi bổ sung trường hồ sơ.', 1;

BEGIN TRANSACTION;

IF COL_LENGTH(N'dbo.users', N'birth_date') IS NULL
    ALTER TABLE dbo.users ADD birth_date DATE NULL;

IF COL_LENGTH(N'dbo.users', N'gender') IS NULL
    ALTER TABLE dbo.users ADD gender VARCHAR(16) COLLATE Latin1_General_100_BIN2 NULL
        CONSTRAINT CK_users_profile_gender CHECK (gender IN ('male', 'female', 'other'));

IF NOT EXISTS (
    SELECT 1 FROM sys.columns
    WHERE object_id = OBJECT_ID(N'dbo.users') AND name = N'birth_date'
      AND system_type_id = TYPE_ID(N'date') AND is_nullable = 1
)
OR NOT EXISTS (
    SELECT 1 FROM sys.columns
    WHERE object_id = OBJECT_ID(N'dbo.users') AND name = N'gender'
      AND system_type_id = TYPE_ID(N'varchar') AND max_length = 16 AND is_nullable = 1
)
    THROW 51071, N'Kiểu dữ liệu hồ sơ khác dự kiến. Cần rà lại schema trước khi triển khai.', 1;

COMMIT TRANSACTION;
