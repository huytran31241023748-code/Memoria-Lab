-- 031 · Đề xuất sản phẩm cá nhân hóa trên trang chủ — Vũ Huy, 18/12/2026.
-- Số 031: migration cuối hiện có là 030-address-wards.sql (đã đối chiếu thư mục migrations ngày 18/12/2026).
-- Chạy sau baseline + 014. Chạy lại được. Không seed, không sửa create-tables.sql, product_views hay bảng cũ khác.
-- Thêm dbo.recommendation_events: lịch sử hành vi view/search/cart_add/wishlist_add của khách.
--   user_id      tài khoản đã đăng nhập (do server xác định từ phiên, không nhận từ client).
--   visitor_hash SHA-256 của cookie khách vãng lai; KHÔNG lưu token gốc.
-- Lịch sử mua KHÔNG sao chép: truy vấn trực tiếp orders/order_items đã thanh toán và chưa hủy.
-- Hoàn tác: xem 031-recommendation-events-rollback.sql (chỉ xóa bảng này; từ chối khi còn dữ liệu nếu chưa xác nhận).
SET NOCOUNT ON;
SET XACT_ABORT ON;
SET ANSI_NULLS ON;
SET ANSI_PADDING ON;
SET ANSI_WARNINGS ON;
SET ARITHABORT ON;
SET CONCAT_NULL_YIELDS_NULL ON;
SET QUOTED_IDENTIFIER ON;
SET NUMERIC_ROUNDABORT OFF;

IF DB_NAME() IN (N'master', N'model', N'msdb', N'tempdb')
   OR OBJECT_ID(N'dbo.users', N'U') IS NULL
   OR OBJECT_ID(N'dbo.products', N'U') IS NULL
   OR OBJECT_ID(N'dbo.orders', N'U') IS NULL
   OR OBJECT_ID(N'dbo.order_items', N'U') IS NULL
   OR COL_LENGTH(N'dbo.products', N'admin_removed_at') IS NULL
    THROW 53101, N'Chọn database Memoria Lab đã có baseline (users, products, orders, order_items) và 014-admin-product-catalog.sql.', 1;

-- Bảng đã tồn tại nhưng khác cấu trúc (ví dụ bản nháp cũ) thì dừng, không tự sửa.
IF OBJECT_ID(N'dbo.recommendation_events', N'U') IS NOT NULL
   AND (COL_LENGTH(N'dbo.recommendation_events', N'visitor_hash') IS NULL
     OR COL_LENGTH(N'dbo.recommendation_events', N'search_term') IS NULL)
    THROW 53102, N'dbo.recommendation_events đã có nhưng khác cấu trúc 031. Đối chiếu và hoàn tác bản cũ trước.', 1;

BEGIN TRY
    BEGIN TRANSACTION;

    IF OBJECT_ID(N'dbo.recommendation_events', N'U') IS NULL
        CREATE TABLE dbo.recommendation_events (
            event_id BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_recommendation_events PRIMARY KEY,
            user_id INT NULL,
            visitor_hash BINARY(32) NULL,
            event_type VARCHAR(24) NOT NULL,
            product_id INT NULL,
            search_term NVARCHAR(100) NULL,
            created_at DATETIME2(3) NOT NULL CONSTRAINT DF_recommendation_events_created DEFAULT SYSUTCDATETIME()
        );

    IF OBJECT_ID(N'dbo.FK_recommendation_events_user', N'F') IS NULL
        EXEC(N'ALTER TABLE dbo.recommendation_events WITH CHECK ADD CONSTRAINT FK_recommendation_events_user
        FOREIGN KEY (user_id) REFERENCES dbo.users(user_id)');

    IF OBJECT_ID(N'dbo.FK_recommendation_events_product', N'F') IS NULL
        EXEC(N'ALTER TABLE dbo.recommendation_events WITH CHECK ADD CONSTRAINT FK_recommendation_events_product
        FOREIGN KEY (product_id) REFERENCES dbo.products(product_id)');

    IF OBJECT_ID(N'dbo.CK_recommendation_events_type', N'C') IS NULL
        EXEC(N'ALTER TABLE dbo.recommendation_events WITH CHECK ADD CONSTRAINT CK_recommendation_events_type
        CHECK (event_type IN (''view'', ''search'', ''cart_add'', ''wishlist_add''))');

    -- Phải xác định được người phát sinh: tài khoản hoặc khách vãng lai.
    IF OBJECT_ID(N'dbo.CK_recommendation_events_actor', N'C') IS NULL
        EXEC(N'ALTER TABLE dbo.recommendation_events WITH CHECK ADD CONSTRAINT CK_recommendation_events_actor
        CHECK (user_id IS NOT NULL OR visitor_hash IS NOT NULL)');

    -- search: bắt buộc search_term, product_id tùy chọn. Loại khác: bắt buộc product_id, không có search_term.
    IF OBJECT_ID(N'dbo.CK_recommendation_events_payload', N'C') IS NULL
        EXEC(N'ALTER TABLE dbo.recommendation_events WITH CHECK ADD CONSTRAINT CK_recommendation_events_payload
        CHECK (
        (event_type = ''search'' AND search_term IS NOT NULL AND LEN(LTRIM(RTRIM(search_term))) > 0)
        OR (event_type <> ''search'' AND product_id IS NOT NULL AND search_term IS NULL)
        )');

    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.recommendation_events')
                   AND name = N'IX_recommendation_events_user')
        EXEC(N'CREATE INDEX IX_recommendation_events_user ON dbo.recommendation_events(user_id, created_at DESC)
        INCLUDE (event_type, product_id, search_term) WHERE user_id IS NOT NULL');

    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.recommendation_events')
                   AND name = N'IX_recommendation_events_visitor')
        EXEC(N'CREATE INDEX IX_recommendation_events_visitor ON dbo.recommendation_events(visitor_hash, created_at DESC)
        INCLUDE (event_type, product_id, search_term, user_id) WHERE visitor_hash IS NOT NULL');

    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.recommendation_events')
                   AND name = N'IX_recommendation_events_created')
        EXEC(N'CREATE INDEX IX_recommendation_events_created ON dbo.recommendation_events(created_at DESC)
        INCLUDE (event_type, product_id)');

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
