const db = require("./db-session.model");
// Vũ Huy: truy vấn tham số hóa bảng cod_collections. Không nhận req/res.
// Số tiền phải thu KHÔNG lưu ở đây: luôn đọc orders.grand_total.

async function findCodCollection({ orderId, lock = false }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("orderId", db.sql.Int, orderId);
  const hint = lock ? "WITH (UPDLOCK, HOLDLOCK)" : "";
  const result = await request.query(`
    SELECT cod_id, order_id, collection_status, collected_amount, collected_at,
           confirmed_by, confirmed_at, evidence_ref, note
    FROM cod_collections ${hint}
    WHERE order_id = @orderId`);
  return result.recordset[0] || null;
}

// Tạo bản ghi not_collected; không tạo trùng (cần thêm UNIQUE(order_id) ở schema).
async function insertCodCollection({ orderId }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("orderId", db.sql.Int, orderId);
  const result = await request.query(`
    INSERT INTO cod_collections (order_id, collection_status)
    OUTPUT INSERTED.cod_id, INSERTED.order_id, INSERTED.collection_status
    SELECT @orderId, 'not_collected'
    WHERE NOT EXISTS (SELECT 1 FROM cod_collections WITH (UPDLOCK, HOLDLOCK) WHERE order_id = @orderId)`);
  return result.recordset[0] || null;
}

// Ghi kết quả thu: chỉ khi bản ghi còn not_collected (chống xác nhận lặp/đồng thời).
async function recordCodReceipt(data, transaction) {
  const request = await db.createRequest(transaction);
  request.input("orderId", db.sql.Int, data.orderId);
  request.input("status", db.sql.VarChar(20), data.collectionStatus);
  request.input("amount", db.sql.Decimal(19, 0), data.collectedAmount);
  request.input("collectedAt", db.sql.DateTime2, data.collectedAt);
  request.input("confirmedBy", db.sql.Int, data.confirmedBy);
  request.input("evidenceRef", db.sql.NVarChar(255), data.evidenceRef);
  request.input("note", db.sql.NVarChar(500), data.note ?? null);
  const result = await request.query(`
    UPDATE cod_collections
    SET collection_status = @status, collected_amount = @amount, collected_at = @collectedAt,
        confirmed_by = @confirmedBy, confirmed_at = SYSUTCDATETIME(),
        evidence_ref = @evidenceRef, note = @note
    OUTPUT INSERTED.cod_id, INSERTED.order_id, INSERTED.collection_status, INSERTED.collected_amount,
           INSERTED.collected_at, INSERTED.confirmed_by, INSERTED.confirmed_at, INSERTED.evidence_ref, INSERTED.note
    WHERE order_id = @orderId AND collection_status = 'not_collected'`);
  return result.recordset[0] || null;
}

module.exports = { findCodCollection, insertCodCollection, recordCodReceipt };
