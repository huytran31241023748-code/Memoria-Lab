-- Migration: Bổ sung thông tin xác thực quyền xử lý tệp.
-- Bật chế độ tự động rollback transaction khi xảy ra lỗi.
SET XACT_ABORT ON;
-- Thực hiện thay đổi cấu trúc bảng trong transaction.
BEGIN TRANSACTION;
-- Thêm mã định danh xác thực nếu cột chưa tồn tại.
IF COL_LENGTH('dbo.files', 'verification_token') IS NULL
    ALTER TABLE dbo.files ADD verification_token UNIQUEIDENTIFIER NULL;
-- Thêm thời hạn hiệu lực của mã xác thực nếu cột chưa tồn tại.
IF COL_LENGTH('dbo.files', 'verification_until') IS NULL
    ALTER TABLE dbo.files ADD verification_until DATETIME2 NULL;
COMMIT TRANSACTION;
-- Phạm vi tác động: Bổ sung hai cột vào bảng dbo.files,
-- không xóa hoặc thay đổi dữ liệu tệp hiện có.