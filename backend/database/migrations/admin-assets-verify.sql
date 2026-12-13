-- Chỉ đọc. Đối chiếu các mã manifest, không giả định tổng số dòng trong DB.
SET NOCOUNT ON;
SELECT template_code, template_version, physical_size, is_active, license_status,
       preview_path, config_path, updated_at,
       (SELECT COUNT(*) FROM dbo.template_products tp WHERE tp.template_id=t.template_id) AS mapping_count,
       (SELECT COUNT(*) FROM dbo.design_versions dv WHERE dv.template_id=t.template_id) AS history_count
FROM dbo.templates t
WHERE (template_code='TPL-SB-01' AND template_version IN (1,2))
   OR template_code IN ('TPL-PS-01','TPL-PS-02','TPL-PC-01','TPL-FR-01','TPL-CD-01','TPL-QR-01')
ORDER BY template_code, template_version;
SELECT code, type, name, is_active, license_status, public_path, file_id, updated_at,
       (SELECT COUNT(*) FROM dbo.design_version_assets dva WHERE dva.asset_id=a.asset_id) AS history_count
FROM dbo.assets a
WHERE code LIKE 'stk[_]%' OR code IN ('BG-01','BG-02','BG-03','FNT-01','FNT-02')
ORDER BY type, code;
SELECT t.template_code,t.template_version,tp.product_id,tp.component_no
FROM dbo.template_products tp JOIN dbo.templates t ON t.template_id=tp.template_id
WHERE (t.template_code='TPL-SB-01' AND t.template_version=2)
   OR (t.template_code IN ('TPL-PS-01','TPL-PS-02','TPL-PC-01','TPL-FR-01','TPL-CD-01','TPL-QR-01') AND t.template_version=1)
ORDER BY t.template_code,t.template_version,tp.product_id,tp.component_no;
