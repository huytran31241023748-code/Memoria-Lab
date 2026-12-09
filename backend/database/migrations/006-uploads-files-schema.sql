/* =====================================================================================
   006-uploads-files-schema.sql — Metadata và quyền sở hữu file (Yến)
   -------------------------------------------------------------------------------------
   Loại script : Tạo cấu trúc riêng của uploads; không nạp file/object giả.
   Số thứ tự   : Dự kiến sau 005; Huy xác nhận thứ tự trước khi gộp.
   Phụ thuộc   : dbo.users(user_id INT) phải là khóa duy nhất/khóa chính.
   Chạy lại    : Idempotent khi bảng dbo.files đã có đúng các cột, FK, CHECK và index.
   Khôi phục   : Chỉ khi không có dữ liệu hoặc file đang được tham chiếu; xóa index rồi
                 bảng dbo.files. Xóa SQL metadata không xóa object trên R2.

   Các trạng thái:
     pending — metadata đã tạo, upload direct-to-R2 chưa được xác minh.
     ready   — đã kiểm tra chữ ký file, MIME thực, kích thước và pixel.
     failed  — nội dung upload không hợp lệ; object bị yêu cầu xóa khỏi R2.
     deleted — trạng thái dành cho quy trình dọn file sau này; không có API xóa trong task này.
   ===================================================================================== */
SET XACT_ABORT ON;
SET NOCOUNT ON;

IF OBJECT_ID(N'dbo.users', N'U') IS NULL OR COL_LENGTH(N'dbo.users', N'user_id') IS NULL
  THROW 51600, N'Dừng: cần dbo.users.user_id INT trước khi tạo metadata upload.', 1;

IF NOT EXISTS (
  SELECT 1
  FROM sys.columns c
  WHERE c.object_id = OBJECT_ID(N'dbo.users')
    AND c.name = N'user_id'
    AND c.system_type_id = 56
)
  THROW 51601, N'Dừng: dbo.users.user_id phải là INT.', 1;

IF NOT EXISTS (
  SELECT 1
  FROM sys.indexes i
  JOIN sys.index_columns ic ON ic.object_id = i.object_id AND ic.index_id = i.index_id
  JOIN sys.columns c ON c.object_id = ic.object_id AND c.column_id = ic.column_id
  WHERE i.object_id = OBJECT_ID(N'dbo.users')
    AND i.is_unique = 1
    AND i.is_disabled = 0
    AND c.name = N'user_id'
    AND ic.key_ordinal = 1
    AND (SELECT COUNT(*) FROM sys.index_columns all_keys
         WHERE all_keys.object_id = i.object_id AND all_keys.index_id = i.index_id
           AND all_keys.key_ordinal > 0) = 1
)
  THROW 51602, N'Dừng: dbo.users.user_id phải có khóa duy nhất để làm khóa ngoại.', 1;

BEGIN TRY
  BEGIN TRANSACTION;

  IF OBJECT_ID(N'dbo.files', N'U') IS NULL
  BEGIN
    CREATE TABLE dbo.files (
      file_id INT IDENTITY(1,1) NOT NULL,
      user_id INT NOT NULL,
      purpose VARCHAR(20) NOT NULL,
      storage_key NVARCHAR(512) NOT NULL,
      mime_type VARCHAR(100) NOT NULL,
      size_bytes BIGINT NOT NULL,
      width INT NULL,
      height INT NULL,
      status VARCHAR(20) NOT NULL CONSTRAINT DF_files_status DEFAULT ('pending'),
      created_at DATETIME2(3) NOT NULL CONSTRAINT DF_files_created_at DEFAULT (SYSUTCDATETIME()),
      deleted_at DATETIME2(3) NULL,
      CONSTRAINT PK_files PRIMARY KEY CLUSTERED (file_id),
      CONSTRAINT FK_files_users FOREIGN KEY (user_id) REFERENCES dbo.users(user_id),
      CONSTRAINT UQ_files_storage_key UNIQUE (storage_key),
      CONSTRAINT CK_files_purpose CHECK (purpose IN ('source', 'preview', 'print', 'share_copy', 'music')),
      CONSTRAINT CK_files_status CHECK (status IN ('pending', 'ready', 'failed', 'deleted')),
      CONSTRAINT CK_files_size CHECK (size_bytes > 0),
      CONSTRAINT CK_files_dimensions CHECK (
        (width IS NULL AND height IS NULL)
        OR (width IS NOT NULL AND height IS NOT NULL AND width > 0 AND height > 0)
      ),
      CONSTRAINT CK_files_ready_dimensions CHECK (
        status <> 'ready' OR purpose = 'music' OR (width IS NOT NULL AND height IS NOT NULL)
      ),
      CONSTRAINT CK_files_purpose_size_type CHECK (
        (purpose <> 'source' OR
          (mime_type IN ('image/jpeg', 'image/png', 'image/webp') AND size_bytes <= 10000000))
        AND
        (purpose <> 'print' OR (mime_type = 'image/png' AND size_bytes <= 20971520))
      ),
      CONSTRAINT CK_files_deleted_at CHECK (
        (status = 'deleted' AND deleted_at IS NOT NULL)
        OR (status <> 'deleted' AND deleted_at IS NULL)
      )
    );
  END
  ELSE
  BEGIN
    IF COL_LENGTH(N'dbo.files', N'file_id') IS NULL
      OR COL_LENGTH(N'dbo.files', N'user_id') IS NULL
      OR COL_LENGTH(N'dbo.files', N'purpose') IS NULL
      OR COL_LENGTH(N'dbo.files', N'storage_key') IS NULL
      OR COL_LENGTH(N'dbo.files', N'mime_type') IS NULL
      OR COL_LENGTH(N'dbo.files', N'size_bytes') IS NULL
      OR COL_LENGTH(N'dbo.files', N'width') IS NULL
      OR COL_LENGTH(N'dbo.files', N'height') IS NULL
      OR COL_LENGTH(N'dbo.files', N'status') IS NULL
      OR COL_LENGTH(N'dbo.files', N'created_at') IS NULL
      OR COL_LENGTH(N'dbo.files', N'deleted_at') IS NULL
      THROW 51603, N'Dừng: dbo.files đã tồn tại nhưng thiếu cột metadata yêu cầu; Huy đối chiếu thủ công.', 1;

    IF OBJECT_ID(N'dbo.FK_files_users', N'F') IS NULL
      OR OBJECT_ID(N'dbo.CK_files_purpose', N'C') IS NULL
      OR OBJECT_ID(N'dbo.CK_files_status', N'C') IS NULL
      OR OBJECT_ID(N'dbo.CK_files_dimensions', N'C') IS NULL
      OR OBJECT_ID(N'dbo.CK_files_purpose_size_type', N'C') IS NULL
      THROW 51604, N'Dừng: dbo.files đã tồn tại nhưng thiếu ràng buộc upload yêu cầu; Huy đối chiếu thủ công.', 1;
  END;

  IF EXISTS (
    SELECT 1
    FROM sys.check_constraints
    WHERE parent_object_id = OBJECT_ID(N'dbo.files')
      AND name = N'CK_files_dimensions'
      AND (
        definition NOT LIKE N'%width%IS NOT NULL%'
        OR definition NOT LIKE N'%height%IS NOT NULL%'
      )
  )
  BEGIN
    ALTER TABLE dbo.files DROP CONSTRAINT CK_files_dimensions;
    ALTER TABLE dbo.files WITH CHECK ADD CONSTRAINT CK_files_dimensions CHECK (
      (width IS NULL AND height IS NULL)
      OR (width IS NOT NULL AND height IS NOT NULL AND width > 0 AND height > 0)
    );
  END;

  IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE object_id = OBJECT_ID(N'dbo.files') AND name = N'IX_files_owner_status'
  )
    CREATE INDEX IX_files_owner_status
      ON dbo.files(user_id, status, purpose, file_id);

  COMMIT TRANSACTION;
END TRY
BEGIN CATCH
  IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
  THROW;
END CATCH;

SELECT file_id, user_id, purpose, mime_type, size_bytes, width, height, status, created_at, deleted_at
FROM dbo.files
WHERE 1 = 0;
