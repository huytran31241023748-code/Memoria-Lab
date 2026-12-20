const { getPool, sql } = require('../../config/database');

// Tìm phiên bản khách đã mua theo từng dòng đơn, kể cả từng thành phần của sản phẩm bộ.
async function listAccountDesigns(userId) {
  const pool = await getPool();
  // paid_versions giữ phiên bản đã thanh toán. cards bổ sung bản mới nhất nếu chưa trùng phiên bản đã mua.
  const result = await pool.request().input('user_id', sql.Int, userId).query(`
    WITH paid_versions AS (
      SELECT i.order_item_id, i.product_id, i.product_name_snapshot AS product_name,
             o.order_id, o.order_code, o.created_at AS ordered_at,
             o.payment_status_updated_at AS paid_at, ref.design_id, ref.version_id, ref.component_no,
             CONVERT(bit, CASE WHEN i.product_id = 7 AND o.order_status <> 'cancelled'
               AND m.memory_id IS NOT NULL AND (m.locked_reason IS NULL OR m.locked_reason = 'owner')
               AND (m.expires_at IS NULL OR m.expires_at > SYSUTCDATETIME()) THEN 1 ELSE 0 END) AS memory_eligible,
             CONVERT(bit, CASE WHEN m.share_status = 'active' THEN 1 ELSE 0 END) AS memory_active
      FROM dbo.orders o
      JOIN dbo.order_items i ON i.order_id = o.order_id
      CROSS APPLY (
        SELECT i.design_id, i.version_id, CAST(NULL AS tinyint) AS component_no
        WHERE i.design_id IS NOT NULL AND i.version_id IS NOT NULL
        UNION ALL
        SELECT c.design_id, c.version_id, c.component_no
        FROM dbo.order_item_components c WHERE c.order_item_id = i.order_item_id
      ) ref
      LEFT JOIN dbo.memories m ON m.memory_id = i.memory_id AND m.owner_user_id = o.user_id
        AND m.design_id = ref.design_id
      WHERE o.user_id = @user_id AND o.payment_status = 'paid'
    ), cards AS (
      SELECT p.* FROM paid_versions p
      JOIN dbo.designs d ON d.design_id = p.design_id AND d.user_id = @user_id
      UNION ALL
      SELECT NULL, d.product_id, p.name, NULL, NULL, NULL, NULL,
             d.design_id, latest.version_id, NULL, CAST(0 AS bit), CAST(0 AS bit)
      FROM dbo.designs d
      JOIN dbo.products p ON p.product_id = d.product_id
      CROSS APPLY (
        SELECT TOP (1) version_id FROM dbo.design_versions
        WHERE design_id = d.design_id ORDER BY version_no DESC
      ) latest
      WHERE d.user_id = @user_id AND NOT EXISTS (
        SELECT 1 FROM paid_versions p WHERE p.design_id = d.design_id AND p.version_id = latest.version_id
      )
    )
    SELECT c.*, v.physical_size, v.created_at AS updated_at,
           CONVERT(bit, CASE WHEN preview.file_id IS NOT NULL THEN 1 ELSE 0 END) AS preview_ready,
           CONVERT(bit, CASE WHEN print_file.file_id IS NOT NULL THEN 1 ELSE 0 END) AS print_ready
    FROM cards c
    JOIN dbo.design_versions v ON v.design_id = c.design_id AND v.version_id = c.version_id
    LEFT JOIN dbo.files preview ON preview.file_id = v.preview_file_id AND preview.user_id = @user_id
      AND preview.purpose = 'preview' AND preview.status = 'ready' AND preview.deleted_at IS NULL
      AND preview.mime_type = 'image/png' AND preview.width > 0 AND preview.height > 0
    LEFT JOIN dbo.files print_file ON print_file.file_id = v.print_file_id AND print_file.user_id = @user_id
      AND print_file.purpose = 'print' AND print_file.status = 'ready' AND print_file.deleted_at IS NULL
      AND print_file.mime_type = 'image/png' AND print_file.width > 0 AND print_file.height > 0
    ORDER BY COALESCE(c.paid_at, c.ordered_at, v.created_at) DESC, c.order_item_id DESC, c.design_id DESC;
  `);
  return result.recordset;
// Giữ riêng hai cờ sẵn sàng của ảnh xem trước và bản in để giao diện chỉ mở thao tác có tệp hợp lệ.
}

module.exports = { listAccountDesigns };
