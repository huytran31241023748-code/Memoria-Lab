// Truy vấn SQL danh mục: danh sách công khai/Admin, chi tiết, tạo và cập nhật có kiểm soát phiên bản.
const db = require("../payments/db-session.model");

const groupOrder = "ORDER BY CASE category_code WHEN 'photostrip' THEN 1 WHEN 'cards' THEN 2 WHEN 'frames' THEN 3 WHEN 'combo' THEN 4 ELSE 5 END, name";
const columns = "category_code AS code, name, description, is_active, updated_at";
const choicesQuery = "SELECT category_code AS code, name FROM dbo.product_categories";
const productCount = "(SELECT COUNT(*) FROM dbo.products p WHERE p.category_code = c.category_code AND p.admin_removed_at IS NULL) AS product_count";

// listPublic: chỉ lấy danh mục đang hoạt động cho giao diện công khai.
async function listPublic() {
  const request = await db.createRequest();
  const { recordset } = await request.query(choicesQuery + " WHERE is_active = 1 " + groupOrder);
  return recordset;
}

// list: truy vấn danh sách theo bộ lọc đã chuẩn hóa.
async function list() {
  const request = await db.createRequest();
  const { recordset } = await request.query("SELECT " + columns + ", " + productCount + " FROM dbo.product_categories c " + groupOrder);
  return recordset;
}

// detail: lấy thông tin chi tiết và dữ liệu liên quan.
async function detail(code) {
  const request = await db.createRequest();
  request.input("code", db.sql.VarChar(32), code);
  const { recordsets } = await request.query(
    "SELECT " + columns + " FROM dbo.product_categories WHERE category_code = @code;" +
    "SELECT p.product_id, p.name, p.base_price," +
    " (SELECT TOP (1) i.image_path FROM dbo.product_images i WHERE i.product_id = p.product_id AND i.role = 'main' ORDER BY i.sort_no) AS image_path," +
    " (SELECT STRING_AGG(CONVERT(NVARCHAR(MAX), s.physical_size), N' · ') WITHIN GROUP (ORDER BY s.component_no)" +
    " FROM dbo.product_components s WHERE s.product_id = p.product_id) AS sizes" +
    " FROM dbo.products p WHERE p.category_code = @code AND p.admin_removed_at IS NULL ORDER BY p.product_id;"
  );
  const [category] = recordsets[0];
  return category ? { ...category, product_count: recordsets[1].length, products: recordsets[1] } : null;
}

// create: tạo dữ liệu mới trong transaction và bảo vệ thao tác đồng thời.
function create({ code, name, description, active }) {
  return db.runInTransaction(null, async (transaction) => {
    const request = await db.createRequest(transaction);
    request.input("code", db.sql.VarChar(32), code);
    request.input("name", db.sql.NVarChar(120), name);
    request.input("description", db.sql.NVarChar(500), description);
    request.input("active", db.sql.Bit, active);
    const { recordset } = await request.query(
      "IF NOT EXISTS (SELECT 1 FROM dbo.product_categories WITH (UPDLOCK, HOLDLOCK) WHERE category_code = @code)" +
      " INSERT INTO dbo.product_categories (category_code, name, description, is_active) VALUES (@code, @name, @description, @active);" +
      " SELECT " + columns + ", " + productCount + " FROM dbo.product_categories c WHERE category_code = @code;"
    );
    return recordset[0];
  });
}

// update: cập nhật có kiểm soát phiên bản để tránh ghi đè dữ liệu mới.
function update({ code, name, active, version }) {
  return db.runInTransaction(null, async (transaction) => {
    const request = await db.createRequest(transaction);
    request.input("code", db.sql.VarChar(32), code);
    request.input("name", db.sql.NVarChar(120), name ?? null);
    request.input("active", db.sql.Bit, active ?? null);
    request.input("version", db.sql.DateTime2(3), version);
    const { recordset } = await request.query(
      "DECLARE @now DATETIME2(3) = SYSUTCDATETIME();" +
      " UPDATE dbo.product_categories SET name = COALESCE(@name, name), is_active = COALESCE(@active, is_active)," +
      " updated_at = CASE WHEN updated_at >= @now THEN DATEADD(MILLISECOND, 1, updated_at) ELSE @now END" +
      " WHERE category_code = @code AND updated_at = @version;" +
      " IF @@ROWCOUNT = 1 SELECT " + columns + ", " + productCount + " FROM dbo.product_categories c WHERE category_code = @code;" +
      " ELSE SELECT " + columns + ", " + productCount + " FROM dbo.product_categories c WHERE 1 = 0;"
    );
    return recordset[0] ?? null;
  });
}

module.exports = { listPublic, list, detail, create, update, choicesQuery, groupOrder };
