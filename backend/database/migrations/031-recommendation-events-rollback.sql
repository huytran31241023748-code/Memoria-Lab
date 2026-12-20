-- 031 · Hoàn tác đề xuất sản phẩm — Vũ Huy, 18/12/2026.
-- Chỉ xóa dbo.recommendation_events (lịch sử hành vi). Không chạm orders, products, users, product_views.
-- Khi bảng còn dữ liệu: dừng, trừ khi đặt @confirm_delete_events = 1 (dữ liệu hành vi mất vĩnh viễn).
-- Trước khi hoàn tác trên DB chung: tắt API/khối đề xuất (frontend tự ẩn khi API trả 503).
SET NOCOUNT ON;
SET XACT_ABORT ON;
DECLARE @confirm_delete_events BIT = 0;

IF DB_NAME() IN (N'master', N'model', N'msdb', N'tempdb')
    THROW 53111, N'Chọn database Memoria Lab trước khi hoàn tác.', 1;

IF OBJECT_ID(N'dbo.recommendation_events', N'U') IS NULL
BEGIN
    SELECT N'Không có dbo.recommendation_events; không cần hoàn tác.' AS result;
    RETURN;
END;

IF @confirm_delete_events = 0 AND EXISTS (SELECT 1 FROM dbo.recommendation_events)
    THROW 53112, N'Bảng còn dữ liệu hành vi. Sao lưu nếu cần rồi đặt @confirm_delete_events = 1.', 1;

BEGIN TRY
    BEGIN TRANSACTION;
    DROP TABLE dbo.recommendation_events;
    COMMIT TRANSACTION;
    SELECT N'Đã hoàn tác 031: xóa dbo.recommendation_events.' AS result;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
