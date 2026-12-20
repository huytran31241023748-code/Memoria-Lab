-- CHỈ ĐỌC. Chọn đúng cơ sở dữ liệu local hoặc thử nghiệm trước khi chạy.
-- Danh mục đối chiếu lấy từ manifest.json và migration 007/008/012.
-- Báo riêng SP6 v1 lịch sử vì các bản ghi tài nguyên có thể được nạp sau.
SET NOCOUNT ON;

SELECT N'MISSING_TABLE' AS status, required.table_name
FROM (VALUES
    (N'dbo.products'),
    (N'dbo.product_components'),
    (N'dbo.templates'),
    (N'dbo.template_products'),
    (N'dbo.assets'),
    (N'dbo.files')
) AS required(table_name)
WHERE OBJECT_ID(required.table_name, N'U') IS NULL;

IF EXISTS (
    SELECT 1
    FROM (VALUES
        (N'dbo.products'),
        (N'dbo.product_components'),
        (N'dbo.templates'),
        (N'dbo.template_products')
    ) AS required(table_name)
    WHERE OBJECT_ID(required.table_name, N'U') IS NULL
)
    RETURN;

;WITH ExpectedTemplates AS (
    SELECT template_code, template_version, physical_size, photo_count, qr_required, canvas_width, canvas_height
    FROM (VALUES
        (N'TPL-PS-01', 1, N'5x15', 3, 0, 591, 1772),
        (N'TPL-PS-02', 1, N'5x15', 4, 0, 591, 1772),
        (N'TPL-PC-01', 1, N'10x15', 4, 0, 1181, 1772),
        (N'TPL-FR-01', 1, N'10x15', 1, 0, 1181, 1772),
        (N'TPL-CD-01', 1, N'A5', 1, 0, 1748, 2480),
        (N'TPL-SB-01', 2, N'A5', 3, 0, 1748, 2480),
        (N'TPL-QR-01', 1, N'5x15', 3, 1, 591, 1772)
    ) AS v(template_code, template_version, physical_size, photo_count, qr_required, canvas_width, canvas_height)
),
TemplateAudit AS (
    SELECT
        e.template_code,
        e.template_version,
        e.physical_size AS expected_physical_size,
        e.photo_count AS expected_photo_count,
        e.qr_required,
        COUNT(t.template_id) AS actual_count,
        MAX(t.physical_size) AS actual_physical_size,
        MAX(CONVERT(INT, t.is_active)) AS is_active,
        MAX(CASE WHEN ISJSON(t.config_json) = 1 THEN CONVERT(NVARCHAR(20), JSON_VALUE(t.config_json, '$.background.type')) END) AS background_type,
        MAX(CASE WHEN ISJSON(t.config_json) = 1 THEN CONVERT(NVARCHAR(20), JSON_VALUE(t.config_json, '$.background.value')) END) AS background_value,
        MAX(CASE WHEN ISJSON(t.config_json) = 1
            THEN CASE WHEN JSON_VALUE(t.config_json, '$.qr_zone.enabled') IS NULL THEN 0 ELSE 1 END END) AS has_qr_zone,
        MAX(CASE WHEN ISJSON(t.config_json) = 1 THEN 1 ELSE 0 END) AS valid_json,
        MAX(source_images.source_count) AS source_count,
        MAX(source_images.distinct_slots) AS source_distinct_slots,
        MAX(source_images.min_slot) AS source_min_slot,
        MAX(source_images.max_slot) AS source_max_slot,
        MAX(image_transforms.transform_count) AS transform_count,
        MAX(image_transforms.distinct_slots) AS transform_distinct_slots,
        MAX(image_transforms.min_slot) AS transform_min_slot,
        MAX(image_transforms.max_slot) AS transform_max_slot,
        MAX(invalid_transforms.invalid_bounds) AS invalid_bounds
    FROM ExpectedTemplates AS e
    LEFT JOIN dbo.templates AS t
      ON t.template_code = e.template_code
     AND t.template_version = e.template_version
    OUTER APPLY (
        SELECT
            COUNT_BIG(*) AS source_count,
            COUNT(DISTINCT slot_index) AS distinct_slots,
            MIN(slot_index) AS min_slot,
            MAX(slot_index) AS max_slot
        FROM OPENJSON(CASE WHEN ISJSON(t.config_json) = 1 THEN t.config_json ELSE N'{}' END, '$.source_images')
        WITH (slot_index INT '$.slot_index')
    ) AS source_images
    OUTER APPLY (
        SELECT
            COUNT_BIG(*) AS transform_count,
            COUNT(DISTINCT slot_index) AS distinct_slots,
            MIN(slot_index) AS min_slot,
            MAX(slot_index) AS max_slot
        FROM OPENJSON(CASE WHEN ISJSON(t.config_json) = 1 THEN t.config_json ELSE N'{}' END, '$.image_transforms')
        WITH (
            slot_index INT '$.slot_index',
            x FLOAT '$.x',
            y FLOAT '$.y',
            width FLOAT '$.width',
            height FLOAT '$.height'
        )
    ) AS image_transforms
    OUTER APPLY (
        SELECT COUNT_BIG(*) AS invalid_bounds
        FROM OPENJSON(CASE WHEN ISJSON(t.config_json) = 1 THEN t.config_json ELSE N'{}' END, '$.image_transforms')
        WITH (
            slot_index INT '$.slot_index',
            x FLOAT '$.x',
            y FLOAT '$.y',
            width FLOAT '$.width',
            height FLOAT '$.height'
        ) AS transform
        WHERE transform.slot_index IS NULL OR transform.x IS NULL OR transform.y IS NULL
           OR transform.width IS NULL OR transform.height IS NULL
           OR transform.x < 0 OR transform.y < 0 OR transform.width <= 0 OR transform.height <= 0
           OR transform.x + transform.width > e.canvas_width
           OR transform.y + transform.height > e.canvas_height
    ) AS invalid_transforms
    GROUP BY e.template_code, e.template_version, e.physical_size, e.photo_count, e.qr_required
)
SELECT
    N'CURRENT_TEMPLATE' AS check_type,
    template_code,
    template_version,
    expected_physical_size,
    actual_physical_size,
    expected_photo_count,
    source_count,
    transform_count,
    background_type,
    background_value,
    actual_count,
    CASE
        WHEN actual_count = 0 THEN N'MISSING_DATA'
        WHEN actual_count <> 1 THEN N'MISMATCH'
        WHEN valid_json <> 1 OR is_active <> 1 THEN N'MISMATCH'
        WHEN actual_physical_size <> expected_physical_size THEN N'MISMATCH'
        WHEN background_type <> N'color' OR background_value <> N'#F7EEE8' THEN N'MISMATCH'
        WHEN (qr_required = 1 AND has_qr_zone <> 1) OR (qr_required = 0 AND has_qr_zone <> 0) THEN N'MISMATCH'
        WHEN source_count <> expected_photo_count OR transform_count <> expected_photo_count THEN N'MISMATCH'
        WHEN source_distinct_slots <> expected_photo_count OR transform_distinct_slots <> expected_photo_count THEN N'MISMATCH'
        WHEN source_min_slot <> 1 OR source_max_slot <> expected_photo_count
          OR transform_min_slot <> 1 OR transform_max_slot <> expected_photo_count THEN N'MISMATCH'
        WHEN COALESCE(invalid_bounds, 0) <> 0 THEN N'MISMATCH'
        ELSE N'OK'
    END AS status
FROM TemplateAudit
ORDER BY template_code;

;WITH ExpectedSlots AS (
    SELECT slot_index, x, y, width, height, z_index
    FROM (VALUES
        (1, 36, 36, 1676, 770, 1),
        (2, 36, 855, 1676, 770, 2),
        (3, 36, 1674, 1676, 770, 3)
    ) AS v(slot_index, x, y, width, height, z_index)
),
ActualSlots AS (
    SELECT t.template_id, actual.slot_index, actual.x, actual.y, actual.width, actual.height, actual.z_index
    FROM dbo.templates AS t
    CROSS APPLY OPENJSON(CASE WHEN ISJSON(t.config_json) = 1 THEN t.config_json ELSE N'{}' END, '$.image_transforms')
    WITH (
        slot_index INT '$.slot_index',
        x FLOAT '$.x',
        y FLOAT '$.y',
        width FLOAT '$.width',
        height FLOAT '$.height',
        z_index INT '$.z_index'
    ) AS actual
    WHERE t.template_code = N'TPL-SB-01' AND t.template_version = 2
),
SP6Geometry AS (
    SELECT
        t.template_id,
        (SELECT COUNT_BIG(*) FROM ActualSlots AS a WHERE a.template_id = t.template_id) AS actual_count,
        (
            SELECT COUNT_BIG(*)
            FROM ExpectedSlots AS e
            LEFT JOIN ActualSlots AS a
              ON a.template_id = t.template_id
             AND a.slot_index = e.slot_index
            WHERE a.slot_index IS NULL
               OR a.x <> e.x OR a.y <> e.y OR a.width <> e.width OR a.height <> e.height OR a.z_index <> e.z_index
        ) AS mismatched_slots
    FROM dbo.templates AS t
    WHERE t.template_code = N'TPL-SB-01' AND t.template_version = 2
)
SELECT
    N'SP6_V2_GEOMETRY' AS check_type,
    t.template_code,
    t.template_version,
    COALESCE(g.actual_count, 0) AS actual_transform_count,
    COALESCE(g.mismatched_slots, 0) AS mismatched_slots,
    CASE
        WHEN g.template_id IS NULL THEN N'MISSING_DATA'
        WHEN g.actual_count <> 3 OR g.mismatched_slots <> 0 THEN N'MISMATCH'
        ELSE N'OK'
    END AS status
FROM (VALUES (N'TPL-SB-01', 2)) AS expected(template_code, template_version)
LEFT JOIN dbo.templates AS t
  ON t.template_code = expected.template_code
 AND t.template_version = expected.template_version
LEFT JOIN SP6Geometry AS g ON g.template_id = t.template_id;

;WITH SP7 AS (
    SELECT t.template_id, t.config_json
    FROM dbo.templates AS t
    WHERE t.template_code = N'TPL-QR-01' AND t.template_version = 1
),
QRDetails AS (
    SELECT
        s.template_id,
        qr.enabled,
        qr.lock_value,
        qr.x,
        qr.y,
        qr.width,
        qr.height,
        (SELECT COUNT_BIG(*) FROM OPENJSON(CASE WHEN ISJSON(s.config_json) = 1 THEN s.config_json ELSE N'{}' END, '$.source_images')) AS source_count,
        (SELECT COUNT_BIG(*) FROM OPENJSON(CASE WHEN ISJSON(s.config_json) = 1 THEN s.config_json ELSE N'{}' END, '$.image_transforms')) AS transform_count,
        (
            SELECT COUNT_BIG(*)
            FROM OPENJSON(CASE WHEN ISJSON(s.config_json) = 1 THEN s.config_json ELSE N'{}' END, '$.image_transforms')
            WITH (x FLOAT '$.x', y FLOAT '$.y', width FLOAT '$.width', height FLOAT '$.height') AS image
            WHERE image.x < qr.x + qr.width
              AND image.x + image.width > qr.x
              AND image.y < qr.y + qr.height
              AND image.y + image.height > qr.y
        ) AS overlap_count
    FROM SP7 AS s
    OUTER APPLY OPENJSON(CASE WHEN ISJSON(s.config_json) = 1 THEN s.config_json ELSE N'{}' END, '$.qr_zone')
    WITH (
        enabled BIT '$.enabled',
        lock_value BIT '$.locked',
        x FLOAT '$.x',
        y FLOAT '$.y',
        width FLOAT '$.width',
        height FLOAT '$.height'
    ) AS qr
)
SELECT
    N'SP7_QR_ZONE' AS check_type,
    template_id,
    source_count,
    transform_count,
    enabled,
    lock_value,
    x,
    y,
    width,
    height,
    overlap_count,
    CASE
        WHEN template_id IS NULL THEN N'MISSING_DATA'
        WHEN source_count <> 3 OR transform_count <> 3 THEN N'MISMATCH'
        WHEN enabled <> 1 OR lock_value <> 1 OR x IS NULL OR y IS NULL OR width IS NULL OR height IS NULL
          OR x < 0 OR y < 0 OR width <= 0 OR height <= 0 OR x + width > 591 OR y + height > 1772 THEN N'MISMATCH'
        WHEN overlap_count <> 0 THEN N'MISMATCH'
        ELSE N'OK'
    END AS status
FROM QRDetails;

;WITH ExpectedComponents AS (
    SELECT product_id, component_no, physical_size, layout, min_photos, max_photos, has_qr
    FROM (VALUES
        (4, 1, N'10x15', N'single', 1, 1, 0),
        (6, 1, N'A5', N'stack-3', 3, 3, 0),
        (7, 1, N'5x15', N'strip-3', 3, 3, 1),
        (8, 1, N'5x15', N'strip-3', 3, 3, 0),
        (8, 2, N'10x15', N'single', 1, 1, 0)
    ) AS v(product_id, component_no, physical_size, layout, min_photos, max_photos, has_qr)
)
SELECT
    N'PRODUCT_COMPONENT' AS check_type,
    e.product_id,
    e.component_no,
    e.physical_size AS expected_physical_size,
    pc.physical_size AS actual_physical_size,
    e.layout AS expected_layout,
    pc.layout AS actual_layout,
    e.min_photos AS expected_min_photos,
    pc.min_photos AS actual_min_photos,
    e.max_photos AS expected_max_photos,
    pc.max_photos AS actual_max_photos,
    e.has_qr AS expected_has_qr,
    pc.has_qr AS actual_has_qr,
    CASE
        WHEN p.product_id IS NULL OR pc.product_id IS NULL THEN N'MISSING_DATA'
        WHEN LOWER(REPLACE(RTRIM(pc.physical_size), N'cm', N'')) <> LOWER(e.physical_size)
          OR pc.layout <> e.layout OR pc.min_photos <> e.min_photos OR pc.max_photos <> e.max_photos OR pc.has_qr <> e.has_qr THEN N'MISMATCH'
        ELSE N'OK'
    END AS status
FROM ExpectedComponents AS e
LEFT JOIN dbo.products AS p ON p.product_id = e.product_id
LEFT JOIN dbo.product_components AS pc
  ON pc.product_id = e.product_id
 AND pc.component_no = e.component_no
ORDER BY e.product_id, e.component_no;

;WITH ExpectedMappings AS (
    SELECT template_code, template_version, product_id, component_no, physical_size
    FROM (VALUES
        (N'TPL-PS-01', 1, 1, 1, N'5x15'),
        (N'TPL-PS-01', 1, 8, 1, N'5x15'),
        (N'TPL-PS-02', 1, 2, 1, N'5x15'),
        (N'TPL-PC-01', 1, 3, 1, N'10x15'),
        (N'TPL-FR-01', 1, 4, 1, N'10x15'),
        (N'TPL-FR-01', 1, 8, 2, N'10x15'),
        (N'TPL-CD-01', 1, 5, 1, N'A5'),
        (N'TPL-SB-01', 2, 6, 1, N'A5'),
        (N'TPL-QR-01', 1, 7, 1, N'5x15')
    ) AS v(template_code, template_version, product_id, component_no, physical_size)
),
ActualMappings AS (
    SELECT t.template_code, t.template_version, tp.product_id, tp.component_no, COUNT_BIG(*) AS row_count
    FROM dbo.template_products AS tp
    INNER JOIN dbo.templates AS t ON t.template_id = tp.template_id
    WHERE (t.template_code = N'TPL-PS-01' AND t.template_version = 1)
       OR (t.template_code = N'TPL-PS-02' AND t.template_version = 1)
       OR (t.template_code = N'TPL-PC-01' AND t.template_version = 1)
       OR (t.template_code = N'TPL-FR-01' AND t.template_version = 1)
       OR (t.template_code = N'TPL-CD-01' AND t.template_version = 1)
       OR (t.template_code = N'TPL-SB-01' AND t.template_version = 2)
       OR (t.template_code = N'TPL-QR-01' AND t.template_version = 1)
    GROUP BY t.template_code, t.template_version, tp.product_id, tp.component_no
)
SELECT
    N'TEMPLATE_PRODUCT_LINK' AS check_type,
    COALESCE(e.template_code, a.template_code) AS template_code,
    COALESCE(e.template_version, a.template_version) AS template_version,
    COALESCE(e.product_id, a.product_id) AS product_id,
    COALESCE(e.component_no, a.component_no) AS component_no,
    e.physical_size AS expected_physical_size,
    pc.physical_size AS actual_physical_size,
    COALESCE(a.row_count, 0) AS actual_count,
    CASE
        WHEN e.template_code IS NULL THEN N'UNEXPECTED_DATA'
        WHEN a.template_code IS NULL THEN N'MISSING_DATA'
        WHEN a.row_count <> 1 THEN N'MISMATCH'
        WHEN p.product_id IS NULL OR pc.product_id IS NULL THEN N'MISSING_DATA'
        WHEN LOWER(REPLACE(RTRIM(pc.physical_size), N'cm', N'')) <> LOWER(e.physical_size) THEN N'MISMATCH'
        ELSE N'OK'
    END AS status
FROM ExpectedMappings AS e
FULL OUTER JOIN ActualMappings AS a
  ON a.template_code = e.template_code
 AND a.template_version = e.template_version
 AND a.product_id = e.product_id
 AND a.component_no = e.component_no
LEFT JOIN dbo.products AS p ON p.product_id = COALESCE(e.product_id, a.product_id)
LEFT JOIN dbo.product_components AS pc
  ON pc.product_id = COALESCE(e.product_id, a.product_id)
 AND pc.component_no = COALESCE(e.component_no, a.component_no)
ORDER BY COALESCE(e.template_code, a.template_code), COALESCE(e.product_id, a.product_id), COALESCE(e.component_no, a.component_no);

;WITH SP8Components AS (
    SELECT
        COUNT_BIG(*) AS component_count,
        SUM(CASE WHEN component_no = 1 THEN 1 ELSE 0 END) AS component_1_count,
        SUM(CASE WHEN component_no = 2 THEN 1 ELSE 0 END) AS component_2_count
    FROM dbo.product_components
    WHERE product_id = 8
),
SP8Mappings AS (
    SELECT
        SUM(CASE WHEN t.template_code = N'TPL-PS-01' AND t.template_version = 1 AND tp.component_no = 1 THEN 1 ELSE 0 END) AS strip_mapping_count,
        SUM(CASE WHEN t.template_code = N'TPL-FR-01' AND t.template_version = 1 AND tp.component_no = 2 THEN 1 ELSE 0 END) AS frame_mapping_count
    FROM dbo.template_products AS tp
    INNER JOIN dbo.templates AS t ON t.template_id = tp.template_id
    WHERE tp.product_id = 8
)
SELECT
    N'SP8' AS check_type,
    c.component_count,
    c.component_1_count,
    c.component_2_count,
    m.strip_mapping_count,
    m.frame_mapping_count,
    CASE
        WHEN c.component_count <> 2 OR c.component_1_count <> 1 OR c.component_2_count <> 1 THEN N'MISMATCH'
        WHEN COALESCE(m.strip_mapping_count, 0) <> 1 OR COALESCE(m.frame_mapping_count, 0) <> 1 THEN N'MISMATCH'
        ELSE N'OK'
    END AS status
FROM SP8Components AS c
CROSS JOIN SP8Mappings AS m;

;WITH HistoricalTemplate AS (
    SELECT t.template_id, t.config_json
    FROM dbo.templates AS t
    WHERE t.template_code = N'TPL-SB-01' AND t.template_version = 1
),
HistoricalRows AS (
    SELECT
        h.template_id,
        (SELECT COUNT_BIG(*) FROM OPENJSON(CASE WHEN ISJSON(h.config_json) = 1 THEN h.config_json ELSE N'{}' END, '$.source_images')) AS photo_count,
        (SELECT COUNT_BIG(*) FROM dbo.template_products AS tp
         WHERE tp.template_id = h.template_id AND tp.product_id = 6 AND tp.component_no = 1) AS mapping_count
    FROM HistoricalTemplate AS h
),
HistoricalAudit AS (
    SELECT
        COUNT_BIG(template_id) AS template_count,
        MAX(photo_count) AS photo_count,
        MAX(mapping_count) AS mapping_count
    FROM HistoricalRows
)
SELECT
    N'HISTORICAL_TEMPLATE' AS check_type,
    N'TPL-SB-01' AS template_code,
    1 AS template_version,
    template_count,
    photo_count,
    mapping_count,
    CASE
        WHEN template_count = 0 THEN N'MISSING_DATA'
        WHEN template_count <> 1 OR photo_count <> 4 OR mapping_count <> 1 THEN N'MISMATCH'
        ELSE N'HISTORICAL_PRESENT'
    END AS status
FROM HistoricalAudit;

-- Đối chiếu tài nguyên và liên kết file sau khi rà cấu hình template. Các bảng có thể đang thiếu ở môi trường chưa áp dụng phần tài nguyên.
IF OBJECT_ID(N'dbo.assets', N'U') IS NOT NULL
BEGIN
    EXEC sys.sp_executesql N'
        SELECT
            CASE WHEN COUNT_BIG(*) = 0 THEN N''NO_ASSET_DATA'' ELSE N''DATA_PRESENT'' END AS status,
            COUNT_BIG(*) AS total_assets
        FROM dbo.assets;

        SELECT type AS asset_type, COUNT_BIG(*) AS asset_count
        FROM dbo.assets
        GROUP BY type
        ORDER BY type;';
END;

IF OBJECT_ID(N'dbo.files', N'U') IS NOT NULL
BEGIN
    EXEC sys.sp_executesql N'
        SELECT
            COUNT_BIG(*) AS total_files,
            COALESCE(SUM(CASE WHEN status = N''ready'' THEN 1 ELSE 0 END), 0) AS ready_files,
            COALESCE(SUM(CASE WHEN status <> N''ready'' THEN 1 ELSE 0 END), 0) AS files_not_ready
        FROM dbo.files;';
END;

-- Chỉ đối chiếu metadata file khi đã có đủ hai bảng để kết quả phân biệt thiếu bản ghi với thiếu schema.
IF OBJECT_ID(N'dbo.assets', N'U') IS NOT NULL AND OBJECT_ID(N'dbo.files', N'U') IS NOT NULL
BEGIN
    EXEC sys.sp_executesql N'
        SELECT
            N''ASSET_FILE_LINKS'' AS check_type,
            COUNT_BIG(*) AS asset_rows,
            COALESCE(SUM(CASE WHEN f.file_id IS NULL THEN 1 ELSE 0 END), 0) AS missing_file_rows,
            COALESCE(SUM(CASE WHEN f.file_id IS NOT NULL AND f.status <> N''ready'' THEN 1 ELSE 0 END), 0) AS files_not_ready,
            CASE
                WHEN COUNT_BIG(*) = 0 THEN N''NO_ASSET_DATA''
                WHEN SUM(CASE WHEN f.file_id IS NULL THEN 1 ELSE 0 END) > 0 THEN N''MISMATCH''
                WHEN SUM(CASE WHEN f.file_id IS NOT NULL AND f.status <> N''ready'' THEN 1 ELSE 0 END) > 0 THEN N''DATA_NOT_READY''
                ELSE N''OK''
            END AS status
        FROM dbo.assets AS a
        LEFT JOIN dbo.files AS f ON f.file_id = a.file_id;';
END;
