-- CHI DOC metadata, khong tao/sua bang hoac doc du lieu tai khoan.
-- @core_only=1: 19 cot tai khoan/thu sai/phien; =0: 43 cot ca dia chi/reset/email chung.
-- Kieu ma tinh doi chieu danh muc provinces, khong tu dat ma/kieu rieng.
SET NOCOUNT ON;
DECLARE @core_only BIT=0;
SELECT DB_NAME() AS database_name,
       HAS_PERMS_BY_NAME(DB_NAME(),'DATABASE','CREATE TABLE') AS can_create_table,
       HAS_PERMS_BY_NAME('dbo','SCHEMA','ALTER') AS can_alter_dbo;
;WITH expected AS (
    SELECT * FROM (VALUES
      (N'users',N'user_id',N'int',4,0),
      (N'users',N'email',N'varchar',254,0),
      (N'users',N'password_hash',N'varchar',255,0),
      (N'users',N'role',N'varchar',16,0),
      (N'users',N'display_name',N'nvarchar',400,0),
      (N'users',N'phone',N'varchar',10,1),
      (N'users',N'status',N'varchar',16,0),
      (N'users',N'created_at',N'datetime2',8,0),
      (N'users',N'updated_at',N'datetime2',8,0),
      (N'login_attempts',N'attempt_key',N'char',64,0),
      (N'login_attempts',N'failure_count',N'int',4,0),
      (N'login_attempts',N'window_started_at',N'datetime2',8,0),
      (N'login_attempts',N'blocked_until',N'datetime2',8,1),
      (N'auth_sessions',N'session_token_hash',N'binary',32,0),
      (N'auth_sessions',N'user_id',N'int',4,0),
      (N'auth_sessions',N'created_at',N'datetime2',8,0),
      (N'auth_sessions',N'expires_at',N'datetime2',8,0),
      (N'auth_sessions',N'absolute_expires_at',N'datetime2',8,0),
      (N'auth_sessions',N'revoked_at',N'datetime2',8,1),
      (N'password_reset_requests',N'token_hash',N'binary',32,0),
      (N'password_reset_requests',N'user_id',N'int',4,0),
      (N'password_reset_requests',N'created_at',N'datetime2',8,0),
      (N'password_reset_requests',N'expires_at',N'datetime2',8,0),
      (N'password_reset_requests',N'used_at',N'datetime2',8,1),
      (N'addresses',N'address_id',N'int',4,0),
      (N'addresses',N'user_id',N'int',4,0),
      (N'addresses',N'recipient_name',N'nvarchar',400,0),
      (N'addresses',N'phone',N'varchar',10,0),
      (N'addresses',N'province_code',N'catalog',0,0),
      (N'addresses',N'district',N'nvarchar',400,1),
      (N'addresses',N'ward',N'nvarchar',400,0),
      (N'addresses',N'detail',N'nvarchar',1020,0),
      (N'addresses',N'is_default',N'bit',1,0),
      (N'email_outbox',N'email_id',N'int',4,0),
      (N'email_outbox',N'user_id',N'int',4,0),
      (N'email_outbox',N'order_id',N'int',4,1),
      (N'email_outbox',N'event_key',N'varchar',128,0),
      (N'email_outbox',N'kind',N'varchar',32,0),
      (N'email_outbox',N'status',N'varchar',16,0),
      (N'email_outbox',N'attempts',N'int',4,0),
      (N'email_outbox',N'last_error',N'nvarchar',1024,1),
      (N'email_outbox',N'created_at',N'datetime2',8,0),
      (N'email_outbox',N'sent_at',N'datetime2',8,1)
    ) AS v(table_name,column_name,type_name,max_length_bytes,is_nullable)
), resolved AS (
    SELECT e.*,CASE WHEN e.type_name=N'catalog' THEN TYPE_NAME(p.system_type_id) ELSE e.type_name END AS resolved_type,
      CASE WHEN e.type_name=N'catalog' THEN p.max_length ELSE e.max_length_bytes END AS resolved_length,
      p.collation_name AS province_collation
    FROM expected AS e
    OUTER APPLY(SELECT system_type_id,max_length,collation_name FROM sys.columns
      WHERE object_id=OBJECT_ID(N'dbo.provinces') AND name=N'province_code') AS p
    WHERE @core_only=0 OR e.table_name IN(N'users',N'login_attempts',N'auth_sessions')
)
SELECT e.table_name,e.column_name,e.resolved_type AS expected_type,TYPE_NAME(c.system_type_id) AS actual_type,
  e.resolved_length AS expected_length_bytes,c.max_length AS actual_length_bytes,
  e.is_nullable AS expected_nullable,c.is_nullable AS actual_nullable,c.is_identity,c.collation_name,
  dc.definition AS default_definition,
  CASE WHEN t.object_id IS NULL THEN N'MISSING_TABLE_OR_METADATA_PERMISSION'
       WHEN c.column_id IS NULL THEN N'MISSING_COLUMN'
       WHEN e.type_name=N'catalog' AND e.resolved_type IS NULL THEN N'MISSING_PROVINCE_CATALOG'
       WHEN TYPE_NAME(c.system_type_id)<>e.resolved_type OR c.max_length<>e.resolved_length
         OR c.is_nullable<>e.is_nullable THEN N'MISMATCH'
       WHEN e.type_name=N'catalog' AND c.collation_name<>e.province_collation THEN N'COLLATION_MISMATCH'
       ELSE N'MATCH_COLUMN_ONLY' END AS column_result
FROM resolved AS e
LEFT JOIN sys.tables AS t ON t.name=e.table_name AND SCHEMA_NAME(t.schema_id)=N'dbo'
LEFT JOIN sys.columns AS c ON c.object_id=t.object_id AND c.name=e.column_name
LEFT JOIN sys.default_constraints AS dc ON dc.object_id=c.default_object_id
ORDER BY e.table_name,e.column_name;

SELECT t.name AS table_name,i.name AS index_name,i.is_primary_key,i.is_unique,
       i.has_filter,i.filter_definition,c.name AS column_name,ic.key_ordinal
FROM sys.tables AS t JOIN sys.indexes AS i ON i.object_id=t.object_id
JOIN sys.index_columns AS ic ON ic.object_id=i.object_id AND ic.index_id=i.index_id
JOIN sys.columns AS c ON c.object_id=ic.object_id AND c.column_id=ic.column_id
WHERE SCHEMA_NAME(t.schema_id)=N'dbo' AND t.name IN(N'users',N'login_attempts',N'auth_sessions',N'password_reset_requests',N'addresses',N'email_outbox')
ORDER BY t.name,i.name,ic.key_ordinal;
SELECT t.name AS table_name,ck.name AS check_name,ck.definition,ck.is_disabled,ck.is_not_trusted
FROM sys.check_constraints AS ck JOIN sys.tables AS t ON t.object_id=ck.parent_object_id
WHERE SCHEMA_NAME(t.schema_id)=N'dbo' AND t.name IN(N'users',N'login_attempts',N'auth_sessions',N'password_reset_requests',N'addresses',N'email_outbox');
SELECT OBJECT_NAME(fk.parent_object_id) AS table_name,fk.name AS fk_name,
       OBJECT_NAME(fk.referenced_object_id) AS referenced_table,fk.is_disabled,fk.is_not_trusted
FROM sys.foreign_keys AS fk JOIN sys.tables AS t ON t.object_id=fk.parent_object_id
WHERE SCHEMA_NAME(t.schema_id)=N'dbo' AND t.name IN(N'users',N'login_attempts',N'auth_sessions',N'password_reset_requests',N'addresses',N'email_outbox');
-- MATCH_COLUMN_ONLY khong thay nghiem thu PK/FK/UNIQUE/CHECK/default/collation/IDENTITY.
-- Cac do dai chuoi la ban thao de Huy doi chieu, email_outbox phai thong nhat voi ben email.
-- NVARCHAR max_length tinh bang byte. Khong cap nhat schema tu script xac minh nay.
