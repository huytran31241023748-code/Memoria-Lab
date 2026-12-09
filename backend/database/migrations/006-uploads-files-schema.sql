/* =====================================================================================
   006-uploads-files-schema.sql — Metadata và quyền sở hữu file (Yến)
   -------------------------------------------------------------------------------------
   Loại script : Tạo cấu trúc riêng của uploads; không nạp file/object giả.
   Thứ tự      : Sau create-tables.sql và verify-schema.sql; không phụ thuộc seed COD 005.
   Phụ thuộc   : dbo.users(user_id INT) phải là khóa duy nhất/khóa chính.
   Chạy lại    : Bổ sung ràng buộc/index còn thiếu; giữ cột, dữ liệu và FK của baseline.
   Tương thích: Baseline 46 bảng (purpose VARCHAR(16), DATETIME2(7)) và bản 006 cũ
                 (purpose VARCHAR(20), DATETIME2(3)). Không ALTER kiểu cột.
   Nếu dữ liệu cũ vi phạm CHECK/UNIQUE: rollback toàn bộ, tác giả xử lý dữ liệu riêng;
                 không tự xóa, sửa dữ liệu hoặc vô hiệu hóa ràng buộc.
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
IF DB_NAME() IN(N'master',N'model',N'msdb',N'tempdb')
  THROW 51605,N'Dừng: chọn database ứng dụng/thử nghiệm, không chạy trên database hệ thống.',1;
IF @@TRANCOUNT<>0
  THROW 51606,N'Dừng: hoàn tất transaction hiện tại trước khi chạy migration upload.',1;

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
      purpose VARCHAR(16) NOT NULL,
      storage_key NVARCHAR(512) NOT NULL,
      mime_type VARCHAR(100) NOT NULL,
      size_bytes BIGINT NOT NULL,
      width INT NULL,
      height INT NULL,
      status VARCHAR(20) NOT NULL CONSTRAINT DF_files_status DEFAULT ('pending'),
      created_at DATETIME2(7) NOT NULL CONSTRAINT DF_files_created_at DEFAULT (SYSUTCDATETIME()),
      deleted_at DATETIME2(7) NULL,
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
    -- Kiểm tra cấu trúc theo metadata, không bắt buộc tên constraint của baseline.
    IF (SELECT COUNT(*) FROM sys.columns WHERE object_id=OBJECT_ID(N'dbo.files') AND (
         (name IN(N'file_id',N'user_id') AND system_type_id=TYPE_ID(N'int') AND is_nullable=0)
      OR (name=N'purpose' AND system_type_id=TYPE_ID(N'varchar') AND max_length IN(16,20) AND is_nullable=0)
      OR (name=N'storage_key' AND system_type_id=TYPE_ID(N'nvarchar') AND max_length=1024 AND is_nullable=0)
      OR (name=N'mime_type' AND system_type_id=TYPE_ID(N'varchar') AND max_length=100 AND is_nullable=0)
      OR (name=N'size_bytes' AND system_type_id=TYPE_ID(N'bigint') AND is_nullable=0)
      OR (name IN(N'width',N'height') AND system_type_id=TYPE_ID(N'int') AND is_nullable=1)
      OR (name=N'status' AND system_type_id=TYPE_ID(N'varchar') AND max_length=20 AND is_nullable=0)
      OR (name=N'created_at' AND system_type_id=TYPE_ID(N'datetime2') AND scale IN(3,7) AND is_nullable=0)
      OR (name=N'deleted_at' AND system_type_id=TYPE_ID(N'datetime2') AND scale IN(3,7) AND is_nullable=1)
    )) <> 11 OR COLUMNPROPERTY(OBJECT_ID(N'dbo.files'),N'file_id','IsIdentity')<>1
      THROW 51603, N'Dừng: cấu trúc files khác baseline/bản upload cũ; cần migration riêng, không tự đổi cột.',1;
    IF NOT EXISTS (
      SELECT 1 FROM sys.indexes i
      JOIN sys.index_columns ic ON ic.object_id=i.object_id AND ic.index_id=i.index_id
      JOIN sys.columns c ON c.object_id=ic.object_id AND c.column_id=ic.column_id
      WHERE i.object_id=OBJECT_ID(N'dbo.files') AND i.is_primary_key=1 AND i.is_disabled=0
        AND c.name=N'file_id' AND ic.key_ordinal=1
        AND (SELECT COUNT(*) FROM sys.index_columns k WHERE k.object_id=i.object_id
          AND k.index_id=i.index_id AND k.key_ordinal>0)=1)
      THROW 51604,N'Dừng: files.file_id cần là khóa chính đơn.',1;
  END;

  -- Giữ FK_base_files_7 nếu đã có đúng quan hệ; không thêm FK trùng vì khác tên.
  IF NOT EXISTS (
    SELECT 1 FROM sys.foreign_keys f
    JOIN sys.foreign_key_columns k ON k.constraint_object_id=f.object_id
    WHERE f.parent_object_id=OBJECT_ID(N'dbo.files')
      AND f.referenced_object_id=OBJECT_ID(N'dbo.users')
      AND COL_NAME(k.parent_object_id,k.parent_column_id)=N'user_id'
      AND COL_NAME(k.referenced_object_id,k.referenced_column_id)=N'user_id'
      AND f.is_disabled=0 AND f.is_not_trusted=0
      AND f.delete_referential_action=0 AND f.update_referential_action=0
      AND (SELECT COUNT(*) FROM sys.foreign_key_columns x WHERE x.constraint_object_id=f.object_id)=1)
    ALTER TABLE dbo.files WITH CHECK ADD CONSTRAINT FK_files_users
      FOREIGN KEY(user_id) REFERENCES dbo.users(user_id);

  IF NOT EXISTS (SELECT 1 FROM sys.default_constraints d JOIN sys.columns c
    ON c.default_object_id=d.object_id WHERE c.object_id=OBJECT_ID(N'dbo.files') AND c.name=N'status')
    ALTER TABLE dbo.files ADD CONSTRAINT DF_files_status DEFAULT('pending') FOR status;

  -- WITH CHECK xác minh cả dữ liệu đang có; lỗi thì transaction rollback, không sửa dữ liệu.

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

  IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE parent_object_id=OBJECT_ID(N'dbo.files') AND name=N'CK_files_purpose')
    ALTER TABLE dbo.files WITH CHECK ADD CONSTRAINT CK_files_purpose CHECK (purpose IN ('source','preview','print','share_copy','music'));
  ALTER TABLE dbo.files WITH CHECK CHECK CONSTRAINT CK_files_purpose;

  IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE parent_object_id=OBJECT_ID(N'dbo.files') AND name=N'CK_files_status')
    ALTER TABLE dbo.files WITH CHECK ADD CONSTRAINT CK_files_status CHECK (status IN ('pending','ready','failed','deleted'));
  ALTER TABLE dbo.files WITH CHECK CHECK CONSTRAINT CK_files_status;

  IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE parent_object_id=OBJECT_ID(N'dbo.files') AND name=N'CK_files_size')
    ALTER TABLE dbo.files WITH CHECK ADD CONSTRAINT CK_files_size CHECK (size_bytes > 0);
  ALTER TABLE dbo.files WITH CHECK CHECK CONSTRAINT CK_files_size;

  IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE parent_object_id=OBJECT_ID(N'dbo.files') AND name=N'CK_files_dimensions')
    ALTER TABLE dbo.files WITH CHECK ADD CONSTRAINT CK_files_dimensions CHECK ((width IS NULL AND height IS NULL) OR (width IS NOT NULL AND height IS NOT NULL AND width>0 AND height>0));
  ALTER TABLE dbo.files WITH CHECK CHECK CONSTRAINT CK_files_dimensions;

  IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE parent_object_id=OBJECT_ID(N'dbo.files') AND name=N'CK_files_ready_dimensions')
    ALTER TABLE dbo.files WITH CHECK ADD CONSTRAINT CK_files_ready_dimensions CHECK (status<>'ready' OR purpose='music' OR (width IS NOT NULL AND height IS NOT NULL));
  ALTER TABLE dbo.files WITH CHECK CHECK CONSTRAINT CK_files_ready_dimensions;

  IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE parent_object_id=OBJECT_ID(N'dbo.files') AND name=N'CK_files_purpose_size_type')
    ALTER TABLE dbo.files WITH CHECK ADD CONSTRAINT CK_files_purpose_size_type CHECK ((purpose<>'source' OR (mime_type IN ('image/jpeg','image/png','image/webp') AND size_bytes<=10000000)) AND (purpose<>'print' OR (mime_type='image/png' AND size_bytes<=20971520)));
  ALTER TABLE dbo.files WITH CHECK CHECK CONSTRAINT CK_files_purpose_size_type;

  IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE parent_object_id=OBJECT_ID(N'dbo.files') AND name=N'CK_files_deleted_at')
    ALTER TABLE dbo.files WITH CHECK ADD CONSTRAINT CK_files_deleted_at CHECK ((status='deleted' AND deleted_at IS NOT NULL) OR (status<>'deleted' AND deleted_at IS NULL));
  ALTER TABLE dbo.files WITH CHECK CHECK CONSTRAINT CK_files_deleted_at;

  IF NOT EXISTS (
    SELECT 1 FROM sys.indexes i
    JOIN sys.index_columns ic ON ic.object_id=i.object_id AND ic.index_id=i.index_id
    JOIN sys.columns c ON c.object_id=ic.object_id AND c.column_id=ic.column_id
    WHERE i.object_id=OBJECT_ID(N'dbo.files') AND i.is_unique=1 AND i.is_disabled=0
      AND i.has_filter=0 AND i.ignore_dup_key=0 AND c.name=N'storage_key' AND ic.key_ordinal=1
      AND (SELECT COUNT(*) FROM sys.index_columns k WHERE k.object_id=i.object_id
        AND k.index_id=i.index_id AND k.key_ordinal>0)=1)
    ALTER TABLE dbo.files ADD CONSTRAINT UQ_files_storage_key UNIQUE(storage_key);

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
