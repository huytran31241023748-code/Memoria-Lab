-- Migration: Bổ sung thời điểm gửi email lần đầu để kiểm soát idempotency window.
SET XACT_ABORT ON;
SET NOCOUNT ON;
-- Kiểm tra bảng email_outbox và migration 016 đã được thực thi.
-- Nếu thiếu điều kiện tiên quyết, dừng migration và thông báo lỗi.
IF OBJECT_ID(N'dbo.email_outbox', N'U') IS NULL
  THROW 52601, N'Run the approved email_outbox schema first.', 1;
IF COL_LENGTH(N'dbo.email_outbox', N'last_attempt_at') IS NULL
  THROW 52602, N'Run migration 016 before migration 018.', 1;
-- Thực hiện thay đổi trong transaction để đảm bảo tính toàn vẹn dữ liệu.
BEGIN TRY
BEGIN TRANSACTION;

IF COL_LENGTH(N'dbo.email_outbox', N'first_attempt_at') IS NULL
  ALTER TABLE dbo.email_outbox ADD first_attempt_at DATETIME2 NULL;

EXEC sys.sp_executesql N'
  UPDATE dbo.email_outbox
  SET first_attempt_at = COALESCE(last_attempt_at, created_at)
  WHERE attempts > 0 AND first_attempt_at IS NULL;';

COMMIT TRANSACTION;
END TRY
BEGIN CATCH
  IF XACT_STATE()<>0 ROLLBACK TRANSACTION;
  THROW;
END CATCH;
-- Phạm vi tác động: Cấu trúc và dữ liệu bảng dbo.email_outbox.
-- Kiểm tra: Xác nhận cột first_attempt_at tồn tại và dữ liệu
-- của các email đã thử gửi được bổ sung thời điểm phù hợp.