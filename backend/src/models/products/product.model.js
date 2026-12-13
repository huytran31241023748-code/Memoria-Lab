const db = require("../payments/db-session.model");

// Kim Anh: truy vấn tham số hóa, dùng cấu trúc SQL Yến bàn.
// Không nhận req/res; chỉ trả dữ liệu từ database.

async function findProducts(filters = {}, transaction) {
  const request = await db.createRequest(transaction);

  request.input("search", db.sql.NVarChar(200), filters.search ?? null);
  request.input("category", db.sql.VarChar(32), filters.category ?? null);
  request.input("material", db.sql.NVarChar(100), filters.material ?? null);
  request.input("physicalSize", db.sql.NVarChar(50), filters.physicalSize ?? null);
  request.input("theme", db.sql.NVarChar(100), filters.theme ?? null);
  request.input("hasQr", db.sql.Bit, filters.hasQr ?? null);
  request.input("minPrice", db.sql.Decimal(19, 0), filters.minPrice ?? null);
  request.input("maxPrice", db.sql.Decimal(19, 0), filters.maxPrice ?? null);
  request.input("sort", db.sql.VarChar(20), filters.sort ?? "name_asc");

  const result = await request.query(`
    DECLARE @price_at DATETIME2(7) = SYSUTCDATETIME();
    SELECT
      p.product_id,
      p.category_code,
      c.name AS category_name,
      p.name,
      p.base_price,
      sale.sale_price,
      sale.campaign_id,
      sale.promotion_ends_at,
      p.description,
      p.specs_json,
      p.detail_description_json,
      (
        SELECT
          i.image_path,
          i.role,
          i.sort_no
        FROM dbo.product_images i
        WHERE i.product_id = p.product_id
        ORDER BY
          CASE WHEN i.role = 'main' THEN 0 ELSE 1 END,
          i.sort_no
        FOR JSON PATH
      ) AS images_json,
      (
        SELECT
          o.option_code,
          o.label AS option_label,
          v.value_code,
          v.label AS value_label,
          v.surcharge
        FROM dbo.product_options o
        INNER JOIN dbo.product_option_values v
          ON v.product_id = o.product_id
          AND v.option_code = o.option_code
        WHERE o.product_id = p.product_id
          AND o.is_active = 1
          AND v.is_active = 1
        ORDER BY o.option_code, v.value_code
        FOR JSON PATH
      ) AS options_json
    FROM dbo.products p
    INNER JOIN dbo.product_categories c ON c.category_code = p.category_code
    OUTER APPLY dbo.memoria_product_sale(p.product_id, p.base_price, @price_at) sale
    CROSS APPLY (VALUES (COALESCE(sale.sale_price, p.base_price))) effective(price)
    WHERE p.is_active = 1
      AND (@category IS NULL OR (p.category_code = @category AND c.is_active = 1))
      AND (@hasQr IS NULL OR @hasQr = CASE WHEN EXISTS (
        SELECT 1 FROM dbo.product_components c WHERE c.product_id = p.product_id AND c.has_qr = 1
      ) THEN 1 ELSE 0 END)
      AND (@minPrice IS NULL OR effective.price >= @minPrice)
      AND (@maxPrice IS NULL OR effective.price <= @maxPrice)
      AND (
        @search IS NULL
        OR p.name LIKE N'%' + @search + N'%'
        OR p.description LIKE N'%' + @search + N'%'
        OR p.specs_json LIKE N'%' + @search + N'%'
        OR p.detail_description_json LIKE N'%' + @search + N'%'
      )
      AND (
        @material IS NULL
        OR EXISTS (
          SELECT 1
          FROM OPENJSON(JSON_QUERY(p.specs_json, '$.filterAttributes.materials')) a
          WHERE a.[value] = @material
        )
      )
      AND (
        @physicalSize IS NULL
        OR EXISTS (
          SELECT 1
          FROM OPENJSON(JSON_QUERY(p.specs_json, '$.filterAttributes.sizes')) a
          WHERE a.[value] = @physicalSize
        )
      )
      AND (
        @theme IS NULL
        OR EXISTS (
          SELECT 1
          FROM OPENJSON(JSON_QUERY(p.specs_json, '$.filterAttributes.styles')) a
          WHERE a.[value] = @theme
        )
      )
    ORDER BY
      CASE WHEN @sort = 'price_asc' THEN effective.price END ASC,
      CASE WHEN @sort = 'price_desc' THEN effective.price END DESC,
      CASE WHEN @sort = 'name_desc' THEN p.name END DESC,
      CASE WHEN @sort = 'name_asc' THEN p.name END ASC,
      p.product_id ASC;
  `);

  return result.recordset;
}

async function findProductById({ productId }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("productId", db.sql.Int, productId);

  const result = await request.query(`
    DECLARE @price_at DATETIME2(7) = SYSUTCDATETIME();
    SELECT
      p.product_id,
      p.category_code,
      c.name AS category_name,
      p.name,
      p.base_price,
      sale.sale_price,
      sale.campaign_id,
      sale.promotion_ends_at,
      p.description,
      p.specs_json,
      p.detail_description_json,
      (
        SELECT
          i.image_path,
          i.role,
          i.sort_no
        FROM dbo.product_images i
        WHERE i.product_id = p.product_id
        ORDER BY
          CASE WHEN i.role = 'main' THEN 0 ELSE 1 END,
          i.sort_no
        FOR JSON PATH
      ) AS images_json,
      (
        SELECT
          c.component_no,
          c.name,
          c.physical_size,
          c.layout,
          c.min_photos,
          c.max_photos,
          c.has_qr
        FROM dbo.product_components c
        WHERE c.product_id = p.product_id
        ORDER BY c.component_no
        FOR JSON PATH
      ) AS components_json,
      (
        SELECT
          t.template_id AS templateId,
          t.template_code AS templateCode,
          t.template_version AS templateVersion,
          t.name,
          t.physical_size AS physicalSize,
          tp.component_no AS componentNo,
          JSON_QUERY(t.config_json) AS config
        FROM dbo.template_products tp
        INNER JOIN dbo.templates t
          ON t.template_id = tp.template_id
        WHERE tp.product_id = p.product_id
          AND t.is_active = 1 AND t.license_status = 'confirmed'
          AND NOT EXISTS (
            SELECT 1
            FROM dbo.templates newer
            INNER JOIN dbo.template_products newer_mapping
              ON newer_mapping.template_id = newer.template_id
              AND newer_mapping.product_id = tp.product_id
              AND newer_mapping.component_no = tp.component_no
            WHERE newer.template_code = t.template_code
              AND newer.is_active = 1 AND newer.license_status = 'confirmed'
              AND newer.template_version > t.template_version
          )
        ORDER BY tp.component_no, t.template_code
        FOR JSON PATH
      ) AS studio_templates_json
    FROM dbo.products p
    INNER JOIN dbo.product_categories c ON c.category_code = p.category_code
    OUTER APPLY dbo.memoria_product_sale(p.product_id, p.base_price, @price_at) sale
    WHERE p.product_id = @productId
      AND p.is_active = 1;
  `);

  return result.recordset[0] || null;
}

module.exports = { findProducts, findProductById };
