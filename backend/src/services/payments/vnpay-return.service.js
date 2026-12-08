const { AppError } = require("../../utils/app-error");
const attemptModel = require("../../models/payments/attempt.model");
const orderModel = require("../../models/payments/order-payment.model");
const signature = require("./signature.service");
const vnpayConfig = require("./vnpay-config.service");
const validator = require("../../validators/payments/vnpay-return.validator");
// Vũ Huy: Return URL — CHỈ ĐỌC. Không ghi paid, không đổi trạng thái lần thử/đơn.
// Trạng thái hiển thị lấy từ dữ liệu backend (do IPN ghi), không lấy từ thông báo của trình duyệt.

const DISPLAY = {
  succeeded: { display_status: "paid_verified", message: "Thanh toán thành công (môi trường thử nghiệm Sandbox)." },
  pending: { display_status: "awaiting_verification", message: "Đang xác minh thanh toán…" },
  failed: { display_status: "failed", message: "Thanh toán chưa thành công." },
  cancelled: { display_status: "cancelled", message: "Bạn đã hủy thanh toán." },
  expired: { display_status: "expired", message: "Yêu cầu thanh toán đã hết hạn." },
  needs_review: { display_status: "under_review", message: "Thanh toán đang được kiểm tra." },
};

// GET /api/payments/vnpay/return
async function readVnpayReturn(command) {
  const config = vnpayConfig.readVnpayConfig(process.env, ["hashSecret"]);
  const params = validator.readVnpayReturn(command);
  if (!signature.verifyVnpaySignature({ params, hashSecret: config.hashSecret })) {
    throw new AppError(400, "VNPAY_SIGNATURE_INVALID", "Không xác minh được kết quả thanh toán.");
  }
  const attempt = await attemptModel.findPaymentAttempt({ txnRef: params.vnp_TxnRef });
  if (!attempt) throw new AppError(404, "PAYMENT_ATTEMPT_NOT_FOUND", "Không tìm thấy giao dịch thanh toán.");
  const order = await orderModel.findOrderForPayment({ orderId: attempt.order_id });
  const view = DISPLAY[attempt.status] || DISPLAY.needs_review;
  return {
    order_id: attempt.order_id,
    order_code: order?.order_code ?? null,
    txn_ref: attempt.txn_ref,
    amount: Number(attempt.amount),
    environment: attempt.environment,
    attempt_status: attempt.status,
    payment_status: order?.payment_status ?? null,
    ...view,
    verified_at: attempt.status === "succeeded" ? attempt.responded_at : null,
    // Chỉ để tham khảo; KHÔNG dùng làm căn cứ ghi nhận thanh toán.
    gateway_reported_success: params.vnp_ResponseCode === "00" && params.vnp_TransactionStatus === "00",
  };
}

module.exports = { readVnpayReturn };
