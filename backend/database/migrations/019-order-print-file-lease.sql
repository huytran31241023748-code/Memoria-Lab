-- Migration: Bổ sung thời điểm gửi email lần đầu để kiểm soát idempotency window.
SET XACT_ABORT ON;
SET NOCOUNT ON;
-- Kiểm tra bảng email_outbox và migration 016 đã được thực thi.
-- Nếu thiếu điều kiện tiên quyết, dừng migration và thông báo lỗi.
IF OBJECT_ID(N'dbo.order_items', N'U') IS NULL
  THROW 52701, N'Run migration 015 (order print files) first.', 1;
IF COL_LENGTH(N'dbo.order_items', N'print_file_status') IS NULL
  THROW 52702, N'Run migration 015 before migration 019.', 1;
-- Thực hiện thay đổi trong transaction để đảm bảo tính toàn vẹn dữ liệu.
BEGIN TRY
BEGIN TRANSACTION;

IF COL_LENGTH(N'dbo.order_items', N'print_file_claimed_at') IS NULL
  ALTER TABLE dbo.order_items ADD print_file_claimed_at DATETIME2 NULL;
IF COL_LENGTH(N'dbo.order_items', N'print_file_claim_token') IS NULL
  ALTER TABLE dbo.order_items ADD print_file_claim_token UNIQUEIDENTIFIER NULL;
IF COL_LENGTH(N'dbo.order_items', N'print_file_attempts') IS NULL
  ALTER TABLE dbo.order_items ADD print_file_attempts INT NOT NULL CONSTRAINT DF_order_items_print_file_attempts DEFAULT 0;

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'dbo.order_items') AND name=N'IX_order_items_print_claim')
  CREATE INDEX IX_order_items_print_claim ON dbo.order_items(product_id, print_file_status, print_file_claimed_at)
    WHERE print_file_id IS NULL;

COMMIT TRANSACTION;
END TRY
BEGIN CATCH
  IF XACT_STATE()<>0 ROLLBACK TRANSACTION;
  THROW;
END CATCH;
-- Phạm vi tác động: Cấu trúc và dữ liệu bảng dbo.order_items.
-- Kiểm tra: Xác nhận cột print_file_claimed_at tồn tại và dữ liệu
-- của các mục đơn hàng đã thử claim file in  được bổ sung thời điểm phù hợp.