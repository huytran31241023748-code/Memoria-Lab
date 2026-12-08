const attemptModel = require("../../models/payments/attempt.model");
const orderModel = require("../../models/payments/order-payment.model");
// Vũ Huy: chống ghi nhận lặp.
// Khóa xử lý là lần thử (txn_ref → attempt_id). Chỉ chuyển trạng thái khi trạng thái hiện tại
// còn nằm trong fromStatuses, bằng UPDATE có điều kiện trong cùng transaction với việc đọc/khóa.
// Callback lặp hoặc đến đồng thời sẽ thấy 0 dòng được cập nhật và bị coi là `duplicate`.

// Trả { applied: true } nếu lần thử được cập nhật đúng một lần; ngược lại { applied: false }.
async function recordPaymentOnce({ transaction, attemptId, fromStatuses, result }) {
  const applied = await attemptModel.applyAttemptResult({ attemptId, fromStatuses, ...result }, transaction);
  return { applied };
}

// Đơn chỉ chuyển unpaid → paid một lần; lần thứ hai trả false (đơn đã paid bởi lần thử khác).
async function markOrderPaidOnce({ transaction, orderId }) {
  return orderModel.updateOrderPaymentStatus({ orderId, fromStatus: "unpaid", toStatus: "paid" }, transaction);
}

module.exports = { recordPaymentOnce, markOrderPaidOnce };
