-- BAN THAO: Huy duyet/danh so truoc khi ap dung. Khong tu chay tren DB chung.
-- Phu thuoc: dbo.users va dbo.provinces(province_code) cua module van chuyen.
-- Ke thua chinh xac kieu/do dai/collation ma tinh; khong tu tao danh muc hoac ma tinh.
SET XACT_ABORT ON;
IF OBJECT_ID(N'dbo.users',N'U') IS NULL OR OBJECT_ID(N'dbo.provinces',N'U') IS NULL
    THROW 51030,N'Cần users và danh mục provinces trước bảng địa chỉ.',1;

DECLARE @province_type NVARCHAR(400);
SELECT @province_type=QUOTENAME(TYPE_NAME(system_type_id))+N'('
       +CONVERT(NVARCHAR(10),CASE WHEN TYPE_NAME(system_type_id) IN(N'nchar',N'nvarchar') THEN max_length/2 ELSE max_length END)
       +N') COLLATE '+QUOTENAME(collation_name)
FROM sys.columns WHERE object_id=OBJECT_ID(N'dbo.provinces') AND name=N'province_code'
  AND TYPE_NAME(system_type_id) IN(N'char',N'varchar',N'nchar',N'nvarchar')
  AND max_length>0 AND is_nullable=0;
IF @province_type IS NULL
    THROW 51031,N'provinces.province_code cần là mã chuỗi có độ dài xác định và không NULL.',1;

BEGIN TRY
    BEGIN TRANSACTION;
    IF OBJECT_ID(N'dbo.addresses',N'U') IS NULL
    BEGIN
        DECLARE @ddl NVARCHAR(MAX)=N'CREATE TABLE dbo.addresses (
          address_id INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_addresses PRIMARY KEY,
          user_id INT NOT NULL,
          recipient_name NVARCHAR(200) NOT NULL,
          phone VARCHAR(10) NOT NULL,
          province_code '+@province_type+N' NOT NULL,
          district NVARCHAR(200) NULL,
          ward NVARCHAR(200) NOT NULL,
          detail NVARCHAR(510) NOT NULL,
          is_default BIT NOT NULL CONSTRAINT DF_addresses_is_default DEFAULT 0,
          CONSTRAINT FK_addresses_users FOREIGN KEY(user_id) REFERENCES dbo.users(user_id),
          CONSTRAINT FK_addresses_provinces FOREIGN KEY(province_code) REFERENCES dbo.provinces(province_code),
          CONSTRAINT CK_addresses_phone CHECK(DATALENGTH(phone)=10 AND phone LIKE ''0%'' AND phone NOT LIKE ''%[^0-9]%''),
          CONSTRAINT CK_addresses_text CHECK(LEN(LTRIM(RTRIM(recipient_name)))>0
             AND LEN(LTRIM(RTRIM(ward)))>0 AND LEN(LTRIM(RTRIM(detail)))>0)
        );';
        EXEC sys.sp_executesql @ddl;
        CREATE UNIQUE INDEX UX_addresses_one_default ON dbo.addresses(user_id) WHERE is_default=1;
        CREATE INDEX IX_addresses_user_id ON dbo.addresses(user_id);
    END;
    IF (SELECT COUNT(*) FROM sys.columns WHERE object_id=OBJECT_ID(N'dbo.addresses') AND (
          (name IN(N'address_id',N'user_id') AND system_type_id=TYPE_ID(N'int') AND is_nullable=0)
       OR (name IN(N'recipient_name',N'ward') AND system_type_id=TYPE_ID(N'nvarchar') AND max_length=400 AND is_nullable=0)
       OR (name=N'phone' AND system_type_id=TYPE_ID(N'varchar') AND max_length=10 AND is_nullable=0)
       OR (name=N'district' AND system_type_id=TYPE_ID(N'nvarchar') AND max_length=400 AND is_nullable=1)
       OR (name=N'detail' AND system_type_id=TYPE_ID(N'nvarchar') AND max_length=1020 AND is_nullable=0)
       OR (name=N'is_default' AND system_type_id=TYPE_ID(N'bit') AND is_nullable=0)))<>8
        THROW 51032,N'addresses đã có cấu trúc khác; cần đối chiếu migration riêng.',1;
    IF NOT EXISTS (
        SELECT 1 FROM sys.columns AS a JOIN sys.columns AS p
          ON p.object_id=OBJECT_ID(N'dbo.provinces') AND p.name=N'province_code'
        WHERE a.object_id=OBJECT_ID(N'dbo.addresses') AND a.name=N'province_code'
          AND a.system_type_id=p.system_type_id AND a.max_length=p.max_length
          AND a.collation_name=p.collation_name AND a.is_nullable=0)
        THROW 51033,N'Kiểu/collation mã tỉnh ở addresses không khớp danh mục.',1;
    IF NOT EXISTS (
        SELECT 1 FROM sys.indexes AS i
        JOIN sys.index_columns AS ic ON ic.object_id=i.object_id AND ic.index_id=i.index_id AND ic.key_ordinal=1
        JOIN sys.columns AS c ON c.object_id=ic.object_id AND c.column_id=ic.column_id
        WHERE i.object_id=OBJECT_ID(N'dbo.addresses') AND i.is_unique=1 AND i.is_disabled=0
          AND i.has_filter=1 AND c.name=N'user_id'
          AND REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(i.filter_definition,N'[',N''),N']',N''),N'(',N''),N')',N''),N' ',N'')=N'is_default=1'
          AND (SELECT COUNT(*) FROM sys.index_columns AS k WHERE k.object_id=i.object_id AND k.index_id=i.index_id AND k.key_ordinal>0)=1)
        THROW 51034,N'Cần unique có lọc để mỗi tài khoản chỉ có một địa chỉ mặc định.',1;
    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
-- Chay lai chi doi chieu, khong sua/xoa dia chi cu. Doi chieu PK/FK/CHECK/default
-- bang auth-verify.sql; sau commit khong DROP bang, ban migration sua neu can.
