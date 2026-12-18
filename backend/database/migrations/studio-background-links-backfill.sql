-- Kiểm tra trước trên bản sao riêng. Chỉ đặt @apply = 1 sau khi rà các bản ghi sẽ cập nhật.
SET NOCOUNT ON;
SET XACT_ABORT ON;
SET QUOTED_IDENTIFIER ON;
DECLARE @apply bit = 0;
BEGIN TRANSACTION;
DECLARE @review TABLE(version_id int PRIMARY KEY, asset_id int, decision varchar(32));
WITH images AS (
    SELECT v.version_id, v.created_at, d.product_id, v.template_id,
           JSON_VALUE(v.canvas_config_json,'$.background.value') AS url
    FROM dbo.design_versions v JOIN dbo.designs d ON d.design_id=v.design_id
    WHERE JSON_VALUE(v.canvas_config_json,'$.background.type')='image'
      AND NOT EXISTS (
        SELECT 1 FROM dbo.design_version_assets h WITH (UPDLOCK,HOLDLOCK)
        JOIN dbo.assets linked ON linked.asset_id=h.asset_id
        WHERE h.version_id=v.version_id AND linked.type='background'
      )
), matches AS (
    SELECT i.*, a.asset_id, a.updated_at, a.license_status, a.file_id,
           COUNT(a.asset_id) OVER(PARTITION BY i.version_id) AS hits
    FROM images i LEFT JOIN dbo.assets a WITH (UPDLOCK,HOLDLOCK)
      ON a.type='background' AND i.url COLLATE Latin1_General_100_BIN2 =
         CASE WHEN a.file_id IS NOT NULL THEN CONCAT('/api/assets/asset/',a.asset_id,'/media')
              ELSE CONCAT('/',a.public_path) END
)
INSERT @review
SELECT DISTINCT version_id, CASE WHEN hits=1 THEN asset_id END,
    CASE WHEN hits<>1 OR url LIKE '%..%' OR url LIKE '%//%' OR RIGHT(url,1)=' '
              OR (file_id IS NULL AND (url NOT LIKE '/assets/studio/%' OR url LIKE '%[^a-zA-Z0-9_./-]%'))
         THEN 'unresolved'
         WHEN updated_at>created_at OR license_status<>'confirmed' THEN 'review_history'
         WHEN file_id IS NOT NULL AND NOT EXISTS (
              SELECT 1 FROM dbo.files f WITH (HOLDLOCK) WHERE f.file_id=m.file_id
                AND f.purpose='studio_asset' AND f.status='ready' AND f.deleted_at IS NULL
                AND f.size_bytes>0 AND f.mime_type IN ('image/png','image/jpeg','image/webp')
         ) THEN 'review_file'
         WHEN EXISTS (SELECT 1 FROM dbo.asset_products p WHERE p.asset_id=m.asset_id)
          AND NOT EXISTS (SELECT 1 FROM dbo.asset_products p JOIN dbo.template_products tp
            ON tp.product_id=p.product_id AND tp.component_no=p.component_no
            WHERE p.asset_id=m.asset_id AND p.product_id=m.product_id AND tp.template_id=m.template_id)
         THEN 'review_mapping'
         ELSE 'eligible' END
FROM matches m;
SELECT * FROM @review ORDER BY version_id;
IF @apply=1
    INSERT dbo.design_version_assets(version_id,asset_id)
    SELECT version_id,asset_id FROM @review WHERE decision='eligible';
COMMIT TRANSACTION;
