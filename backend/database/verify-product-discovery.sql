-- Mở trong SSMS trên database đích đã có schema và seed Memoria Lab.
-- Chỉ đọc dữ liệu, không chạy lại seed hay thay đổi cấu trúc.
SET NOCOUNT ON;

SELECT DB_NAME() AS database_name;

IF (SELECT compatibility_level FROM sys.databases WHERE database_id = DB_ID()) < 130
    THROW 51001, N'Danh mục cần compatibility level từ 130 để lọc bằng OPENJSON.', 1;

IF EXISTS (
    SELECT 1
    FROM (VALUES
        ('products', 'product_id'), ('products', 'category_code'), ('products', 'name'),
        ('products', 'base_price'), ('products', 'description'), ('products', 'specs_json'),
        ('products', 'detail_description_json'), ('products', 'is_active'),
        ('product_components', 'product_id'), ('product_components', 'component_no'),
        ('product_components', 'name'), ('product_components', 'physical_size'),
        ('product_components', 'layout'), ('product_components', 'min_photos'),
        ('product_components', 'max_photos'), ('product_components', 'has_qr'),
        ('product_images', 'product_id'), ('product_images', 'image_path'),
        ('product_images', 'role'), ('product_images', 'sort_no'),
        ('product_options', 'product_id'), ('product_options', 'option_code'),
        ('product_options', 'label'), ('product_options', 'is_active'),
        ('product_option_values', 'product_id'), ('product_option_values', 'option_code'),
        ('product_option_values', 'value_code'), ('product_option_values', 'label'),
        ('product_option_values', 'surcharge'), ('product_option_values', 'is_active')
    ) AS required(table_name, column_name)
    WHERE COL_LENGTH('dbo.' + required.table_name, required.column_name) IS NULL
)
    THROW 51002, N'Thiếu bảng/cột danh mục hoặc tài khoản hiện tại thiếu quyền đọc metadata.', 1;

IF EXISTS (
    SELECT 1
    FROM (VALUES (1), (2), (3), (4), (5), (6), (7), (8)) AS expected(product_id)
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.products AS p
        WHERE p.product_id = expected.product_id AND p.is_active = 1
    )
)
    THROW 51003, N'Thiếu sản phẩm mẫu đang hoạt động trong bộ ID 1–8.', 1;

IF EXISTS (
    SELECT 1
    FROM dbo.products AS p
    WHERE p.product_id BETWEEN 1 AND 8
      AND (
          ISNULL(ISJSON(p.specs_json), 0) <> 1
          OR ISNULL(ISJSON(p.detail_description_json), 0) <> 1
          OR NOT EXISTS (
              SELECT 1 FROM dbo.product_images AS i
              WHERE i.product_id = p.product_id AND i.role = 'main'
          )
          OR NOT EXISTS (
              SELECT 1 FROM dbo.product_components AS c
              WHERE c.product_id = p.product_id
          )
      )
)
    THROW 51004, N'Sản phẩm mẫu thiếu JSON hợp lệ, ảnh chính hoặc thành phần.', 1;

IF EXISTS (
    SELECT 1
    FROM dbo.products AS p
    WHERE p.product_id BETWEEN 1 AND 8
      AND (
          JSON_QUERY(p.specs_json, '$.filterAttributes.materials') IS NULL
          OR JSON_QUERY(p.specs_json, '$.filterAttributes.sizes') IS NULL
          OR JSON_QUERY(p.specs_json, '$.filterAttributes.styles') IS NULL
      )
)
    THROW 51005, N'Sản phẩm mẫu chưa có đủ thuộc tính lọc trong specs_json.', 1;

IF NOT EXISTS (
    SELECT 1 FROM dbo.product_components
    WHERE product_id = 7 AND has_qr = 1
) OR EXISTS (
    SELECT 1
    FROM dbo.product_components AS c
    INNER JOIN dbo.products AS p ON p.product_id = c.product_id
    WHERE p.is_active = 1 AND c.has_qr = 1 AND p.product_id <> 7
)
    THROW 51006, N'Dữ liệu QR chưa khớp quy ước chỉ sản phẩm 7 có mã QR.', 1;

SELECT
    p.product_id,
    p.name,
    p.category_code,
    p.base_price,
    CAST(CASE WHEN EXISTS (
        SELECT 1 FROM dbo.product_components AS c
        WHERE c.product_id = p.product_id AND c.has_qr = 1
    ) THEN 1 ELSE 0 END AS bit) AS has_qr,
    (
        SELECT COUNT(*)
        FROM dbo.product_options AS o
        INNER JOIN dbo.product_option_values AS v
            ON v.product_id = o.product_id AND v.option_code = o.option_code
        WHERE o.product_id = p.product_id AND o.is_active = 1 AND v.is_active = 1
    ) AS active_option_values
FROM dbo.products AS p
WHERE p.product_id BETWEEN 1 AND 8
ORDER BY p.product_id;

SELECT 'PRODUCT_DISCOVERY_READY' AS result;
