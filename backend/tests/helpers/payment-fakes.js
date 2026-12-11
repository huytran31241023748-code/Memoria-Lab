// Kho dữ liệu giả lập trong bộ nhớ cho test payments/shipping (Vũ Huy).
// Thay các hàm model bằng mock; KHÔNG kết nối SQL Server. Transaction giả có rollback
// bằng cách chụp và khôi phục trạng thái, để kiểm tra lỗi giữa chừng không để lại dữ liệu dở.
const { mock } = require("node:test");
const db = require("../../src/models/payments/db-session.model");
const orderModel = require("../../src/models/payments/order-payment.model");
const codModel = require("../../src/models/payments/cod-collection.model");
const attemptModel = require("../../src/models/payments/attempt.model");
const eventModel = require("../../src/models/payments/event.model");
const shipmentModel = require("../../src/models/shipping/shipment.model");
// Quyên: phần chạy sau khi thanh toán thành công (đơn → Chờ sản xuất, trừ lượt voucher, ghi lịch sử).
const quyenOrderModel = require("../../src/models/orders/order.model");
const quyenHistoryModel = require("../../src/models/orders/state-history.model");
const voucherUsage = require("../../src/services/vouchers/usage.service");

const clone = (value) => structuredClone(value);

function installFakeStore(seed = {}) {
  const state = {
    orders: clone(seed.orders || []),
    cod: [],
    shipments: [],
    history: [],
    deliveryAttempts: [],
    attempts: [],
    events: [],
    orderHistory: [],
    consumedVouchers: [],
  };
  const ids = { cod: 500, shipment: 7000, attempt: 9000 };
  const transactions = [];

  mock.method(db, "runInTransaction", async (transaction, work) => {
    if (transaction) return work(transaction);
    const tx = { fake: true, id: transactions.length + 1 };
    transactions.push(tx);
    const snapshot = clone(state);
    try {
      return await work(tx);
    } catch (error) {
      Object.assign(state, snapshot);
      throw error;
    }
  });

  const order = (id) => state.orders.find((o) => o.order_id === id);
  mock.method(orderModel, "findOrderForPayment", async ({ orderId }) => clone(order(orderId) || null));
  mock.method(orderModel, "updateOrderPaymentStatus", async ({ orderId, fromStatus, toStatus }) => {
    const row = order(orderId);
    if (!row || row.payment_status !== fromStatus) return false;
    row.payment_status = toStatus;
    row.payment_status_updated_at = new Date();
    return true;
  });

  mock.method(quyenOrderModel, "updateOrderStatus", async ({ orderId, fromStatus, toStatus }) => {
    const row = order(orderId);
    if (!row || row.order_status !== fromStatus) return false;
    row.order_status = toStatus;
    return true;
  });
  mock.method(quyenHistoryModel, "insertOrderStateEvent", async (data) => { state.orderHistory.push(clone(data)); });
  mock.method(voucherUsage, "consumeVoucherUsage", async (_tx, { orderId }) => { state.consumedVouchers.push(orderId); });

  mock.method(codModel, "findCodCollection", async ({ orderId }) => clone(state.cod.find((c) => c.order_id === orderId) || null));
  mock.method(codModel, "insertCodCollection", async ({ orderId }) => {
    if (state.cod.some((c) => c.order_id === orderId)) return null;
    const row = { cod_id: ++ids.cod, order_id: orderId, collection_status: "not_collected", collected_amount: null,
      collected_at: null, confirmed_by: null, confirmed_at: null, evidence_ref: null, note: null };
    state.cod.push(row);
    return clone(row);
  });
  mock.method(codModel, "recordCodReceipt", async (data) => {
    const row = state.cod.find((c) => c.order_id === data.orderId && c.collection_status === "not_collected");
    if (!row) return null;
    Object.assign(row, { collection_status: data.collectionStatus, collected_amount: data.collectedAmount,
      collected_at: data.collectedAt, confirmed_by: data.confirmedBy, confirmed_at: new Date(),
      evidence_ref: data.evidenceRef, note: data.note ?? null });
    return clone(row);
  });

  const shipment = (orderId) => state.shipments.find((s) => s.order_id === orderId);
  mock.method(shipmentModel, "findShipment", async ({ orderId }) => clone(shipment(orderId) || null));
  mock.method(shipmentModel, "insertShipment", async ({ orderId, actorUserId }) => {
    if (shipment(orderId)) return null;
    const row = { shipment_id: ++ids.shipment, order_id: orderId, status: "not_ready", carrier: null, tracking_code: null,
      shipped_at: null, delivered_at: null, attempt_count: 0, updated_by: actorUserId ?? null, updated_at: new Date() };
    state.shipments.push(row);
    return clone(row);
  });
  mock.method(shipmentModel, "saveShipment", async (data) => {
    const row = state.shipments.find((s) => s.shipment_id === data.shipmentId && s.status === data.fromStatus);
    if (!row) return null;
    Object.assign(row, { status: data.toStatus, carrier: data.carrier ?? null, tracking_code: data.trackingCode ?? null,
      shipped_at: data.shippedAt ?? null, delivered_at: data.deliveredAt ?? null, attempt_count: data.attemptCount,
      updated_by: data.actorUserId, updated_at: new Date() });
    return clone(row);
  });
  mock.method(shipmentModel, "insertStatusHistory", async (data) => {
    state.history.push({ history_id: state.history.length + 1, shipment_id: data.shipmentId, from_status: data.fromStatus ?? null,
      to_status: data.toStatus, actor_user_id: data.actorUserId ?? null, reason: data.reason ?? null, created_at: new Date() });
  });
  mock.method(shipmentModel, "insertDeliveryAttempt", async (data) => {
    state.deliveryAttempts.push({ shipment_id: data.shipmentId, attempt_no: data.attemptNo, attempted_at: data.attemptedAt,
      failure_reason: data.failureReason, next_action: data.nextAction, recorded_by: data.recordedBy });
  });
  mock.method(shipmentModel, "listShipmentHistory", async ({ shipmentId }) => ({
    history: clone(state.history.filter((h) => h.shipment_id === shipmentId)),
    deliveryAttempts: clone(state.deliveryAttempts.filter((a) => a.shipment_id === shipmentId)),
  }));

  mock.method(attemptModel, "insertPaymentAttempt", async (data) => {
    if (state.attempts.some((a) => a.txn_ref === data.txnRef)) throw new Error("UNIQUE txn_ref");
    const row = { attempt_id: ++ids.attempt, order_id: data.orderId, attempt_no: data.attemptNo, provider: "VNPAY",
      environment: data.environment, txn_ref: data.txnRef, amount: data.amount, currency: "VND", status: "pending",
      created_at: data.createdAt, expires_at: data.expiresAt, responded_at: null, gateway_txn_no: null, bank_code: null,
      response_code: null, transaction_status: null, response_message: null, signature_valid: null, amount_matched: null,
      reconciliation_status: "not_required", reconciliation_note: null };
    state.attempts.push(row);
    return clone(row);
  });
  mock.method(attemptModel, "findPaymentAttempt", async ({ txnRef }) => clone(state.attempts.find((a) => a.txn_ref === txnRef) || null));
  mock.method(attemptModel, "findReusablePendingAttempt", async ({ orderId, now }) => {
    const rows = state.attempts.filter((a) => a.order_id === orderId && a.status === "pending" && a.expires_at > now);
    return clone(rows.sort((a, b) => b.attempt_no - a.attempt_no)[0] || null);
  });
  mock.method(attemptModel, "expireStalePendingAttempts", async ({ orderId, now }) => {
    let count = 0;
    for (const a of state.attempts) {
      if (a.order_id === orderId && a.status === "pending" && a.expires_at <= now) { a.status = "expired"; count++; }
    }
    return count;
  });
  mock.method(attemptModel, "getNextAttemptNo", async ({ orderId }) =>
    state.attempts.filter((a) => a.order_id === orderId).reduce((max, a) => Math.max(max, a.attempt_no), 0) + 1);
  mock.method(attemptModel, "applyAttemptResult", async (data) => {
    const row = state.attempts.find((a) => a.attempt_id === data.attemptId && data.fromStatuses.includes(a.status));
    if (!row) return false;
    Object.assign(row, { status: data.toStatus, responded_at: row.responded_at || new Date(), gateway_txn_no: data.gatewayTxnNo ?? null,
      bank_code: data.bankCode ?? null, response_code: data.responseCode ?? null, transaction_status: data.transactionStatus ?? null,
      response_message: data.responseMessage ?? null, signature_valid: true, amount_matched: data.amountMatched,
      reconciliation_status: data.reconciliationStatus, reconciliation_note: data.reconciliationNote ?? null });
    return true;
  });
  mock.method(eventModel, "recordUniquePaymentEvent", async (data) => {
    state.events.push(clone(data));
  });

  return { state, transactions };
}

module.exports = { installFakeStore };
