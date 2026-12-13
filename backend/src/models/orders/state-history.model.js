const db = require("../payments/db-session.model");
// Quyên: lịch sử trạng thái đơn (order_status_history). Không nhận req/res.

const sql = db.sql;

async function insertOrderStateEvent(data, transaction) {
  const request = await db.createRequest(transaction);
  request.input("orderId", sql.Int, data.orderId);
  request.input("orderItemId", sql.Int, data.orderItemId ?? null);
  request.input("fromStatus", sql.VarChar(32), data.fromStatus ?? null);
  request.input("toStatus", sql.VarChar(32), data.toStatus);
  request.input("actorType", sql.VarChar(16), data.actorType);
  request.input("actorUserId", sql.Int, data.actorUserId ?? null);
  request.input("reason", sql.NVarChar(1000), data.reason ?? null);
  const result = await request.query(`
    INSERT INTO order_status_history (order_id, order_item_id, from_status, to_status, actor_type, actor_user_id, reason, created_at)
    OUTPUT INSERTED.history_id
    VALUES (@orderId, @orderItemId, @fromStatus, @toStatus, @actorType, @actorUserId, @reason, SYSUTCDATETIME())`);
  return result.recordset?.[0]?.history_id;
}

async function findOrderHistory({ orderId }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("orderId", sql.Int, orderId);
  const result = await request.query(`
    SELECT history_id, order_item_id, from_status, to_status, actor_type, reason, created_at
    FROM order_status_history WHERE order_id = @orderId ORDER BY created_at, history_id`);
  return result.recordset;
}

async function findLatestCancelRequestEvent({ orderId }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("orderId", sql.Int, orderId);
  const result = await request.query(`
    SELECT TOP (1) history_id, to_status
    FROM dbo.order_status_history
    WHERE order_id = @orderId AND to_status IN ('cancel_requested', 'cancel_rejected')
    ORDER BY history_id DESC`);
  return result.recordset[0];
}

module.exports = { insertOrderStateEvent, findOrderHistory, findLatestCancelRequestEvent };
