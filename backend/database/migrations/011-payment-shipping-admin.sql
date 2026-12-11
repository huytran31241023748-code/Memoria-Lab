-- 011 · Vũ Huy · GĐ3 · Phần 1/3 CẤU TRÚC: chỉ mục cho màn Admin Thanh toán/Vận chuyển.
-- Số 011: số kế tiếp sau 010, chưa nhánh nào dùng (rà 43 nhánh remote ngày 11/12/2026). Seed: 011-...-seed-local.sql; kiểm tra: 011-...-verify.sql.
-- Chỉ chạy trên SQL Server LOCAL của mình. Azure chung chỉ Huy (leader) áp dụng bằng tài khoản quản trị.
-- Không DROP, không TRUNCATE, không đổi cột/bảng/dữ liệu. Chạy lại được (IF NOT EXISTS). Lỗi thì rollback.
-- Chạy sau create-tables.sql (baseline 2026-12-09-v1).
-- Khôi phục: có thể giữ chỉ mục khi lùi backend (không ảnh hưởng dữ liệu).
SET NOCOUNT ON;
SET XACT_ABORT ON;

IF DB_NAME() IN (N'master', N'model', N'msdb', N'tempdb')
    THROW 52301, N'Chọn database của Memoria Lab trước khi chạy.', 1;
IF OBJECT_ID(N'dbo.orders', N'U') IS NULL OR OBJECT_ID(N'dbo.payment_attempts', N'U') IS NULL OR OBJECT_ID(N'dbo.shipments', N'U') IS NULL
    THROW 52302, N'Cần baseline Memoria Lab có orders, payment_attempts, shipments.', 1;

DECLARE @before INT = (SELECT COUNT(*) FROM sys.indexes
    WHERE name IN (N'IX_orders_payment_admin', N'IX_shipments_status_updated', N'IX_shipments_tracking_code'));

BEGIN TRY
    BEGIN TRANSACTION;

    -- Danh sách Admin Thanh toán: lọc theo phương thức + trạng thái thanh toán, sắp theo ngày tạo.
    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.orders') AND name = N'IX_orders_payment_admin')
        CREATE INDEX IX_orders_payment_admin ON dbo.orders(payment_method, payment_status, created_at DESC)
            INCLUDE (order_code, recipient_name, grand_total, order_status, payment_due_at);

    -- Danh sách Admin Vận chuyển: lọc theo trạng thái giao, sắp theo lần cập nhật.
    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.shipments') AND name = N'IX_shipments_status_updated')
        CREATE INDEX IX_shipments_status_updated ON dbo.shipments(status, updated_at DESC)
            INCLUDE (order_id, carrier, tracking_code);

    -- Tìm theo mã vận đơn.
    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.shipments') AND name = N'IX_shipments_tracking_code')
        CREATE INDEX IX_shipments_tracking_code ON dbo.shipments(tracking_code) WHERE tracking_code IS NOT NULL;

    COMMIT TRANSACTION;
    DECLARE @after INT = (SELECT COUNT(*) FROM sys.indexes
        WHERE name IN (N'IX_orders_payment_admin', N'IX_shipments_status_updated', N'IX_shipments_tracking_code'));
    PRINT CONCAT(N'Chỉ mục GĐ3: tạo mới ', @after - @before, N', đã có trước ', @before, N', tổng ', @after, N'/3.');
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
