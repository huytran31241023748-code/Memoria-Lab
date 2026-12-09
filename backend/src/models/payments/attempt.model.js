const db = require("./db-session.model");
// Vũ Huy: truy vấn tham số hóa bảng payment_attempts. Không nhận req/res.

const ATTEMPT_COLUMNS = `attempt_id, order_id, attempt_no, provider, environment, txn_ref, amount, currency, status,
  created_at, expires_at, responded_at, gateway_txn_no, bank_code, response_code, transaction_status,
  response_message, signature_valid, amount_matched, reconciliation_status, reconciliation_note`;

async function insertPaymentAttempt(data, transaction) {
  const request = await db.createRequest(transaction);
  request.input("orderId", db.sql.Int, data.orderId);
  request.input("attemptNo", db.sql.Int, data.attemptNo);
  request.input("environment", db.sql.VarChar(20), data.environment);
  request.input("txnRef", db.sql.VarChar(100), data.txnRef);
  request.input("amount", db.sql.Decimal(19, 0), data.amount);
  request.input("createdAt", db.sql.DateTime2, data.createdAt);
  request.input("expiresAt", db.sql.DateTime2, data.expiresAt);
  const result = await request.query(`
    INSERT INTO payment_attempts (order_id, attempt_no, provider, environment, txn_ref, amount, currency, status,
                                  created_at, expires_at, reconciliation_status)
    OUTPUT INSERTED.attempt_id, INSERTED.order_id, INSERTED.attempt_no, INSERTED.txn_ref, INSERTED.amount,
           INSERTED.status, INSERTED.created_at, INSERTED.expires_at
    VALUES (@orderId, @attemptNo, 'VNPAY', @environment, @txnRef, @amount, 'VND', 'pending',
            @createdAt, @expiresAt, 'not_required')`);
  return result.recordset[0];
}

async function findPaymentAttempt({ txnRef, lock = false }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("txnRef", db.sql.VarChar(100), txnRef);
  const hint = lock ? "WITH (UPDLOCK, HOLDLOCK)" : "";
  const result = await request.query(`SELECT ${ATTEMPT_COLUMNS} FROM payment_attempts ${hint} WHERE txn_ref = @txnRef`);
  return result.recordset[0] || null;
}

// Lần thử pending còn hạn mới nhất của đơn (để dùng lại URL).
async function findReusablePendingAttempt({ orderId, now }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("orderId", db.sql.Int, orderId);
  request.input("now", db.sql.DateTime2, now);
  const result = await request.query(`
    SELECT TOP (1) ${ATTEMPT_COLUMNS} FROM payment_attempts WITH (UPDLOCK, HOLDLOCK)
    WHERE order_id = @orderId AND status = 'pending' AND expires_at > @now
    ORDER BY attempt_no DESC`);
  return result.recordset[0] || null;
}

// Lần thử pending đã quá hạn URL mà chưa có kết quả hợp lệ -> expired.
async function expireStalePendingAttempts({ orderId, now }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("orderId", db.sql.Int, orderId);
  request.input("now", db.sql.DateTime2, now);
  const result = await request.query(`
    UPDATE payment_attempts SET status = 'expired'
    WHERE order_id = @orderId AND status = 'pending' AND expires_at <= @now`);
  return result.rowsAffected[0];
}

async function getNextAttemptNo({ orderId }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("orderId", db.sql.Int, orderId);
  const result = await request.query(`
    SELECT ISNULL(MAX(attempt_no), 0) + 1 AS next_no FROM payment_attempts WITH (UPDLOCK, HOLDLOCK)
    WHERE order_id = @orderId`);
  return result.recordset[0].next_no;
}

// Ghi kết quả phản hồi cổng vào lần thử, CHỈ khi trạng thái hiện tại thuộc fromStatuses.
// Trả true nếu đúng một dòng được cập nhật (chống xử lý lặp/đồng thời).
async function applyAttemptResult(data, transaction) {
  const request = await db.createRequest(transaction);
  request.input("attemptId", db.sql.Int, data.attemptId);
  request.input("toStatus", db.sql.VarChar(20), data.toStatus);
  request.input("gatewayTxnNo", db.sql.VarChar(50), data.gatewayTxnNo ?? null);
  request.input("bankCode", db.sql.VarChar(20), data.bankCode ?? null);
  request.input("responseCode", db.sql.VarChar(10), data.responseCode ?? null);
  request.input("transactionStatus", db.sql.VarChar(10), data.transactionStatus ?? null);
  request.input("responseMessage", db.sql.NVarChar(255), data.responseMessage ?? null);
  request.input("amountMatched", db.sql.Bit, data.amountMatched);
  request.input("reconciliationStatus", db.sql.VarChar(20), data.reconciliationStatus);
  request.input("reconciliationNote", db.sql.NVarChar(500), data.reconciliationNote ?? null);
  const allowed = data.fromStatuses.map((status, index) => {
    request.input(`from${index}`, db.sql.VarChar(20), status);
    return `@from${index}`;
  });
  const result = await request.query(`
    UPDATE payment_attempts
    SET status = @toStatus, responded_at = ISNULL(responded_at, SYSUTCDATETIME()),
        gateway_txn_no = @gatewayTxnNo, bank_code = @bankCode, response_code = @responseCode,
        transaction_status = @transactionStatus, response_message = @responseMessage,
        signature_valid = 1, amount_matched = @amountMatched,
        reconciliation_status = @reconciliationStatus, reconciliation_note = @reconciliationNote
    WHERE attempt_id = @attemptId AND status IN (${allowed.join(", ")})`);
  return result.rowsAffected[0] === 1;
}

module.exports = {
  insertPaymentAttempt,
  findPaymentAttempt,
  findReusablePendingAttempt,
  expireStalePendingAttempts,
  getNextAttemptNo,
  applyAttemptResult,
};
