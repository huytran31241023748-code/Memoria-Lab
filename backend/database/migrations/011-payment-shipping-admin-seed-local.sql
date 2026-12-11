-- 011 · Vũ Huy · GĐ3 · Phần 2/3 DỮ LIỆU THỬ LOCAL: bổ sung lô vận chuyển cho đơn cũ chưa có lô.
-- CHỈ DÙNG TRÊN SQL SERVER LOCAL để thử màn Admin Vận chuyển. KHÔNG chạy trên Azure chung.
-- Không tạo đơn, tài khoản, lần thanh toán hay mã vận đơn giả. Không duyệt biểu phí, không ghi approved_by.
-- Đơn mới đã có lô vận chuyển do transaction tạo đơn của Quyên gọi createShipment; tệp này chỉ lấp đơn tạo trước đó.
-- Chỉ INSERT dòng còn thiếu (NOT EXISTS), chạy lại không tạo trùng. Không UPDATE/DELETE/DROP/TRUNCATE.
SET NOCOUNT ON;
SET XACT_ABORT ON;

IF DB_NAME() IN (N'master', N'model', N'msdb', N'tempdb')
    THROW 52311, N'Chọn database của Memoria Lab trước khi chạy.', 1;
-- Chặn môi trường dùng chung: Azure SQL Database (EngineEdition 5) / Azure SQL Managed Instance (8),
-- database nghiệp vụ chung MemoriaLab_Dev, và database không mang dấu hiệu thử (tên phải chứa Local, Test hoặc GD3).
IF CAST(SERVERPROPERTY('EngineEdition') AS INT) IN (5, 8)
    THROW 52313, N'Không chạy dữ liệu thử trên Azure SQL. Tệp này chỉ dùng cho SQL Server local.', 1;
IF DB_NAME() = N'MemoriaLab_Dev'
    THROW 52314, N'Không chạy dữ liệu thử trên database nghiệp vụ chung MemoriaLab_Dev.', 1;
IF DB_NAME() NOT LIKE N'%Local%' AND DB_NAME() NOT LIKE N'%Test%' AND DB_NAME() NOT LIKE N'%GD3%'
    THROW 52315, N'Tên database phải chứa Local, Test hoặc GD3 để xác nhận đây là database thử riêng.', 1;
IF OBJECT_ID(N'dbo.shipments', N'U') IS NULL OR OBJECT_ID(N'dbo.shipment_status_history', N'U') IS NULL
    THROW 52312, N'Cần baseline Memoria Lab có shipments và shipment_status_history.', 1;

BEGIN TRY
    BEGIN TRANSACTION;

    DECLARE @created TABLE (shipment_id INT NOT NULL, order_id INT NOT NULL);

    INSERT INTO dbo.shipments (order_id, status, carrier, tracking_code, attempt_count, updated_by, updated_at)
    OUTPUT INSERTED.shipment_id, INSERTED.order_id INTO @created
    SELECT o.order_id, 'not_ready', NULL, NULL, 0, NULL, SYSUTCDATETIME()
    FROM dbo.orders o
    WHERE o.order_status <> 'cancelled'
      AND NOT EXISTS (SELECT 1 FROM dbo.shipments s WITH (UPDLOCK, HOLDLOCK) WHERE s.order_id = o.order_id);

    INSERT INTO dbo.shipment_status_history (shipment_id, from_status, to_status, actor_user_id, reason)
    SELECT shipment_id, NULL, 'not_ready', NULL, N'Bổ sung lô vận chuyển cho đơn tạo trước khi có bước tạo lô (dữ liệu thử local)'
    FROM @created;

    COMMIT TRANSACTION;
    SELECT COUNT(*) AS shipments_added FROM @created;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
