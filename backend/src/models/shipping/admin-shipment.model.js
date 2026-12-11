const db = require("../payments/db-session.model");
// Vũ Huy: truy vấn chỉ đọc cho danh sách màn Admin Vận chuyển.

function bindFilters(request, filters) {
  const where = ["1 = 1"];
  if (filters.status) {
    request.input("status", db.sql.VarChar(30), filters.status);
    where.push("s.status = @status");
  }
  if (filters.search) {
    request.input("search", db.sql.VarChar(64), filters.search);
    where.push("(o.order_code = @search OR s.tracking_code = @search OR o.recipient_phone = @search)");
  }
  return where.join(" AND ");
}

async function listShipments(filters, transaction) {
  const countRequest = await db.createRequest(transaction);
  const countWhere = bindFilters(countRequest, filters);
  const count = await countRequest.query(`
    SELECT COUNT(*) AS total FROM shipments s JOIN orders o ON o.order_id = s.order_id WHERE ${countWhere}`);

  const request = await db.createRequest(transaction);
  const where = bindFilters(request, filters);
  request.input("offset", db.sql.Int, (filters.page - 1) * filters.pageSize);
  request.input("pageSize", db.sql.Int, filters.pageSize);
  const result = await request.query(`
    SELECT s.shipment_id, s.order_id, o.order_code, o.recipient_name, o.province, o.shipping_zone, o.shipping_fee,
           o.order_status, o.payment_method, o.payment_status, s.status, s.carrier, s.tracking_code, s.shipped_at, s.delivered_at,
           s.attempt_count, s.updated_at
    FROM shipments s JOIN orders o ON o.order_id = s.order_id
    WHERE ${where}
    ORDER BY s.updated_at DESC, s.shipment_id DESC
    OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY`);
  return { total: count.recordset[0]?.total ?? 0, items: result.recordset };
}

module.exports = { listShipments };
