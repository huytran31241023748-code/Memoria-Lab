const db = require('../payments/db-session.model');

// Dùng ID của phiên bản khách đã đặt để tránh lấy nhầm bản mới nhất hoặc danh mục hiện tại.
// Generate both SP8 slots so an absent component is visible as a locked job.
const purchased = hasOrderPrint => `WITH purchased AS (
 SELECT i.order_id,i.order_item_id,i.product_id,i.product_name_snapshot,i.spec_snapshot,i.memory_id,
   i.design_id,i.version_id,i.combo_group_id,
   ${hasOrderPrint ? 'i.print_file_id' : 'CAST(NULL AS INT)'} order_print_file_id,
   ${hasOrderPrint ? 'i.print_file_status' : 'CAST(NULL AS VARCHAR(16))'} order_print_status,
   CAST(NULL AS TINYINT) component_no
 FROM dbo.order_items i WHERE i.product_id<>8
 UNION ALL
 SELECT i.order_id,i.order_item_id,i.product_id,i.product_name_snapshot,i.spec_snapshot,i.memory_id,
   c.design_id,c.version_id,i.combo_group_id,CAST(NULL AS INT) order_print_file_id,
   CAST(NULL AS VARCHAR(16)) order_print_status,k.component_no
 FROM dbo.order_items i CROSS JOIN (VALUES(CAST(1 AS TINYINT)),(CAST(2 AS TINYINT))) k(component_no)
 LEFT JOIN dbo.order_item_components c ON c.order_item_id=i.order_item_id AND c.component_no=k.component_no
 WHERE i.product_id=8
), jobs AS (
 SELECT p.*,o.order_code,o.user_id,o.payment_status,o.order_status,o.updated_at,
   v.version_no,v.physical_size,
   CAST(CASE WHEN v.version_id IS NOT NULL THEN 1 ELSE 0 END AS BIT) snapshot_valid,
   CAST(CASE WHEN m.memory_id IS NOT NULL AND NOT EXISTS (
     SELECT 1 FROM dbo.order_items duplicate WHERE duplicate.memory_id=m.memory_id
       AND duplicate.order_item_id<>p.order_item_id) THEN 1 ELSE 0 END AS BIT) qr_linked,
   CASE WHEN p.product_id=7 THEN p.order_print_file_id ELSE v.print_file_id END print_file_id,
   v.print_file_id design_print_file_id,v.preview_file_id,
   pf.user_id print_user_id,pf.purpose print_purpose,pf.status print_status,pf.mime_type print_mime_type,
   pf.size_bytes print_size_bytes,pf.width print_width,pf.height print_height,pf.deleted_at print_deleted_at,pf.storage_key print_storage_key,
   vf.user_id preview_user_id,vf.purpose preview_purpose,vf.status preview_status,vf.mime_type preview_mime_type,
   vf.size_bytes preview_size_bytes,vf.width preview_width,vf.height preview_height,vf.deleted_at preview_deleted_at,vf.storage_key preview_storage_key
 FROM purchased p JOIN dbo.orders o ON o.order_id=p.order_id
 LEFT JOIN dbo.designs d ON d.design_id=p.design_id AND d.user_id=o.user_id AND d.product_id=p.product_id
   AND (p.product_id<>8 OR d.combo_group_id=p.combo_group_id)
 LEFT JOIN dbo.design_versions v ON v.design_id=d.design_id AND v.version_id=p.version_id
 LEFT JOIN dbo.files pf ON pf.file_id=CASE WHEN p.product_id=7 THEN p.order_print_file_id ELSE v.print_file_id END
 LEFT JOIN dbo.files vf ON vf.file_id=v.preview_file_id
 LEFT JOIN dbo.memories m ON m.memory_id=p.memory_id AND m.design_id=p.design_id AND m.owner_user_id=o.user_id
)`;

async function purchasedQuery(request) {
  // Cho phép khu vực sản xuất hoạt động cả khi cơ sở dữ liệu chưa có các migration của PR49.
  // Chỉ tham chiếu cột tùy chọn trong truy vấn khi cơ sở dữ liệu xác nhận cả hai cột đã tồn tại.
  const { recordset } = await request.query(`SELECT CAST(CASE WHEN
    COL_LENGTH(N'dbo.order_items',N'print_file_id') IS NOT NULL AND
    COL_LENGTH(N'dbo.order_items',N'print_file_status') IS NOT NULL
    THEN 1 ELSE 0 END AS BIT) has_order_print_columns;`);
  return purchased(Boolean(recordset[0]?.has_order_print_columns));
}

async function listPrintJobs({ q = '' }, transaction) {
  const request = await db.createRequest(transaction);
  request.input('q', db.sql.NVarChar(200), q);
  const query = await purchasedQuery(request);
  const { recordset } = await request.query(`${query}
    SELECT * FROM jobs WHERE @q=N'' OR CHARINDEX(@q COLLATE Latin1_General_100_CI_AI,
      CONCAT(order_code,' DES-',design_id,' ',product_name_snapshot,' ',order_item_id) COLLATE Latin1_General_100_CI_AI)>0
    ORDER BY updated_at DESC,order_id DESC,order_item_id,component_no;`);
  return recordset;
}
async function findApprovedPrint({ orderId, itemId, componentNo }, transaction) {
  const request = await db.createRequest(transaction);
  request.input('order', db.sql.Int, orderId).input('item', db.sql.Int, itemId).input('component', db.sql.TinyInt, componentNo);
  const query = await purchasedQuery(request);
  const { recordset } = await request.query(`${query} SELECT * FROM jobs
    WHERE order_id=@order AND order_item_id=@item
      AND ((component_no IS NULL AND @component IS NULL) OR component_no=@component);`);
  return recordset[0] || null;
}
async function findOrderHistory({ orderId, itemId }, transaction) {
  const request = await db.createRequest(transaction);
  request.input('order', db.sql.Int, orderId).input('item', db.sql.Int, itemId);
  const { recordset } = await request.query(`SELECT from_status,to_status,reason,created_at
    FROM dbo.order_status_history WHERE order_id=@order AND (order_item_id IS NULL OR order_item_id=@item)
    ORDER BY created_at,history_id;`);
  return recordset;
}
module.exports = { findApprovedPrint, listPrintJobs, findOrderHistory };
