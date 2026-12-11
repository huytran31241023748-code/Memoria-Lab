const db = require("./db-session.model");
// Vũ Huy: truy vấn chỉ đọc cho màn Admin Thanh toán. Không ghi dữ liệu.
// Chỉ đơn VNPay; COD đã bỏ khỏi luồng mới nên không hiển thị.

// Điều kiện lọc dùng chung cho đếm và danh sách. Mọi giá trị đều qua tham số.
function bindFilters(request, filters) {
  const where = ["o.payment_method = 'VNPAY'"];
  if (filters.paymentStatus) {
    request.input("paymentStatus", db.sql.VarChar(24), filters.paymentStatus);
    where.push("o.payment_status = @paymentStatus");
  }
  if (filters.attemptStatus) {
    request.input("attemptStatus", db.sql.VarChar(20), filters.attemptStatus);
    where.push("la.status = @attemptStatus");
  }
  if (filters.search) {
    request.input("search", db.sql.VarChar(64), filters.search);
    where.push(`(o.order_code = @search OR o.recipient_phone = @search
      OR EXISTS (SELECT 1 FROM payment_attempts s WHERE s.order_id = o.order_id AND s.txn_ref = @search))`);
  }
  return where.join(" AND ");
}

// Lần thử mới nhất của mỗi đơn (theo attempt_no).
const LATEST_ATTEMPT = `OUTER APPLY (
    SELECT TOP 1 a.attempt_id, a.attempt_no, a.txn_ref, a.status, a.amount, a.created_at, a.responded_at,
           a.response_code, a.reconciliation_status
    FROM payment_attempts a WHERE a.order_id = o.order_id ORDER BY a.attempt_no DESC) la`;

async function listPaymentOrders(filters, transaction) {
  const countRequest = await db.createRequest(transaction);
  const countWhere = bindFilters(countRequest, filters);
  const count = await countRequest.query(`SELECT COUNT(*) AS total FROM orders o ${LATEST_ATTEMPT} WHERE ${countWhere}`);

  const request = await db.createRequest(transaction);
  const where = bindFilters(request, filters);
  request.input("offset", db.sql.Int, (filters.page - 1) * filters.pageSize);
  request.input("pageSize", db.sql.Int, filters.pageSize);
  const result = await request.query(`
    SELECT o.order_id, o.order_code, o.recipient_name, o.grand_total, o.payment_status, o.order_status,
           o.payment_due_at, o.created_at,
           (SELECT COUNT(*) FROM payment_attempts c WHERE c.order_id = o.order_id) AS attempt_count,
           la.txn_ref AS latest_txn_ref, la.status AS latest_attempt_status, la.created_at AS latest_attempt_at,
           la.responded_at AS latest_responded_at, la.reconciliation_status AS latest_reconciliation_status
    FROM orders o ${LATEST_ATTEMPT}
    WHERE ${where}
    ORDER BY o.created_at DESC, o.order_id DESC
    OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY`);
  return { total: count.recordset[0]?.total ?? 0, items: result.recordset };
}

async function findPaymentOrder({ orderId }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("orderId", db.sql.Int, orderId);
  const result = await request.query(`
    SELECT order_id, order_code, user_id, recipient_name, payment_method, payment_status, payment_status_updated_at,
           order_status, payment_due_at, subtotal, discount_total, shipping_fee, grand_total, created_at
    FROM orders WHERE order_id = @orderId`);
  return result.recordset[0] || null;
}

async function listOrderAttempts({ orderId }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("orderId", db.sql.Int, orderId);
  const result = await request.query(`
    SELECT attempt_id, attempt_no, environment, txn_ref, amount, currency, status, created_at, expires_at,
           responded_at, gateway_txn_no, bank_code, response_code, transaction_status, response_message,
           signature_valid, amount_matched, reconciliation_status, reconciliation_note, reconciled_at
    FROM payment_attempts WHERE order_id = @orderId ORDER BY attempt_no`);
  return result.recordset;
}

// Nhật ký nhận IPN/Return của các lần thử. Không đọc raw_params (có chữ ký và dữ liệu thô của cổng).
async function listOrderEvents({ orderId }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("orderId", db.sql.Int, orderId);
  const result = await request.query(`
    SELECT e.event_id, a.txn_ref, e.source, e.received_at, e.signature_valid, e.processing_result, e.note
    FROM payment_events e JOIN payment_attempts a ON a.attempt_id = e.attempt_id
    WHERE a.order_id = @orderId ORDER BY e.received_at, e.event_id`);
  return result.recordset;
}

module.exports = { listPaymentOrders, findPaymentOrder, listOrderAttempts, listOrderEvents };
