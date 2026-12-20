-- Migration 028: chạy sau 026 và 027; phiên bản mẫu triển khai đã xác nhận tại admin-studio-assets-deployment.md.
SET QUOTED_IDENTIFIER ON;
SET ANSI_NULLS ON;
SET XACT_ABORT ON;
BEGIN TRANSACTION;
DECLARE @approved TABLE(code varchar(64), version_no int, config_hash binary(32), PRIMARY KEY(code,version_no));
INSERT @approved VALUES
    ('TPL-CD-01', 1, 0x55C09038F958B0986E542008F5C781F77B7EEE3527068202DBF2A250D6D230D7),
    ('TPL-FR-01', 1, 0x283AE701631785C6D3478AD279E8A902BB8046F749A7F185231AA07CB08F76F4),
    ('TPL-PC-01', 1, 0xACE855F209D4ADFBC6FE88B7E62ACE20E6757673D9FBF36C303073FFE9DBA230),
    ('TPL-PS-01', 1, 0x04439166ED2F56369D17DA22E41E1B55EAFB947BF63F04AC3F2D65239974F686),
    ('TPL-PS-02', 1, 0x3538BD62823D34B267922D293B046F9188F71D01DA5F3337ABB8B13CEA520906),
    ('TPL-QR-01', 1, 0xE0254B5A7AB5449B97244332872AAC72496C91C56C0601A2FB677FCB0A5E7296),
    ('TPL-SB-01', 2, 0xD265EA369BA34F351980A3ADFE3D82BBDE0252EF90EBFEF2C5A63E6617A2FA11);
IF EXISTS (
    SELECT 1 FROM @approved a
    LEFT JOIN dbo.templates t WITH (UPDLOCK,HOLDLOCK)
      ON t.template_code=a.code AND t.template_version=a.version_no
    WHERE t.template_id IS NULL OR t.is_active<>1 OR t.license_status='rejected'
       OR t.config_json IS NULL OR HASHBYTES('SHA2_256',t.config_json)<>a.config_hash
)
    THROW 51830, N'Mẫu triển khai khác phiên bản đã duyệt. Đối chiếu trước khi triển khai.', 1;
-- Yêu cầu đủ liên kết sản phẩm/thành phần mà bố cục Studio hiện hành sử dụng.
IF EXISTS (
    SELECT 1 FROM (VALUES
        ('TPL-PS-01',1,1), ('TPL-PS-02',2,1), ('TPL-PC-01',3,1),
        ('TPL-FR-01',4,1), ('TPL-CD-01',5,1), ('TPL-SB-01',6,1),
        ('TPL-QR-01',7,1), ('TPL-PS-01',8,1), ('TPL-FR-01',8,2)
    ) required(code,product_id,component_no)
    JOIN @approved a ON a.code=required.code
    JOIN dbo.templates t ON t.template_code=a.code AND t.template_version=a.version_no
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.template_products p WITH (HOLDLOCK)
        WHERE p.template_id=t.template_id AND p.product_id=required.product_id
          AND p.component_no=required.component_no
    )
)
    THROW 51831, N'Thiếu liên kết mẫu với sản phẩm hoặc thành phần Studio.', 1;

UPDATE t SET license_status='confirmed',
    license_source=COALESCE(NULLIF(t.license_source,N''), N'Phê duyệt ngày 13/12/2026 · hồ sơ admin-studio-assets-deployment.md'),
    updated_at=SYSUTCDATETIME()
FROM dbo.templates t JOIN @approved a ON t.template_code=a.code AND t.template_version=a.version_no
WHERE t.license_status='pending' OR NULLIF(t.license_source,N'') IS NULL;
COMMIT TRANSACTION;
