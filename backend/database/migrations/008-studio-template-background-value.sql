-- Chay sau 007-studio-template-seed.sql.
SET NOCOUNT ON;
SET XACT_ABORT ON;

DECLARE @template_codes TABLE (template_code VARCHAR(64) PRIMARY KEY);

INSERT INTO @template_codes (template_code)
VALUES ('TPL-PS-01'), ('TPL-PS-02'), ('TPL-PC-01'), ('TPL-FR-01'),
       ('TPL-CD-01'), ('TPL-SB-01'), ('TPL-QR-01');

DECLARE @legacy_value NVARCHAR(100) = N'{"color":"#F7EEE8","frame_style":"classic"}';
DECLARE @updated_templates INT;

UPDATE t
SET config_json = JSON_MODIFY(t.config_json, '$.background.value', N'#F7EEE8')
FROM dbo.templates AS t
INNER JOIN @template_codes AS c ON c.template_code = t.template_code
WHERE t.template_version = 1
  AND JSON_VALUE(t.config_json, '$.background.type') = N'color'
  AND JSON_VALUE(t.config_json, '$.background.value') COLLATE Latin1_General_100_BIN2
      = @legacy_value COLLATE Latin1_General_100_BIN2;

SET @updated_templates = @@ROWCOUNT;

SELECT @updated_templates AS updated_templates;

SELECT c.template_code, t.template_version,
       JSON_VALUE(t.config_json, '$.background.type') AS background_type,
       JSON_VALUE(t.config_json, '$.background.value') AS background_value
FROM @template_codes AS c
LEFT JOIN dbo.templates AS t
  ON t.template_code = c.template_code AND t.template_version = 1
ORDER BY c.template_code;
