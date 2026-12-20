// Vũ Huy: truy vấn tham số hóa cho đề xuất sản phẩm (migration 031, dbo.recommendation_events).
// Mua hàng đọc trực tiếp orders/order_items: payment_status = 'paid' AND order_status <> 'cancelled'
// (refund_requested/refunded/unpaid/needs_review đều khác 'paid' nên tự bị loại).
// Bảng nghiệp vụ của thành viên khác (product_views, cart_items, wishlist_items, product_relations) CHỈ ĐỌC.
const db = require('./payments/db-session.model');

const LOOKBACK_DAYS = 180;
// "Mua cùng" chỉ dùng khi cặp sản phẩm có ít nhất N khách độc lập đã mua (bảo vệ riêng tư, tránh nhiễu).
const MIN_CO_PURCHASE_BUYERS = 3;
// Chống ghi trùng: cùng người + cùng loại + cùng sản phẩm/từ khóa trong cửa sổ (phút).
const DEDUPE_MINUTES = Object.freeze({ view: 30, search: 10, cart_add: 2, wishlist_add: 10 });

// Phạm vi lịch sử: tài khoản (customer) + sự kiện ẩn danh của cookie hiện tại;
// khách vãng lai chỉ sự kiện ẩn danh (user_id IS NULL) — người sau trên máy dùng chung
// không thấy hành vi lúc tài khoản khác còn đăng nhập.
const ACTOR_FILTER = `((@userId IS NOT NULL AND user_id = @userId)
  OR (@visitorHash IS NOT NULL AND visitor_hash = @visitorHash AND user_id IS NULL))`;

function bindActor(request, { userId, visitorHash }) {
  request.input('userId', db.sql.Int, userId ?? null);
  request.input('visitorHash', db.sql.Binary(32), visitorHash ?? null);
}

// Trả true nếu đã ghi; false nếu trùng trong cửa sổ hoặc sản phẩm không còn bán.
async function insertEvent({ userId, visitorHash, type, productId, searchTerm }) {
  const request = await db.createRequest();
  bindActor(request, { userId, visitorHash });
  request.input('type', db.sql.VarChar(24), type);
  request.input('productId', db.sql.Int, productId ?? null);
  request.input('searchTerm', db.sql.NVarChar(100), searchTerm ?? null);
  request.input('window', db.sql.Int, DEDUPE_MINUTES[type]);
  const result = await request.query(`
    DECLARE @since DATETIME2(3) = DATEADD(MINUTE, -@window, SYSUTCDATETIME());
    IF @productId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.products WHERE product_id = @productId AND is_active = 1)
      SELECT CAST(0 AS BIT) AS inserted;
    ELSE IF EXISTS (
      SELECT 1 FROM dbo.recommendation_events
      WHERE event_type = @type AND created_at >= @since
        AND ((@userId IS NOT NULL AND user_id = @userId) OR (@userId IS NULL AND user_id IS NULL AND visitor_hash = @visitorHash))
        AND ((@type = 'search' AND search_term = @searchTerm) OR (@type <> 'search' AND product_id = @productId)))
      SELECT CAST(0 AS BIT) AS inserted;
    ELSE
    BEGIN
      INSERT INTO dbo.recommendation_events (user_id, visitor_hash, event_type, product_id, search_term)
      VALUES (@userId, @visitorHash, @type, @productId, @searchTerm);
      SELECT CAST(1 AS BIT) AS inserted;
    END`);
  return result.recordset[0]?.inserted === true;
}

async function loadSignals({ userId, visitorHash }) {
  const request = await db.createRequest();
  bindActor(request, { userId, visitorHash });
  request.input('days', db.sql.Int, LOOKBACK_DAYS);
  const result = await request.query(`
    DECLARE @since DATETIME2(3) = DATEADD(DAY, -@days, SYSUTCDATETIME());
    SELECT event_type, product_id, COUNT(*) AS event_count, MAX(created_at) AS last_at
    FROM dbo.recommendation_events
    WHERE created_at >= @since AND event_type IN ('view', 'cart_add', 'wishlist_add') AND ${ACTOR_FILTER}
    GROUP BY event_type, product_id;
    SELECT TOP (20) search_term, MAX(created_at) AS last_at
    FROM dbo.recommendation_events
    WHERE created_at >= @since AND event_type = 'search' AND ${ACTOR_FILTER}
    GROUP BY search_term
    ORDER BY MAX(created_at) DESC;
    SELECT oi.product_id, SUM(oi.quantity) AS quantity,
      MAX(COALESCE(o.payment_status_updated_at, o.created_at)) AS paid_at
    FROM dbo.orders o
    INNER JOIN dbo.order_items oi ON oi.order_id = o.order_id
    WHERE @userId IS NOT NULL AND o.user_id = @userId
      AND o.payment_status = 'paid' AND o.order_status <> 'cancelled'
      AND o.created_at >= DATEADD(DAY, -365, SYSUTCDATETIME())
    GROUP BY oi.product_id;
    -- Dữ liệu nghiệp vụ sẵn có của chính tài khoản (chỉ khi là customer đăng nhập).
    SELECT product_id, view_count, last_viewed_at FROM dbo.product_views WHERE @userId IS NOT NULL AND user_id = @userId;
    SELECT product_id, SUM(quantity) AS quantity, MAX(updated_at) AS updated_at FROM dbo.cart_items
    WHERE @userId IS NOT NULL AND user_id = @userId GROUP BY product_id;
    SELECT product_id, created_at FROM dbo.wishlist_items WHERE @userId IS NOT NULL AND user_id = @userId;`);
  const [events = [], searches = [], purchases = [], productViews = [], cartItems = [], wishlistItems = []] = result.recordsets;
  const pick = type => events.filter(row => row.event_type === type)
    .map(row => ({ productId: row.product_id, count: row.event_count, lastAt: row.last_at }));
  return {
    events: { views: pick('view'), carts: pick('cart_add'), wishlists: pick('wishlist_add') },
    searches: searches.map(row => ({ query: row.search_term, at: row.last_at })),
    purchases: purchases.map(row => ({ productId: row.product_id, quantity: row.quantity, paidAt: row.paid_at })),
    stored: {
      views: productViews.map(row => ({ productId: row.product_id, count: row.view_count, lastAt: row.last_viewed_at })),
      carts: cartItems.map(row => ({ productId: row.product_id, count: row.quantity, lastAt: row.updated_at })),
      wishlists: wishlistItems.map(row => ({ productId: row.product_id, count: 1, lastAt: row.created_at })),
    },
  };
}

// Sản phẩm đủ điều kiện đề xuất: đang bán, chưa bị Admin gỡ, danh mục đang hoạt động; kèm đặc trưng thành phần.
async function loadProductFeatures() {
  const request = await db.createRequest();
  const result = await request.query(`
    SELECT p.product_id, p.base_price,
      CAST(MAX(CAST(c.has_qr AS INT)) AS BIT) AS has_qr,
      MIN(c.min_photos) AS min_photos, MAX(c.max_photos) AS max_photos,
      STRING_AGG(c.layout, ',') AS layouts
    FROM dbo.products p
    INNER JOIN dbo.product_categories pc ON pc.category_code = p.category_code AND pc.is_active = 1
    LEFT JOIN dbo.product_components c ON c.product_id = p.product_id
    WHERE p.is_active = 1 AND p.admin_removed_at IS NULL
    GROUP BY p.product_id, p.base_price;`);
  return new Map(result.recordset.map(row => [row.product_id, {
    basePrice: Number(row.base_price),
    hasQr: row.has_qr === true,
    minPhotos: row.min_photos ?? null,
    maxPhotos: row.max_photos ?? null,
    layouts: row.layouts ? [...new Set(String(row.layouts).split(','))] : [],
  }]));
}

// Số liệu chung (không định danh, chỉ số đếm): bán chạy 90 ngày, lượt xem 30 ngày,
// cặp sản phẩm cùng khách đã mua 365 ngày (đủ ngưỡng khách độc lập), quan hệ sản phẩm do Admin/seed khai báo.
async function loadGlobalStats() {
  const request = await db.createRequest();
  request.input('minBuyers', db.sql.Int, MIN_CO_PURCHASE_BUYERS);
  const result = await request.query(`
    SELECT oi.product_id, SUM(oi.quantity) AS quantity
    FROM dbo.orders o INNER JOIN dbo.order_items oi ON oi.order_id = o.order_id
    WHERE o.payment_status = 'paid' AND o.order_status <> 'cancelled'
      AND o.created_at >= DATEADD(DAY, -90, SYSUTCDATETIME())
    GROUP BY oi.product_id;
    SELECT product_id, COUNT(*) AS views
    FROM dbo.recommendation_events
    WHERE event_type = 'view' AND created_at >= DATEADD(DAY, -30, SYSUTCDATETIME())
    GROUP BY product_id;
    WITH bought AS (
      SELECT DISTINCT o.user_id, oi.product_id
      FROM dbo.orders o INNER JOIN dbo.order_items oi ON oi.order_id = o.order_id
      WHERE o.payment_status = 'paid' AND o.order_status <> 'cancelled'
        AND o.created_at >= DATEADD(DAY, -365, SYSUTCDATETIME())
    )
    SELECT a.product_id AS a, b.product_id AS b, COUNT(*) AS pair_count
    FROM bought a INNER JOIN bought b ON a.user_id = b.user_id AND a.product_id < b.product_id
    GROUP BY a.product_id, b.product_id
    HAVING COUNT(*) >= @minBuyers;
    SELECT product_id, related_product_id, relation_type, sort_no FROM dbo.product_relations;`);
  const [sold = [], viewed = [], pairs = [], relations = []] = result.recordsets;
  return {
    popularity: Object.fromEntries(sold.map(row => [row.product_id, Number(row.quantity)])),
    viewCounts: Object.fromEntries(viewed.map(row => [row.product_id, Number(row.views)])),
    coPurchase: pairs.map(row => ({ a: row.a, b: row.b, count: Number(row.pair_count) })),
    relations: relations.map(row => ({ productId: row.product_id, relatedProductId: row.related_product_id, relationType: row.relation_type, sortNo: row.sort_no })),
  };
}

module.exports = { insertEvent, loadSignals, loadProductFeatures, loadGlobalStats, LOOKBACK_DAYS, DEDUPE_MINUTES, MIN_CO_PURCHASE_BUYERS };
