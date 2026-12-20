// Truy vấn SQL quản trị sản phẩm: lọc, phân trang, xem nhanh, tạo nháp, cập nhật, archive, xóa mềm và thống kê.
const { AppError } = require("../../utils/app-error");
const db = require("../payments/db-session.model");
const { choicesQuery, groupOrder } = require("./categories.model");

const PAGE_SIZE = 8;
const columns = `
  p.product_id, p.category_code, c.name AS category_name, p.name, p.base_price, p.is_active,
  p.admin_updated_at AS updated_at,
  CAST(CASE WHEN p.admin_removed_at IS NOT NULL THEN 1 ELSE 0 END AS BIT) AS is_removed,
  CAST(CASE WHEN p.admin_create_request_id IS NOT NULL AND p.is_active = 0 THEN 1 ELSE 0 END AS BIT) AS is_draft,
  (SELECT COUNT(*) FROM dbo.product_components c WHERE c.product_id = p.product_id) AS component_count,
  (SELECT TOP (1) i.image_path FROM dbo.product_images i
   WHERE i.product_id = p.product_id AND i.role = 'main' ORDER BY i.sort_no) AS image_path
`;
const insertImages = `
  INSERT INTO dbo.product_images (product_id, image_path, role, sort_no)
  SELECT @id, [value], CASE WHEN [key] = N'0' THEN 'main' ELSE 'gallery' END, CONVERT(INT, [key])
  FROM OPENJSON(@images);
`;

// bindProductFields: xử lý một bước riêng của module này.
function bindProductFields(request, { name, category, price, description, images }) {
  request.input("name", db.sql.NVarChar(200), name);
  request.input("category", db.sql.VarChar(32), category);
  request.input("price", db.sql.Decimal(19, 0), price);
  request.input("description", db.sql.NVarChar(2000), description);
  request.input("images", db.sql.NVarChar(db.sql.MAX), images === null ? null : JSON.stringify(images));
}

// list: truy vấn danh sách theo bộ lọc đã chuẩn hóa.
async function list({ page, search, category, isActive, isRemoved, sort, hasQr }) {
  const request = await db.createRequest();
  request.input("search", db.sql.NVarChar(200), search);
  request.input("category", db.sql.VarChar(32), category);
  request.input("active", db.sql.Bit, isActive);
  request.input("removed", db.sql.Bit, isRemoved);
  request.input("sort", db.sql.VarChar(20), sort);
  request.input("hasQr", db.sql.Bit, hasQr);
  request.input("offset", db.sql.Int, (page - 1) * PAGE_SIZE);
  request.input("limit", db.sql.Int, PAGE_SIZE);
  const filters = `
    WHERE (@category IS NULL OR p.category_code = @category)
      AND ((@removed = 0 AND p.admin_removed_at IS NULL) OR (@removed = 1 AND p.admin_removed_at IS NOT NULL))
      AND (@active IS NULL OR p.is_active = @active)
      AND (@hasQr IS NULL OR @hasQr = CASE WHEN EXISTS (
        SELECT 1 FROM dbo.product_components c WHERE c.product_id = p.product_id AND c.has_qr = 1
      ) THEN 1 ELSE 0 END)
      AND (@search = N''
        OR CHARINDEX(@search COLLATE Latin1_General_100_CI_AI, p.name COLLATE Latin1_General_100_CI_AI) > 0
        OR CONCAT('SP', p.product_id) = @search COLLATE Latin1_General_100_CI_AI
        OR CONVERT(VARCHAR(10), p.product_id) = @search)
  `;
  const { recordsets } = await request.query(`
    SELECT ${columns}
    FROM dbo.products p INNER JOIN dbo.product_categories c ON c.category_code = p.category_code ${filters}
    ORDER BY
      CASE WHEN @sort = 'updated_desc' THEN p.admin_updated_at END DESC,
      CASE WHEN @sort = 'name_asc' THEN p.name END ASC,
      CASE WHEN @sort = 'price_asc' THEN p.base_price END ASC,
      CASE WHEN @sort = 'price_desc' THEN p.base_price END DESC,
      p.product_id
    OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY;
    SELECT COUNT(*) AS total FROM dbo.products p ${filters};
    ${choicesQuery} ${groupOrder};
  `);
  return { items: recordsets[0], page, page_size: PAGE_SIZE, total: recordsets[1][0].total, categories: recordsets[2] };
}

// quickView: lấy thông tin sản phẩm cùng ảnh và thành phần trong một lần đọc.
async function quickView(productId) {
  const request = await db.createRequest();
  request.input("productId", db.sql.Int, productId);
  const { recordsets } = await request.query(`
    SELECT ${columns}, p.description
    FROM dbo.products p INNER JOIN dbo.product_categories c ON c.category_code = p.category_code WHERE p.product_id = @productId;
    SELECT image_path, role FROM dbo.product_images WHERE product_id = @productId
    ORDER BY CASE WHEN role = 'main' THEN 0 ELSE 1 END, sort_no;
    SELECT component_no, name, physical_size, layout, min_photos, max_photos, has_qr
    FROM dbo.product_components WHERE product_id = @productId ORDER BY component_no;
    ${choicesQuery} ${groupOrder};
  `);
  const [product] = recordsets[0];
  return product ? { ...product, images: recordsets[1], components: recordsets[2], categories: recordsets[3] } : null;
}

// create: tạo dữ liệu mới trong transaction và bảo vệ thao tác đồng thời.
function create(product) {
  return db.runInTransaction(null, async (transaction) => {
    const request = await db.createRequest(transaction);
    request.input("requestId", db.sql.UniqueIdentifier, product.requestId);
    bindProductFields(request, product);
    const result = await request.query(`
      -- Lấy khóa ở mã cuối để cấp số tuần tự dù hai admin gửi cùng lúc.
      DECLARE @lastId INT = (SELECT MAX(product_id) FROM dbo.products WITH (UPDLOCK, HOLDLOCK));
      DECLARE @id INT = (SELECT product_id FROM dbo.products WHERE admin_create_request_id = @requestId);
      DECLARE @created BIT = 0;

      IF @id IS NULL AND (ISNULL(@lastId, 8) < 2147483647)
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM dbo.product_categories WHERE category_code = @category)
          THROW 52305, N'Danh mục sản phẩm không tồn tại.', 1;
        SET @id = CASE WHEN @lastId >= 8 THEN @lastId + 1 ELSE 9 END;
        INSERT INTO dbo.products (
          product_id, category_code, name, base_price, description, specs_json,
          detail_description_json, is_active, admin_updated_at, admin_create_request_id
        )
        VALUES (@id, @category, @name, @price, @description, N'{}', N'[]', 0, SYSUTCDATETIME(), @requestId);

        ${insertImages}
        SET @created = 1;
      END;

      SELECT product_id, name, is_active, @created AS created FROM dbo.products WHERE product_id = @id;
    `);
    if (!result.recordset[0]) throw new AppError(409, "PRODUCT_ID_LIMIT", "Danh mục đã hết mã sản phẩm.");
    return result.recordset[0];
  });
}

// update: cập nhật có kiểm soát phiên bản để tránh ghi đè dữ liệu mới.
function update(product) {
  return db.runInTransaction(null, async (transaction) => {
    const request = await db.createRequest(transaction);
    bindProductFields(request, product);
    request.input("id", db.sql.Int, product.productId);
    request.input("version", db.sql.DateTime2(3), product.version);
    request.input("active", db.sql.Bit, product.isActive);
    request.input("hasStudio", db.sql.Bit, product.hasStudio);
    request.input("components", db.sql.NVarChar(db.sql.MAX), product.components === null ? null : JSON.stringify(product.components));
    const { recordset } = await request.query(`
      IF NOT EXISTS (SELECT 1 FROM dbo.product_categories WHERE category_code = @category)
        THROW 52305, N'Danh mục sản phẩm không tồn tại.', 1;
      DECLARE @now DATETIME2(3) = SYSUTCDATETIME();
      UPDATE dbo.products
      SET name = @name, category_code = @category, base_price = @price, description = @description, is_active = @active,
          admin_updated_at = CASE WHEN admin_updated_at >= @now THEN DATEADD(MILLISECOND, 1, admin_updated_at) ELSE @now END
      WHERE product_id = @id AND admin_removed_at IS NULL
        AND (admin_updated_at = @version OR (admin_updated_at IS NULL AND @version IS NULL));
      IF @@ROWCOUNT = 0
      BEGIN
        SELECT product_id FROM dbo.products WHERE 1 = 0;
        RETURN;
      END;

      IF @images IS NOT NULL
      BEGIN
        DELETE FROM dbo.product_images WHERE product_id = @id;
        ${insertImages}
      END;

      IF @components IS NOT NULL
      BEGIN
        IF @hasStudio = 1
          UPDATE c SET name = j.name
          FROM dbo.product_components c
          INNER JOIN OPENJSON(@components) WITH (component_no TINYINT, name NVARCHAR(200)) j
            ON j.component_no = c.component_no
          WHERE c.product_id = @id;
        ELSE
        BEGIN
          DELETE FROM dbo.product_components WHERE product_id = @id;
          INSERT INTO dbo.product_components (product_id, component_no, name, physical_size, layout, min_photos, max_photos, has_qr)
          SELECT @id, component_no, name, physical_size, layout, min_photos, max_photos, 0
          FROM OPENJSON(@components) WITH (
            component_no TINYINT, name NVARCHAR(200), physical_size VARCHAR(20), layout VARCHAR(32),
            min_photos INT, max_photos INT
          );
        END;
      END;

      SELECT product_id, name, is_active, admin_updated_at AS updated_at FROM dbo.products WHERE product_id = @id;
    `);
    return recordset[0] ?? null;
  });
}

// archive: ngừng kinh doanh mà không xóa vật lý bản ghi.
async function archive(productId) {
  const request = await db.createRequest();
  request.input("productId", db.sql.Int, productId);
  const { recordsets } = await request.query(`
    DECLARE @now DATETIME2(3) = SYSUTCDATETIME();
    UPDATE dbo.products SET is_active = 0,
      admin_updated_at = CASE WHEN admin_updated_at >= @now THEN DATEADD(MILLISECOND, 1, admin_updated_at) ELSE @now END
    OUTPUT INSERTED.product_id, INSERTED.is_active, CAST(1 AS BIT) AS changed
    WHERE product_id = @productId AND is_active = 1 AND admin_removed_at IS NULL;
    IF @@ROWCOUNT = 0
      SELECT product_id, is_active, CAST(0 AS BIT) AS changed
      FROM dbo.products WHERE product_id = @productId AND is_active = 0 AND admin_removed_at IS NULL;
  `);
  return recordsets[0]?.[0] ?? recordsets[1]?.[0] ?? null;
}

// setRemoval: đánh dấu xóa mềm hoặc khôi phục bản ghi.
async function setRemoval({ productId, remove }) {
  const request = await db.createRequest();
  request.input("productId", db.sql.Int, productId);
  request.input("remove", db.sql.Bit, remove);
  const { recordsets } = await request.query(`
    DECLARE @now DATETIME2(3) = SYSUTCDATETIME();
    UPDATE dbo.products
    SET is_active = 0,
        admin_removed_at = CASE WHEN @remove = 1 THEN @now ELSE NULL END,
        admin_updated_at = CASE WHEN admin_updated_at >= @now THEN DATEADD(MILLISECOND, 1, admin_updated_at) ELSE @now END
    OUTPUT INSERTED.product_id, INSERTED.is_active, @remove AS is_removed, CAST(1 AS BIT) AS changed
    WHERE product_id = @productId
      AND ((@remove = 1 AND admin_removed_at IS NULL) OR (@remove = 0 AND admin_removed_at IS NOT NULL));

    IF @@ROWCOUNT = 0
      SELECT product_id, is_active, @remove AS is_removed, CAST(0 AS BIT) AS changed
      FROM dbo.products WHERE product_id = @productId
        AND ((@remove = 0 AND admin_removed_at IS NULL) OR (@remove = 1 AND admin_removed_at IS NOT NULL));
  `);
  return recordsets[0]?.[0] ?? recordsets[1]?.[0] ?? null;
}

// summary: tổng hợp số liệu theo khoảng thời gian UTC.
async function summary({ from, to }) {
  const request = await db.createRequest();
  request.input("from", db.sql.DateTime2(3), from);
  request.input("to", db.sql.DateTime2(3), to);
  const { recordsets } = await request.query(`
    SELECT COUNT(*) AS total,
      COUNT(CASE WHEN is_active = 1 THEN 1 END) AS active,
      COUNT(CASE WHEN is_active = 0 THEN 1 END) AS hidden
    FROM dbo.products WHERE admin_removed_at IS NULL;
    SELECT TOP (10) oi.product_id, p.name,
      SUM(CONVERT(BIGINT, oi.quantity)) AS ordered_quantity
    FROM dbo.order_items oi
    INNER JOIN dbo.orders o ON o.order_id = oi.order_id
    INNER JOIN dbo.products p ON p.product_id = oi.product_id
    WHERE o.created_at >= @from AND o.created_at < @to AND o.order_status <> 'cancelled'
    GROUP BY oi.product_id, p.name
    ORDER BY ordered_quantity DESC, oi.product_id;
  `);
  return { catalog: recordsets[0][0], top_products: recordsets[1], from, to_exclusive: to };
}

module.exports = { list, quickView, create, update, archive, setRemoval, summary };
