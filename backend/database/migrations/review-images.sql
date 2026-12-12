/* Ảnh đánh giá: chạy sau create-tables.sql và 006-uploads-files-schema.sql.
   Chỉ Huy áp dụng trên Azure sau khi rà; tự thử trên database SQL Server riêng.
   Chạy lại an toàn nếu bảng do script này tạo đã tồn tại. Không xóa dữ liệu. */
SET XACT_ABORT ON;
SET NOCOUNT ON;
IF DB_NAME() IN (N'master', N'model', N'msdb', N'tempdb')
  THROW 51800, N'Chọn database ứng dụng, không chạy trên database hệ thống.', 1;
IF OBJECT_ID(N'dbo.reviews', N'U') IS NULL OR OBJECT_ID(N'dbo.files', N'U') IS NULL
  THROW 51801, N'Cần bảng reviews và files trước khi chạy script.', 1;
IF OBJECT_ID(N'dbo.review_images', N'U') IS NOT NULL
BEGIN
  IF COL_LENGTH(N'dbo.review_images', N'review_id') IS NULL OR COL_LENGTH(N'dbo.review_images', N'file_id') IS NULL OR COL_LENGTH(N'dbo.review_images', N'position') IS NULL
    THROW 51802, N'Bảng review_images đã tồn tại nhưng không tương thích; dừng để rà thủ công.', 1;
  IF NOT EXISTS (SELECT 1 FROM sys.key_constraints WHERE parent_object_id = OBJECT_ID(N'dbo.review_images') AND name = N'PK_review_images')
     OR NOT EXISTS (SELECT 1 FROM sys.key_constraints WHERE parent_object_id = OBJECT_ID(N'dbo.review_images') AND name = N'UQ_review_images_file')
     OR NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE parent_object_id = OBJECT_ID(N'dbo.review_images') AND name = N'CK_review_images_position' AND is_disabled = 0 AND is_not_trusted = 0)
     OR (SELECT COUNT(*) FROM sys.foreign_keys WHERE parent_object_id = OBJECT_ID(N'dbo.review_images') AND name IN (N'FK_review_images_review', N'FK_review_images_file') AND is_disabled = 0 AND is_not_trusted = 0) <> 2
    THROW 51803, N'Bảng review_images thiếu ràng buộc yêu cầu; dừng để rà thủ công.', 1;
  PRINT N'review_images đã tồn tại cùng các ràng buộc yêu cầu.';
END
ELSE
BEGIN
  CREATE TABLE dbo.review_images (
    review_id INT NOT NULL,
    file_id INT NOT NULL,
    position TINYINT NOT NULL,
    CONSTRAINT PK_review_images PRIMARY KEY (review_id, position),
    CONSTRAINT UQ_review_images_file UNIQUE (file_id),
    CONSTRAINT CK_review_images_position CHECK (position BETWEEN 1 AND 3),
    CONSTRAINT FK_review_images_review FOREIGN KEY (review_id) REFERENCES dbo.reviews(review_id),
    CONSTRAINT FK_review_images_file FOREIGN KEY (file_id) REFERENCES dbo.files(file_id)
  );
END;
