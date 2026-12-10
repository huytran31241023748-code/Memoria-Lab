-- BAN THAO DE REVIEW: Huy duyet cau truc/thu tu va doi ten co so migration truoc khi ap dung.
-- Khong tu chay tren Azure chung; script nay khong duoc goi tu build/start.
-- Dieu kien: dbo.users da co user_id INT PK va cac cot email/password_hash/role/status/display_name/phone.
-- Chi tao auth_sessions theo dac ta chung; khong tao/thay doi users, khong seed tai khoan.
-- Chua chay SQL thuc te. Xem backend/README.md, muc Nen phien xac thuc GD2.
SET XACT_ABORT ON;

IF OBJECT_ID(N'dbo.users', N'U') IS NULL
    THROW 51010, N'Cần bản schema users đã được duyệt trước khi tạo phiên.', 1;

IF NOT EXISTS (
    SELECT 1 FROM sys.columns
    WHERE object_id = OBJECT_ID(N'dbo.users') AND name = N'user_id'
      AND system_type_id = TYPE_ID(N'int') AND is_nullable = 0
)
    THROW 51011, N'users.user_id chưa khớp kiểu INT bắt buộc của đặc tả phiên.', 1;

BEGIN TRY
    BEGIN TRANSACTION;
    IF OBJECT_ID(N'dbo.auth_sessions', N'U') IS NULL
    BEGIN
        CREATE TABLE dbo.auth_sessions (
            session_token_hash BINARY(32) NOT NULL,
            user_id INT NOT NULL,
            created_at DATETIME2 NOT NULL,
            expires_at DATETIME2 NOT NULL,
            absolute_expires_at DATETIME2 NOT NULL,
            revoked_at DATETIME2 NULL,
            CONSTRAINT PK_auth_sessions PRIMARY KEY (session_token_hash),
            CONSTRAINT FK_auth_sessions_users FOREIGN KEY (user_id) REFERENCES dbo.users(user_id),
            CONSTRAINT CK_auth_sessions_lifetime CHECK (
                created_at <= expires_at AND expires_at <= absolute_expires_at
                AND absolute_expires_at <= DATEADD(HOUR, 24, created_at)
                AND (revoked_at IS NULL OR revoked_at >= created_at)
            )
        );
        CREATE INDEX IX_auth_sessions_user_id ON dbo.auth_sessions(user_id);
    END
    ELSE
    BEGIN
        -- Chay lai chi doi chieu kieu cot; khong sua bang hay xoa phien da co.
        IF (SELECT COUNT(*) FROM sys.columns WHERE object_id = OBJECT_ID(N'dbo.auth_sessions') AND (
              (name = N'session_token_hash' AND system_type_id = TYPE_ID(N'binary') AND max_length = 32 AND is_nullable = 0)
           OR (name = N'user_id' AND system_type_id = TYPE_ID(N'int') AND is_nullable = 0)
           OR (name IN (N'created_at', N'expires_at', N'absolute_expires_at') AND system_type_id = TYPE_ID(N'datetime2') AND is_nullable = 0)
           OR (name = N'revoked_at' AND system_type_id = TYPE_ID(N'datetime2') AND is_nullable = 1)
        )) <> 6
            THROW 51012, N'auth_sessions đã tồn tại với cấu trúc khác; cần rà migration riêng.', 1;
    END;
    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;

-- Xac minh sau ap dung: sys.columns, PK/FK/CHECK va index cua auth_sessions;
-- sau do thu tao/doc/gia han/thu hoi phien bang tai khoan gia duoc phep.
-- Loi trong transaction tu rollback. Sau khi da commit/co du lieu, giu bang va phien;
-- rollback ung dung neu can, ban migration sua rieng; khong DROP bang dang duoc su dung.
