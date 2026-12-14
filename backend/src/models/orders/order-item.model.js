const db = require("../payments/db-session.model");
// Quyên: truy vấn tham số hóa trên order_items / order_item_components. Không nhận req/res.
// Dòng đơn lưu bản chụp (tên, thông số, lựa chọn, giá) tại lúc đặt, không đọc lại từ bảng sản phẩm.

const sql = db.sql;

async function insertOrderItem(data, transaction) {
  const request = await db.createRequest(transaction);
  request.input("orderId", sql.Int, data.orderId);
  request.input("productId", sql.Int, data.productId);
  request.input("productName", sql.NVarChar(200), data.productNameSnapshot);
  request.input("specSnapshot", sql.NVarChar(sql.MAX), data.specSnapshot);
  request.input("optionsSnapshot", sql.NVarChar(sql.MAX), data.optionsSnapshot);
  request.input("unitPrice", sql.Decimal(19, 0), data.unitPrice);
  request.input("additionalCopyUnitPrice", sql.Decimal(19, 0), data.additionalCopyUnitPrice ?? null);
  request.input("surcharge", sql.Decimal(19, 0), data.surchargePerUnit);
  request.input("quantity", sql.Int, data.quantity);
  request.input("lineTotal", sql.Decimal(19, 0), data.lineTotal);
  request.input("designId", sql.Int, data.designId);
  request.input("versionId", sql.Int, data.versionId);
  request.input("comboGroupId", sql.Int, data.comboGroupId);
  request.input("memoryId", sql.Int, data.memoryId);
  request.input("personalNote", sql.NVarChar(1000), data.personalNote);
  request.input("designStatus", sql.VarChar(24), data.designStatus);
  request.input("printFileStatus", sql.VarChar(16), data.productId === 7 ? "pending" : null);
  const result = await request.query(`
    INSERT INTO order_items (order_id, product_id, product_name_snapshot, spec_snapshot, options_snapshot, unit_price,
      additional_copy_unit_price, surcharge_per_unit, quantity, line_total, design_id, version_id, combo_group_id, memory_id, personal_note, design_status, print_file_status)
    OUTPUT INSERTED.order_item_id
    VALUES (@orderId, @productId, @productName, @specSnapshot, @optionsSnapshot, @unitPrice,
      @additionalCopyUnitPrice, @surcharge, @quantity, @lineTotal, @designId, @versionId, @comboGroupId, @memoryId, @personalNote, @designStatus, @printFileStatus)`);
  return result.recordset[0];
}

async function insertOrderItemComponent(data, transaction) {
  const request = await db.createRequest(transaction);
  request.input("orderItemId", sql.Int, data.orderItemId);
  request.input("componentNo", sql.TinyInt, data.componentNo);
  request.input("designId", sql.Int, data.designId);
  request.input("versionId", sql.Int, data.versionId);
  request.input("designStatus", sql.VarChar(24), data.designStatus);
  await request.query(`
    INSERT INTO order_item_components (order_item_id, component_no, design_id, version_id, design_status)
    VALUES (@orderItemId, @componentNo, @designId, @versionId, @designStatus)`);
}

async function findItemsOfOrder({ orderId }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("orderId", sql.Int, orderId);
  const result = await request.query(`
    SELECT i.order_item_id, i.product_id, i.product_name_snapshot, i.spec_snapshot, i.options_snapshot, i.unit_price,
           i.additional_copy_unit_price, i.surcharge_per_unit, i.quantity, i.line_total, i.design_id, i.version_id, i.combo_group_id, i.memory_id,
           i.personal_note, i.design_status, i.admin_feedback, v.preview_file_id,
           CASE WHEN i.product_id<>7 THEN NULL
             WHEN i.print_file_status='processing' THEN 'processing'
             WHEN i.print_file_status='failed' THEN 'failed'
             WHEN pf.status='unavailable' THEN 'unavailable'
             WHEN i.print_file_status='ready' AND pf.status='ready' THEN 'ready'
             ELSE 'pending' END AS print_file_status
    FROM order_items i
    LEFT JOIN design_versions v ON v.design_id = i.design_id AND v.version_id = i.version_id
    LEFT JOIN orders o ON o.order_id=i.order_id
    LEFT JOIN files pf ON pf.file_id=i.print_file_id AND pf.user_id=o.user_id
      AND pf.purpose='print' AND pf.deleted_at IS NULL AND pf.mime_type='image/png' AND pf.size_bytes > 0
      AND pf.storage_key LIKE CONCAT('print/order-items/', i.order_item_id, '/%.png')
      AND (v.print_file_id IS NULL OR pf.file_id <> v.print_file_id)
    WHERE i.order_id = @orderId
    ORDER BY i.order_item_id`);
  return result.recordset;
}

async function findComponentsOfOrder({ orderId }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("orderId", sql.Int, orderId);
  const result = await request.query(`
    SELECT k.order_item_id, k.component_no, k.design_id, k.version_id, k.design_status, k.admin_feedback, v.preview_file_id
    FROM order_item_components k
    JOIN order_items i ON i.order_item_id = k.order_item_id
    JOIN design_versions v ON v.design_id = k.design_id AND v.version_id = k.version_id
    WHERE i.order_id = @orderId
    ORDER BY k.order_item_id, k.component_no`);
  return result.recordset;
}

// Giữ tên hàm của khung cũ: ghi nhiều dòng đơn liên tiếp trong cùng transaction.
async function insertOrderItems({ items }, transaction) {
  const saved = [];
  for (const item of items) saved.push(await insertOrderItem(item, transaction));
  return saved;
}

module.exports = { insertOrderItem, insertOrderItemComponent, insertOrderItems, findItemsOfOrder, findComponentsOfOrder };
