// Ví mã giảm giá ở giỏ: đọc các voucher đang chạy và các voucher vừa hết hạn trong 30 ngày cho một khách.
// Chỉ SELECT, tham số hóa @userId. Lượt đã dùng đếm giống phần kiểm tra lượt dùng voucher (reserved + consumed).
const db = require("../payments/db-session.model");

async function findAvailableVouchers(userId, transaction) {
  const request = await db.createRequest(transaction);
  request.input("userId", db.sql.Int, userId);
  const { recordset } = await request.query(`
    DECLARE @now DATETIME2 = SYSUTCDATETIME();
    SELECT CASE WHEN v.end_at <= @now THEN 1 ELSE 0 END AS expired,
           v.voucher_id, v.code, v.type, v.value, v.min_order, v.max_discount, v.scope,
           v.start_at, v.end_at, v.usage_limit, v.per_user_limit,
           ISNULL(used.total_used, 0) AS total_used,
           ISNULL(used.user_used, 0) AS user_used,
           products.product_ids
    FROM dbo.vouchers AS v
    OUTER APPLY (
      SELECT COUNT_BIG(*) AS total_used,
             COUNT_BIG(CASE WHEN r.user_id = @userId THEN 1 END) AS user_used
      FROM dbo.voucher_redemptions AS r
      WHERE r.voucher_id = v.voucher_id AND r.state IN ('reserved', 'consumed')
    ) AS used
    OUTER APPLY (
      SELECT STRING_AGG(CAST(vp.product_id AS VARCHAR(12)), ',') AS product_ids
      FROM dbo.voucher_products AS vp
      WHERE vp.voucher_id = v.voucher_id
    ) AS products
    WHERE v.status = 'active' AND v.start_at <= @now AND v.end_at > DATEADD(DAY, -30, @now)
    ORDER BY v.end_at ASC, v.voucher_id ASC;
  `);
  return recordset;
}

module.exports = { findAvailableVouchers };
