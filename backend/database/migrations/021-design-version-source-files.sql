SET XACT_ABORT ON;
SET NOCOUNT ON;
IF OBJECT_ID(N'dbo.design_versions', N'U') IS NULL OR OBJECT_ID(N'dbo.files', N'U') IS NULL
  THROW 52101, N'Run the approved designs and files schemas first.', 1;
IF OBJECT_ID(N'dbo.design_version_files', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.design_version_files (
    design_id INT NOT NULL,
    version_id INT NOT NULL,
    file_id INT NOT NULL,
    slot_index INT NOT NULL,
    filter_name VARCHAR(30) NOT NULL,
    CONSTRAINT PK_design_version_files PRIMARY KEY (design_id, version_id, slot_index),
    CONSTRAINT FK_design_version_files_version FOREIGN KEY (design_id, version_id)
      REFERENCES dbo.design_versions(design_id, version_id),
    CONSTRAINT FK_design_version_files_file FOREIGN KEY (file_id) REFERENCES dbo.files(file_id),
    CONSTRAINT CK_design_version_files_slot CHECK (slot_index > 0)
  );
END;

INSERT INTO dbo.design_version_files (design_id, version_id, file_id, slot_index, filter_name)
SELECT v.design_id, v.version_id, TRY_CONVERT(INT, JSON_VALUE(src.value, '$.file_id')),
       TRY_CONVERT(INT, JSON_VALUE(src.value, '$.slot_index')),
       LEFT(COALESCE(JSON_VALUE(src.value, '$.filter'), ''), 30)
FROM dbo.design_versions v
JOIN dbo.designs d ON d.design_id=v.design_id
CROSS APPLY OPENJSON(v.canvas_config_json, '$.source_images') src
JOIN dbo.files f ON f.file_id=TRY_CONVERT(INT, JSON_VALUE(src.value, '$.file_id')) AND f.user_id=d.user_id
WHERE TRY_CONVERT(INT, JSON_VALUE(src.value, '$.file_id')) IS NOT NULL
  AND TRY_CONVERT(INT, JSON_VALUE(src.value, '$.slot_index')) > 0
  AND NOT EXISTS (
    SELECT 1 FROM dbo.design_version_files existing
    WHERE existing.design_id = v.design_id AND existing.version_id = v.version_id
      AND existing.slot_index = TRY_CONVERT(INT, JSON_VALUE(src.value, '$.slot_index'))
  );
