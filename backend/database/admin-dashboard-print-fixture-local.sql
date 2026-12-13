-- Dedicated local Dashboard database only. Caller owns transaction and rollback/cleanup.
IF DB_NAME() <> N'MemoriaLab_CuongGD3_AdminDashboard'
    THROW 52101, N'Dedicated local Dashboard database required.', 1;
IF CONVERT(INT, SERVERPROPERTY('EngineEdition')) IN (5,8)
    THROW 52102, N'Azure is forbidden for Dashboard fixtures.', 1;
IF COL_LENGTH('dbo.order_items','print_file_status') IS NULL
    THROW 52103, N'Apply PR49 migration 015 first.', 1;
IF @@TRANCOUNT = 0 THROW 52105, N'Run only through the integration test transaction.', 1;
DECLARE @owner INT = (SELECT user_id FROM orders WHERE order_code='DASH-GD3-A');
DECLARE @other INT = (SELECT user_id FROM users WHERE email='dashboard.cuong.customer-b@example.test');
IF @owner IS NULL OR @other IS NULL THROW 52104, N'Run the original Dashboard fixture first.', 1;
DECLARE @design INT, @version INT, @memory INT, @order INT, @file INT, @failed INT, @source INT;
INSERT designs(user_id,product_id) VALUES(@owner,7);
SET @design=SCOPE_IDENTITY();
INSERT files(user_id,purpose,storage_key,mime_type,size_bytes,status)
VALUES(@owner,'print',N'dashboard-pr65-ready-'+CONVERT(NVARCHAR(36),NEWID()),'image/png',100,'ready');
SET @file=SCOPE_IDENTITY();
INSERT files(user_id,purpose,storage_key,mime_type,size_bytes,status)
VALUES(@owner,'print',N'dashboard-pr65-failed-'+CONVERT(NVARCHAR(36),NEWID()),'image/png',100,'failed');
SET @failed=SCOPE_IDENTITY();
INSERT files(user_id,purpose,storage_key,mime_type,size_bytes,status)
VALUES(@owner,'print',N'dashboard-pr65-source-'+CONVERT(NVARCHAR(36),NEWID()),'image/png',100,'ready');
SET @source=SCOPE_IDENTITY();
IF COL_LENGTH('dbo.design_versions','user_id') IS NOT NULL
    EXEC sys.sp_executesql N'
      INSERT design_versions(design_id,version_no,template_id,physical_size,canvas_config_json,print_file_id,user_id)
      SELECT TOP(1) @design,1,template_id,physical_size,N''{}'',@source,@owner FROM design_versions ORDER BY version_id;
      SET @version=CONVERT(INT,SCOPE_IDENTITY());',
      N'@design INT,@source INT,@owner INT,@version INT OUTPUT',@design,@source,@owner,@version OUTPUT;
ELSE
BEGIN
    INSERT design_versions(design_id,version_no,template_id,physical_size,canvas_config_json,print_file_id)
    SELECT TOP(1) @design,1,template_id,physical_size,N'{}',@source FROM design_versions ORDER BY version_id;
    SET @version=SCOPE_IDENTITY();
END;
INSERT memories(owner_user_id,design_id,public_code) VALUES(@owner,@design,CONVERT(VARCHAR(36),NEWID()));
SET @memory=SCOPE_IDENTITY();
INSERT orders(order_code,user_id,order_status,payment_method,payment_status,recipient_name,recipient_phone,
 province_code,province,district,ward,address_detail,subtotal,discount_total,shipping_zone,rate_version,shipping_fee,grand_total,created_at)
SELECT 'DASH-PR65-'+CONVERT(VARCHAR(36),NEWID()),user_id,'approved','VNPAY','paid',recipient_name,recipient_phone,
 province_code,province,district,ward,address_detail,100000,0,shipping_zone,rate_version,0,100000,'2026-12-10T10:00:00'
FROM orders WHERE order_code='DASH-GD3-A';
SET @order=SCOPE_IDENTITY();
INSERT order_items(order_id,product_id,product_name_snapshot,spec_snapshot,options_snapshot,unit_price,surcharge_per_unit,
quantity,line_total,design_id,version_id,memory_id,print_file_status)
VALUES(@order,7,N'Dashboard SP7 fixture',N'{}',N'{}',100000,0,1,100000,@design,@version,@memory,'pending');
SELECT @order AS order_id, CONVERT(INT,SCOPE_IDENTITY()) AS order_item_id, @design AS design_id,
@version AS version_id,@memory AS memory_id,@source AS source_file_id,@file AS ready_file_id,@failed AS failed_file_id,@owner AS owner_id,@other AS other_id;
