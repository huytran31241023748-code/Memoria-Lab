const db = require("./db-session.model");
// Vũ Huy: đọc đơn (bảng orders của Quyên) để thanh toán/COD/vận chuyển dùng,
// và cập nhật DUY NHẤT nhóm trường thanh toán của đơn (payment_status, payment_status_updated_at).
// Không đọc/ghi order_status ngoài việc đọc để kiểm tra; không sửa grand_total.

// lock = true: khóa dòng đơn đến hết transaction để chống xử lý đồng thời.
async function findOrderForPayment({ orderId, lock = false }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("orderId", db.sql.Int, orderId);
  const hint = lock ? "WITH (UPDLOCK, ROWLOCK)" : "";
  const result = await request.query(`
    SELECT order_id, order_code, user_id, order_status, payment_method, payment_status,
           grand_total, payment_due_at, created_at, cancel_reason
    FROM orders ${hint}
    WHERE order_id = @orderId`);
  return result.recordset[0] || null;
}

// Chuyển payment_status có điều kiện trạng thái hiện tại; trả true nếu đúng một dòng được đổi.
async function updateOrderPaymentStatus({ orderId, fromStatus, toStatus }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("orderId", db.sql.Int, orderId);
  request.input("fromStatus", db.sql.VarChar(30), fromStatus);
  request.input("toStatus", db.sql.VarChar(30), toStatus);
  const result = await request.query(`
    UPDATE orders
    SET payment_status = @toStatus, payment_status_updated_at = SYSUTCDATETIME()
    WHERE order_id = @orderId AND payment_status = @fromStatus`);
  return result.rowsAffected[0] === 1;
}

module.exports = { findOrderForPayment, updateOrderPaymentStatus };
