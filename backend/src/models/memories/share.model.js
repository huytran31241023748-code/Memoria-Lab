const { getPool, sql } = require("../../config/database");

// Trang công khai phải đang chia sẻ, còn hiệu lực và thuộc đúng một dòng SP7 đã thanh toán, chưa hủy.
async function findSharedContent({ shareCode, fileId }) {
  const pool = await getPool();
  const result = await pool.request()
    .input("shareCode", sql.VarChar(128), shareCode)
    // Ảnh chia sẻ chỉ lấy từ bản sao đã sẵn sàng của chủ trang. Yêu cầu một ảnh cụ thể vẫn xét cùng điều kiện truy cập.
    .input("fileId", sql.Int, fileId ?? null)
    .query(`
      SELECT m.title, m.message, f.file_id, p.sort_no, f.storage_key, f.mime_type
      FROM dbo.memories m
      JOIN dbo.order_items i ON i.memory_id = m.memory_id AND i.design_id = m.design_id AND i.product_id = 7
      JOIN dbo.orders o ON o.order_id = i.order_id AND o.user_id = m.owner_user_id
      LEFT JOIN dbo.memory_photos p ON p.memory_id = m.memory_id
      LEFT JOIN dbo.files f ON f.file_id = p.file_id AND f.user_id = m.owner_user_id
        AND f.purpose = 'share_copy' AND f.status = 'ready' AND f.deleted_at IS NULL
        AND f.mime_type IN ('image/jpeg', 'image/png', 'image/webp')
      WHERE m.public_code = @shareCode AND m.share_status = 'active' AND m.locked_reason IS NULL
        AND m.expires_at > SYSUTCDATETIME() AND o.payment_status = 'paid' AND o.order_status <> 'cancelled'
        AND (@fileId IS NULL OR f.file_id = @fileId)
        AND NOT EXISTS (SELECT 1 FROM dbo.order_items duplicate
                        WHERE duplicate.memory_id = m.memory_id AND duplicate.order_item_id <> i.order_item_id)
      ORDER BY p.sort_no`);
  return result.recordset;
}
module.exports = { findSharedContent };
