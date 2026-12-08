-- BAN THAO: bang email_outbox dung chung theo QUY UOC CHUNG, khong tao outbox auth rieng.
-- Huy/Yen doi chieu voi script email da co, chon mot nguon va danh so truoc khi ap dung.
-- Phu thuoc users va orders; order_id NULL cho email tai khoan, co FK cho email don hang.
SET XACT_ABORT ON;
IF OBJECT_ID(N'dbo.users',N'U') IS NULL OR OBJECT_ID(N'dbo.orders',N'U') IS NULL
    THROW 51040,N'Cần users và orders trước email_outbox dùng chung.',1;
BEGIN TRY
    BEGIN TRANSACTION;
    IF OBJECT_ID(N'dbo.email_outbox',N'U') IS NULL
    BEGIN
        CREATE TABLE dbo.email_outbox (
            email_id INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_email_outbox PRIMARY KEY,
            user_id INT NOT NULL,
            order_id INT NULL,
            event_key VARCHAR(128) COLLATE Latin1_General_100_BIN2 NOT NULL,
            kind VARCHAR(32) NOT NULL,
            status VARCHAR(16) NOT NULL CONSTRAINT DF_email_outbox_status DEFAULT 'pending',
            attempts INT NOT NULL CONSTRAINT DF_email_outbox_attempts DEFAULT 0,
            last_error NVARCHAR(512) NULL,
            created_at DATETIME2 NOT NULL CONSTRAINT DF_email_outbox_created_at DEFAULT SYSUTCDATETIME(),
            sent_at DATETIME2 NULL,
            CONSTRAINT FK_email_outbox_users FOREIGN KEY(user_id) REFERENCES dbo.users(user_id),
            CONSTRAINT FK_email_outbox_orders FOREIGN KEY(order_id) REFERENCES dbo.orders(order_id),
            CONSTRAINT UQ_email_outbox_event_key UNIQUE(event_key),
            CONSTRAINT CK_email_outbox_attempts CHECK(attempts>=0),
            CONSTRAINT CK_email_outbox_time CHECK(sent_at IS NULL OR sent_at>=created_at)
        );
        CREATE INDEX IX_email_outbox_dispatch ON dbo.email_outbox(kind,status,created_at);
    END;
    IF (SELECT COUNT(*) FROM sys.columns WHERE object_id=OBJECT_ID(N'dbo.email_outbox') AND (
           (name IN(N'email_id',N'user_id') AND system_type_id=TYPE_ID(N'int') AND is_nullable=0)
        OR (name=N'order_id' AND system_type_id=TYPE_ID(N'int') AND is_nullable=1)
        OR (name=N'event_key' AND system_type_id=TYPE_ID(N'varchar') AND max_length>=128 AND is_nullable=0)
        OR (name=N'kind' AND system_type_id=TYPE_ID(N'varchar') AND max_length>=32 AND is_nullable=0)
        OR (name=N'status' AND system_type_id=TYPE_ID(N'varchar') AND max_length>=16 AND is_nullable=0)
        OR (name=N'attempts' AND system_type_id=TYPE_ID(N'int') AND is_nullable=0)
        OR (name=N'last_error' AND system_type_id=TYPE_ID(N'nvarchar') AND (max_length>=1024 OR max_length=-1) AND is_nullable=1)
        OR (name=N'created_at' AND system_type_id=TYPE_ID(N'datetime2') AND is_nullable=0)
        OR (name=N'sent_at' AND system_type_id=TYPE_ID(N'datetime2') AND is_nullable=1)))<>10
        THROW 51041,N'email_outbox đã có cấu trúc khác; phối hợp bên email, không tự ghi đè.',1;
    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
-- Auth chi xu ly event_key auth:* va kind password_reset/password_changed.
-- pending/failed -> sending -> sent; loi gui tra failed, giu event_key va ghi ma loi an toan.
-- Khong CHECK tap kind/status chung de khong ap quy tac auth cho cac module khac.
-- Can doi chieu PK/FK/UNIQUE/CHECK/default va rang buoc cua bang da ton tai truoc nghiem thu.
