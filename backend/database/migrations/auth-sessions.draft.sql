-- Bản thảo để rà cấu trúc, thứ tự và tên migration trước khi áp dụng.
-- Chạy thủ công trong môi trường phù hợp; build và start không gọi tệp này.
-- Cần dbo.users với user_id kiểu INT là khóa chính và đủ các cột email, password_hash, role, status, display_name, phone.
-- Tạo bảng auth_sessions theo đặc tả phiên. Giữ nguyên dbo.users và dữ liệu tài khoản hiện có.
-- Bản thảo chưa được dùng làm minh chứng đã chạy SQL. Xem backend/README.md, mục Nền phiên xác thực giai đoạn 2.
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
        -- Khi chạy lại, chỉ đối chiếu kiểu cột. Giữ nguyên bảng và phiên đã lưu.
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

-- Sau khi áp dụng, kiểm tra sys.columns, khóa, ràng buộc và chỉ mục của auth_sessions.
-- Sau đó thử tạo, đọc, gia hạn và thu hồi phiên bằng tài khoản thử được cấp.
-- Lỗi trong giao dịch sẽ hoàn tác. Khi giao dịch đã xác nhận và có dữ liệu, giữ bảng cùng phiên đang dùng.
-- Nếu cần hoàn tác ứng dụng, lập migration sửa riêng cho dữ liệu đang sử dụng.
