// Lưu chương trình khuyến mãi và liên kết sản phẩm; khóa giao dịch để kiểm tra lịch áp dụng nhất quán.
const db = require("../payments/db-session.model");

const columns = "c.campaign_id, c.name, c.description, c.discount_type, c.discount_value, c.start_at, c.end_at, c.is_active, c.updated_at";
const campaignQuery = "SELECT " + columns +
  ", (SELECT p.product_id FROM dbo.promotion_campaign_products p WHERE p.campaign_id = c.campaign_id ORDER BY p.product_id FOR JSON PATH) AS products_json" +
  " FROM dbo.promotion_campaigns c";

async function list() {
  const request = await db.createRequest();
  return (await request.query(campaignQuery + " ORDER BY c.campaign_id DESC;")).recordset;
}

async function detail(id) {
  const request = await db.createRequest();
  request.input("id", db.sql.Int, id);
  return (await request.query(campaignQuery + " WHERE c.campaign_id = @id;")).recordset[0] ?? null;
}

async function products() {
  const request = await db.createRequest();
  const { recordset } = await request.query(
    "SELECT p.product_id AS id, p.name, p.base_price AS price," +
    " CAST(CASE WHEN p.is_active = 1 AND p.admin_removed_at IS NULL THEN 1 ELSE 0 END AS BIT) AS available, i.image_path AS image" +
    " FROM dbo.products p OUTER APPLY (SELECT TOP (1) image_path FROM dbo.product_images i" +
    " WHERE i.product_id = p.product_id AND i.role = 'main' ORDER BY sort_no) i" +
    " WHERE p.admin_removed_at IS NULL OR EXISTS (SELECT 1 FROM dbo.promotion_campaign_products l WHERE l.product_id = p.product_id)" +
    " ORDER BY p.product_id;"
  );
  return recordset;
}

// App lock tuần tự hóa việc ghi; SQL kiểm tra request_id, updated_at và lịch giao nhau trong cùng transaction.
function write(mode, values) {
  return db.runInTransaction(null, async (transaction) => {
    const request = await db.createRequest(transaction);
    request.input("mode", db.sql.VarChar(6), mode);
    request.input("id", db.sql.Int, values.id ?? null);
    request.input("requestId", db.sql.UniqueIdentifier, values.requestId ?? null);
    request.input("version", db.sql.DateTime2(3), values.version ?? null);
    request.input("name", db.sql.NVarChar(120), values.name ?? null);
    request.input("description", db.sql.NVarChar(500), values.description ?? null);
    request.input("type", db.sql.VarChar(10), values.type ?? null);
    request.input("value", db.sql.Decimal(19, 0), values.value ?? null);
    request.input("start", db.sql.DateTime2(3), values.start ?? null);
    request.input("end", db.sql.DateTime2(3), values.end ?? null);
    request.input("active", db.sql.Bit, values.active ?? null);
    request.input("products", db.sql.NVarChar(db.sql.MAX), values.products ? JSON.stringify(values.products) : null);
    const { recordset } = await request.query(
      "SET NOCOUNT ON;" +
      " DECLARE @lock INT, @storedVersion DATETIME2(3), @now DATETIME2(3) = SYSUTCDATETIME();" +
      " EXEC @lock = sys.sp_getapplock @Resource = 'memoria-promotion-campaign-write', @LockMode = 'Exclusive', @LockOwner = 'Transaction', @LockTimeout = 5000;" +
      " IF @lock < 0 THROW 52414, N'Khuyến mãi đang được cập nhật.', 1;" +

      " IF @mode = 'create'" +
      " BEGIN SELECT @id = campaign_id FROM dbo.promotion_campaigns WHERE request_id = @requestId;" +
      "   IF @id IS NOT NULL BEGIN " + campaignQuery + " WHERE c.campaign_id = @id; RETURN; END;" +
      "   SET @active = 1;" +
      " END" +
      " ELSE" +
      " BEGIN" +
      "   SELECT @storedVersion = updated_at, @active = COALESCE(@active, is_active)," +
      "     @start = COALESCE(@start, start_at), @end = COALESCE(@end, end_at)," +
      "     @type = COALESCE(@type, discount_type), @value = COALESCE(@value, discount_value)" +
      "   FROM dbo.promotion_campaigns WITH (UPDLOCK) WHERE campaign_id = @id;" +
      "   IF @storedVersion IS NULL THROW 52410, N'Không tìm thấy khuyến mãi.', 1;" +
      "   IF @storedVersion <> @version THROW 52411, N'Khuyến mãi vừa thay đổi.', 1;" +
      " END;" +

      " DECLARE @selected TABLE (product_id INT PRIMARY KEY);" +
      " IF @mode = 'status'" +
      "   INSERT @selected SELECT product_id FROM dbo.promotion_campaign_products WHERE campaign_id = @id;" +
      " ELSE INSERT @selected SELECT CONVERT(INT, [value]) FROM OPENJSON(@products);" +
      " IF @mode = 'status' AND @active = 1 AND @end <= @now THROW 52415, N'Cần đổi lịch trước khi kích hoạt.', 1;" +

      " IF (@mode <> 'status' OR @active = 1) AND EXISTS (" +
      "   SELECT 1 FROM @selected s JOIN dbo.products p WITH (UPDLOCK, HOLDLOCK) ON p.product_id = s.product_id" +
      "   WHERE p.is_active = 0 OR p.admin_removed_at IS NOT NULL OR p.base_price <= 0" +
      "     OR (@type = 'fixed' AND @value >= p.base_price)" +
      "     OR (@type = 'percent' AND ROUND(p.base_price * (100 - @value) / 100.0, 0) NOT BETWEEN 1 AND p.base_price - 1)" +
      " ) THROW 52412, N'Sản phẩm hoặc giá gốc không phù hợp.', 1;" +
      " IF (@mode <> 'status' OR @active = 1) AND EXISTS (" +
      "   SELECT 1 FROM @selected s WHERE NOT EXISTS (SELECT 1 FROM dbo.products p WHERE p.product_id = s.product_id)" +
      " ) THROW 52412, N'Không tìm thấy sản phẩm áp dụng.', 1;" +
      " IF @active = 1 AND EXISTS (" +
      "   SELECT 1 FROM @selected s JOIN dbo.promotion_campaign_products l ON l.product_id = s.product_id" +
      "   JOIN dbo.promotion_campaigns c ON c.campaign_id = l.campaign_id" +
      "   WHERE c.is_active = 1 AND (@id IS NULL OR c.campaign_id <> @id)" +
      "     AND c.start_at < @end AND c.end_at > @start" +
      " ) THROW 52413, N'Sản phẩm đã có khuyến mãi trong thời gian này.', 1;" +

      " IF @mode = 'create'" +
      " BEGIN" +
      "   INSERT dbo.promotion_campaigns (request_id,name,description,discount_type,discount_value,start_at,end_at)" +
      "   VALUES (@requestId,@name,@description,@type,@value,@start,@end);" +
      "   SET @id = SCOPE_IDENTITY();" +
      " END ELSE" +
      "   UPDATE dbo.promotion_campaigns SET name = COALESCE(@name,name), description = COALESCE(@description,description)," +
      "     discount_type = @type, discount_value = @value, start_at = @start, end_at = @end, is_active = @active," +
      "     updated_at = CASE WHEN updated_at >= @now THEN DATEADD(MILLISECOND,1,updated_at) ELSE @now END WHERE campaign_id = @id;" +
      " IF @mode <> 'status'" +
      " BEGIN DELETE dbo.promotion_campaign_products WHERE campaign_id = @id;" +
      "   INSERT dbo.promotion_campaign_products (campaign_id,product_id) SELECT @id, product_id FROM @selected;" +
      " END;" + campaignQuery + " WHERE c.campaign_id = @id;"
    );
    return recordset[0];
  });
}

module.exports = { list, detail, products, write };
