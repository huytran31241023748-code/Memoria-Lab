-- Tạo hộp thư Liên hệ một lần trên cơ sở dữ liệu ứng dụng. Có thể chạy lại khi bảng đã tồn tại.
SET NOCOUNT ON;
SET XACT_ABORT ON;

IF DB_NAME() IN (N'master', N'model', N'msdb', N'tempdb')
    THROW 51301, N'Chọn database Memoria Lab trước khi chạy migration Liên hệ.', 1;

BEGIN TRY
    BEGIN TRANSACTION;
    IF OBJECT_ID(N'dbo.contact_messages', N'U') IS NULL
    BEGIN
        -- Mã gửi duy nhất giúp model trả lại biên nhận cũ khi khách gửi lại cùng nội dung.
        CREATE TABLE dbo.contact_messages (
            contact_id INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_contact_messages PRIMARY KEY,
            request_id UNIQUEIDENTIFIER NOT NULL CONSTRAINT UQ_contact_messages_request UNIQUE,
            full_name NVARCHAR(100) NOT NULL,
            email VARCHAR(254) NOT NULL,
            phone VARCHAR(16) NULL,
            topic VARCHAR(20) NOT NULL,
            order_code VARCHAR(64) NULL,
            message NVARCHAR(2000) NOT NULL,
            status VARCHAR(12) NOT NULL CONSTRAINT DF_contact_messages_status DEFAULT ('new'),
            created_at DATETIME2(3) NOT NULL CONSTRAINT DF_contact_messages_created DEFAULT SYSUTCDATETIME(),
            resolved_at DATETIME2(3) NULL,
            CONSTRAINT CK_contact_messages_topic CHECK (topic IN ('product','order','feedback','other')),
            CONSTRAINT CK_contact_messages_status CHECK (
                (status = 'new' AND resolved_at IS NULL) OR (status = 'resolved' AND resolved_at IS NOT NULL)
            )
        );
        -- Hộp thư lọc theo trạng thái và đọc lùi theo mã yêu cầu để phân trang.
        CREATE INDEX IX_contact_messages_inbox ON dbo.contact_messages(status, contact_id DESC);
    END;
    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
