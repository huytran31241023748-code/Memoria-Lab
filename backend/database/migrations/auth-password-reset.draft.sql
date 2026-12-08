-- BAN THAO: chay sau auth-accounts-and-attempts va auth-sessions.
-- Chi tao password_reset_requests. Email dung email_outbox chung, file rieng.
-- Doc auth-handoff.md; Huy doi chieu voi script email cua Yen truoc khi gop.
-- Huy doi chieu cau truc, danh so/thu tu truoc khi ap dung vao DB chung.
-- Khong chay tu startup/build. Khong DROP/ghi de bang hoac du lieu cu.
SET XACT_ABORT ON;
IF OBJECT_ID(N'dbo.users',N'U') IS NULL OR OBJECT_ID(N'dbo.auth_sessions',N'U') IS NULL
    THROW 51020,N'Cần users và auth_sessions đúng phiên bản trước schema khôi phục.',1;
BEGIN TRY
    BEGIN TRANSACTION;
    IF OBJECT_ID(N'dbo.password_reset_requests',N'U') IS NULL
    BEGIN
        CREATE TABLE dbo.password_reset_requests (
            token_hash BINARY(32) NOT NULL CONSTRAINT PK_password_reset_requests PRIMARY KEY,
            user_id INT NOT NULL,
            created_at DATETIME2 NOT NULL,
            expires_at DATETIME2 NOT NULL,
            used_at DATETIME2 NULL,
            CONSTRAINT FK_password_reset_requests_users FOREIGN KEY(user_id) REFERENCES dbo.users(user_id),
            CONSTRAINT CK_password_reset_requests_time CHECK (
                expires_at>created_at AND expires_at<=DATEADD(MINUTE,30,created_at)
                AND (used_at IS NULL OR used_at>=created_at)
            )
        );
        CREATE INDEX IX_password_reset_requests_user ON dbo.password_reset_requests(user_id,expires_at);
    END
    ELSE IF (SELECT COUNT(*) FROM sys.columns WHERE object_id=OBJECT_ID(N'dbo.password_reset_requests') AND (
           (name=N'token_hash' AND system_type_id=TYPE_ID(N'binary') AND max_length=32 AND is_nullable=0)
        OR (name=N'user_id' AND system_type_id=TYPE_ID(N'int') AND is_nullable=0)
        OR (name IN(N'created_at',N'expires_at') AND system_type_id=TYPE_ID(N'datetime2') AND is_nullable=0)
        OR (name=N'used_at' AND system_type_id=TYPE_ID(N'datetime2') AND is_nullable=1)))<>5
        THROW 51021,N'Bảng reset đã có cấu trúc khác; cần migration riêng được duyệt.',1;

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
-- Chi tao bang token theo dac ta. Email dung dbo.email_outbox cua nhom;
-- doi chieu auth-email-outbox.draft.sql, khong tao bang outbox auth rieng.
-- Chay lai doi chieu kieu/nullable, khong sua/xoa du lieu cu.
