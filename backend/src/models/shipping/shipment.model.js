const db = require("../payments/db-session.model");
// Vũ Huy: truy vấn tham số hóa shipments, shipment_status_history, delivery_attempts. Không nhận req/res.

const SHIPMENT_COLUMNS = `shipment_id, order_id, status, carrier, tracking_code, shipped_at, delivered_at,
  attempt_count, updated_by, updated_at`;

async function findShipment({ orderId, lock = false }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("orderId", db.sql.Int, orderId);
  const hint = lock ? "WITH (UPDLOCK, HOLDLOCK)" : "";
  const result = await request.query(`SELECT ${SHIPMENT_COLUMNS} FROM shipments ${hint} WHERE order_id = @orderId`);
  return result.recordset[0] || null;
}

// Một đơn demo có một lô vận chuyển: không tạo trùng (cần UNIQUE(order_id) ở schema).
async function insertShipment({ orderId, actorUserId }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("orderId", db.sql.Int, orderId);
  request.input("actor", db.sql.Int, actorUserId ?? null);
  const result = await request.query(`
    INSERT INTO shipments (order_id, status, carrier, tracking_code, attempt_count, updated_by, updated_at)
    OUTPUT INSERTED.shipment_id, INSERTED.order_id, INSERTED.status, INSERTED.carrier, INSERTED.tracking_code,
           INSERTED.shipped_at, INSERTED.delivered_at, INSERTED.attempt_count, INSERTED.updated_by, INSERTED.updated_at
    SELECT @orderId, 'not_ready', NULL, NULL, 0, @actor, SYSUTCDATETIME()
    WHERE NOT EXISTS (SELECT 1 FROM shipments WITH (UPDLOCK, HOLDLOCK) WHERE order_id = @orderId)`);
  return result.recordset[0] || null;
}

// Cập nhật có điều kiện trạng thái hiện tại (fromStatus) để chống ghi đè đồng thời.
async function saveShipment(data, transaction) {
  const request = await db.createRequest(transaction);
  request.input("shipmentId", db.sql.Int, data.shipmentId);
  request.input("fromStatus", db.sql.VarChar(30), data.fromStatus);
  request.input("toStatus", db.sql.VarChar(30), data.toStatus);
  request.input("carrier", db.sql.NVarChar(50), data.carrier ?? null);
  request.input("trackingCode", db.sql.VarChar(50), data.trackingCode ?? null);
  request.input("shippedAt", db.sql.DateTime2, data.shippedAt ?? null);
  request.input("deliveredAt", db.sql.DateTime2, data.deliveredAt ?? null);
  request.input("attemptCount", db.sql.Int, data.attemptCount);
  request.input("actor", db.sql.Int, data.actorUserId);
  const result = await request.query(`
    UPDATE shipments
    SET status = @toStatus, carrier = @carrier, tracking_code = @trackingCode, shipped_at = @shippedAt,
        delivered_at = @deliveredAt, attempt_count = @attemptCount, updated_by = @actor, updated_at = SYSUTCDATETIME()
    OUTPUT INSERTED.shipment_id, INSERTED.order_id, INSERTED.status, INSERTED.carrier, INSERTED.tracking_code,
           INSERTED.shipped_at, INSERTED.delivered_at, INSERTED.attempt_count, INSERTED.updated_by, INSERTED.updated_at
    WHERE shipment_id = @shipmentId AND status = @fromStatus`);
  return result.recordset[0] || null;
}

async function insertStatusHistory({ shipmentId, fromStatus, toStatus, actorUserId, reason }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("shipmentId", db.sql.Int, shipmentId);
  request.input("fromStatus", db.sql.VarChar(30), fromStatus ?? null);
  request.input("toStatus", db.sql.VarChar(30), toStatus);
  request.input("actor", db.sql.Int, actorUserId ?? null);
  request.input("reason", db.sql.NVarChar(255), reason ?? null);
  await request.query(`
    INSERT INTO shipment_status_history (shipment_id, from_status, to_status, actor_user_id, reason, created_at)
    VALUES (@shipmentId, @fromStatus, @toStatus, @actor, @reason, SYSUTCDATETIME())`);
}

async function insertDeliveryAttempt(data, transaction) {
  const request = await db.createRequest(transaction);
  request.input("shipmentId", db.sql.Int, data.shipmentId);
  request.input("attemptNo", db.sql.Int, data.attemptNo);
  request.input("attemptedAt", db.sql.DateTime2, data.attemptedAt);
  request.input("failureReason", db.sql.NVarChar(255), data.failureReason);
  request.input("nextAction", db.sql.NVarChar(255), data.nextAction);
  request.input("recordedBy", db.sql.Int, data.recordedBy);
  await request.query(`
    INSERT INTO delivery_attempts (shipment_id, attempt_no, attempted_at, failure_reason, next_action, recorded_by)
    VALUES (@shipmentId, @attemptNo, @attemptedAt, @failureReason, @nextAction, @recordedBy)`);
}

async function listShipmentHistory({ shipmentId }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("shipmentId", db.sql.Int, shipmentId);
  const history = await request.query(`
    SELECT history_id, from_status, to_status, actor_user_id, reason, created_at
    FROM shipment_status_history WHERE shipment_id = @shipmentId ORDER BY created_at, history_id`);
  const attemptsRequest = await db.createRequest(transaction);
  attemptsRequest.input("shipmentId", db.sql.Int, shipmentId);
  const attempts = await attemptsRequest.query(`
    SELECT attempt_no, attempted_at, failure_reason, next_action, recorded_by
    FROM delivery_attempts WHERE shipment_id = @shipmentId ORDER BY attempt_no`);
  return { history: history.recordset, deliveryAttempts: attempts.recordset };
}

module.exports = {
  findShipment,
  insertShipment,
  saveShipment,
  insertStatusHistory,
  insertDeliveryAttempt,
  listShipmentHistory,
};
