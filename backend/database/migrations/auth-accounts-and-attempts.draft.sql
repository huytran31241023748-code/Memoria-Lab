-- BAN THAO DE REVIEW: Huy duyet schema/thu tu va danh so truoc khi ap dung.
-- Chay truoc auth-sessions.draft.sql. Khong duoc goi tu build/start.
-- Chua chay tren Azure; khong tu chay bang tai khoan app tren DB chung.
-- Khong sua bang/dong du lieu da ton tai. Schema da co can nguoi quan ly doi chieu rieng.
SET XACT_ABORT ON;
BEGIN TRY
    BEGIN TRANSACTION;
    IF OBJECT_ID(N'dbo.users', N'U') IS NULL
    BEGIN
        CREATE TABLE dbo.users (
            user_id INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_users PRIMARY KEY,
            email VARCHAR(254) COLLATE Latin1_General_100_BIN2 NOT NULL,
            password_hash VARCHAR(255) NOT NULL,
            role VARCHAR(16) COLLATE Latin1_General_100_BIN2 NOT NULL CONSTRAINT DF_users_role DEFAULT 'customer',
            display_name NVARCHAR(200) NOT NULL,
            phone VARCHAR(10) NULL,
            status VARCHAR(16) COLLATE Latin1_General_100_BIN2 NOT NULL CONSTRAINT DF_users_status DEFAULT 'active',
            created_at DATETIME2 NOT NULL CONSTRAINT DF_users_created_at DEFAULT SYSUTCDATETIME(),
            updated_at DATETIME2 NOT NULL CONSTRAINT DF_users_updated_at DEFAULT SYSUTCDATETIME(),
            CONSTRAINT UQ_users_email UNIQUE (email),
            CONSTRAINT CK_users_role CHECK (role IN ('customer', 'admin')),
            CONSTRAINT CK_users_status CHECK (status IN ('active', 'locked')),
            CONSTRAINT CK_users_email_normalized CHECK (
                DATALENGTH(email) = DATALENGTH(LTRIM(RTRIM(email)))
                AND email = LOWER(email) COLLATE Latin1_General_100_BIN2
                AND email NOT LIKE '% %'
            ),
            CONSTRAINT CK_users_phone CHECK (phone IS NULL OR
                (DATALENGTH(phone) = 10 AND phone LIKE '0%' AND phone NOT LIKE '%[^0-9]%'))
        );
    END
    ELSE IF COL_LENGTH(N'dbo.users', N'user_id') IS NULL
         OR COL_LENGTH(N'dbo.users', N'email') IS NULL
         OR COL_LENGTH(N'dbo.users', N'password_hash') IS NULL
         OR COL_LENGTH(N'dbo.users', N'role') IS NULL
         OR COL_LENGTH(N'dbo.users', N'display_name') IS NULL
         OR COL_LENGTH(N'dbo.users', N'phone') IS NULL
         OR COL_LENGTH(N'dbo.users', N'status') IS NULL
         OR COL_LENGTH(N'dbo.users', N'created_at') IS NULL
         OR COL_LENGTH(N'dbo.users', N'updated_at') IS NULL
        THROW 51013, N'users đã tồn tại với cột khác; cần migration riêng được duyệt.', 1;

    IF OBJECT_ID(N'dbo.login_attempts', N'U') IS NULL
    BEGIN
        CREATE TABLE dbo.login_attempts (
            attempt_key CHAR(64) COLLATE Latin1_General_100_BIN2 NOT NULL
                CONSTRAINT PK_login_attempts PRIMARY KEY,
            failure_count INT NOT NULL,
            window_started_at DATETIME2 NOT NULL,
            blocked_until DATETIME2 NULL,
            CONSTRAINT CK_login_attempts_count CHECK (failure_count BETWEEN 0 AND 5),
            CONSTRAINT CK_login_attempts_block CHECK (blocked_until IS NULL OR blocked_until >= window_started_at)
        );
    END
    ELSE IF COL_LENGTH(N'dbo.login_attempts', N'attempt_key') IS NULL
         OR COL_LENGTH(N'dbo.login_attempts', N'failure_count') IS NULL
         OR COL_LENGTH(N'dbo.login_attempts', N'window_started_at') IS NULL
         OR COL_LENGTH(N'dbo.login_attempts', N'blocked_until') IS NULL
        THROW 51014, N'login_attempts đã tồn tại với cột khác; cần migration riêng được duyệt.', 1;
    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;

-- Sau ap dung doi chieu kieu/nullable, PK/UNIQUE/CHECK voi dac ta va backend/src/models/auth/.
-- Nhanh bang da ton tai chi kiem tra ten cot, khong xac nhan toan bo rang buoc da dung.
-- Can quyen doc/ghi phu hop cho tai khoan app. Seed khong nam trong migration nay.
-- Loi trong transaction tu rollback; sau commit giu du lieu, rollback code va ban script sua rieng neu can.
