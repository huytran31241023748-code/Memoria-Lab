-- Migration: Cập nhật các trạng thái được phép của tệp.
SET XACT_ABORT ON;
SET NOCOUNT ON;
-- Kiểm tra bảng files và constraint trạng thái hiện có.
-- Dừng migration nếu thiếu bảng hoặc constraint cần thiết.
IF OBJECT_ID(N'dbo.files', N'U') IS NULL
  THROW 52201, N'Run the approved files schema first.', 1;
IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE parent_object_id=OBJECT_ID(N'dbo.files') AND name=N'CK_files_status')
  THROW 52202, N'Expected dbo.files.CK_files_status was not found; inspect schema before continuing.', 1;
-- Nếu constraint chưa hỗ trợ các trạng thái mới,
-- thay thế bằng danh sách trạng thái được phép.
IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE parent_object_id=OBJECT_ID(N'dbo.files') AND name=N'CK_files_status'
  AND (definition NOT LIKE N'%verifying%' OR definition NOT LIKE N'%unavailable%' OR definition NOT LIKE N'%processing%'))
BEGIN
  ALTER TABLE dbo.files DROP CONSTRAINT CK_files_status;
  ALTER TABLE dbo.files WITH CHECK ADD CONSTRAINT CK_files_status
    CHECK (status IN ('pending','verifying','unavailable','processing','ready','failed','deleted'));
END;
-- Kiểm tra và áp dụng constraint trên toàn bộ dữ liệu hiện có.
ALTER TABLE dbo.files WITH CHECK CHECK CONSTRAINT CK_files_status;
-- Phạm vi tác động: Constraint CK_files_status của bảng dbo.files.
