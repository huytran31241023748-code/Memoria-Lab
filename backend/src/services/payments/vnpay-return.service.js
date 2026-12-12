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
  refund_requested: { display_status: "refund_requested", message: "Đơn đang được xử lý hoàn tiền." },
  refunded: { display_status: "refunded", message: "Đơn đã được hoàn tiền." },
};

// Kết hợp trạng thái lần thử với trạng thái thanh toán hiện tại của đơn và tổng tiền đơn (đều đọc từ DB).
// - Đơn đã paid bởi lần thử khác: không coi lần thử cũ thất bại/hủy là "đơn chưa thanh toán".
// - Đơn hoàn tiền / cần đối soát / số tiền lần thử lệch grand_total: không hiển thị paid_verified.
function resolveView({ attempt, order, amountMatched }) {
  if (!order || !amountMatched) return { ...DISPLAY.needs_review, paid_by_other_attempt: false };
  const totalMatched = Number(attempt.amount) === Number(order.grand_total);
  const status = order.payment_status;
  const plain = (view) => ({ ...view, paid_by_other_attempt: false });
  if (status === "refund_requested" || status === "refunded") return plain(DISPLAY[status]);
  if (status === "needs_review") return plain(DISPLAY.needs_review);
  if (status === "paid") {
    if (attempt.status === "succeeded") return plain(totalMatched ? DISPLAY.succeeded : DISPLAY.needs_review);
    if (attempt.status === "needs_review") {
      return plain({ display_status: "under_review", message: "Đơn đã được thanh toán bằng giao dịch khác; giao dịch này đang được đối soát." });
    }
    return {
      display_status: "paid_verified",
      message: "Đơn đã được thanh toán bằng một giao dịch khác. Giao dịch này không được ghi nhận.",
      paid_by_other_attempt: true,
    };
  }
  // Đơn chưa thanh toán: lần thử "thành công" hoặc số tiền lần thử lệch tổng đơn là bất thường.
  if (attempt.status === "succeeded" || !totalMatched) return plain(DISPLAY.needs_review);
  return plain(DISPLAY[attempt.status] || DISPLAY.needs_review);
}

// Kết quả cổng tự báo trên Return (chỉ để giải thích cho khách khi IPN chưa tới, không ghi nhận gì).
function gatewayOutcome(params) {
  if (params.vnp_ResponseCode === "00" && params.vnp_TransactionStatus === "00") return "success";
  if (params.vnp_ResponseCode === "24") return "cancelled";
  return "failed";
}

// GET /api/payments/vnpay/return
// Chạy lại nhiều lần với cùng tham số (tải lại trang, tự kiểm tra lại) không đổi dữ liệu.
async function readVnpayReturn(command) {
  const config = vnpayConfig.readVnpayConfig(process.env, ["hashSecret", "tmnCode"]);
  const params = validator.readVnpayReturn(command);
  if (!signature.verifyVnpaySignature({ params, hashSecret: config.hashSecret })) {
    throw new AppError(400, "VNPAY_SIGNATURE_INVALID", "Không xác minh được kết quả thanh toán.");
  }
  if (params.vnp_TmnCode !== config.tmnCode) {
    throw new AppError(400, "VNPAY_SIGNATURE_INVALID", "Không xác minh được kết quả thanh toán.");
  }
  const attempt = await attemptModel.findPaymentAttempt({ txnRef: params.vnp_TxnRef });
  if (!attempt) throw new AppError(404, "PAYMENT_ATTEMPT_NOT_FOUND", "Không tìm thấy giao dịch thanh toán.");
  const order = await orderModel.findOrderForPayment({ orderId: attempt.order_id });
  // Số tiền cổng báo phải khớp số tiền của lần thử (VND × 100); lần thử phải khớp tổng tiền đơn (resolveView).
  const currencyMatched = params.vnp_CurrCode === undefined || params.vnp_CurrCode === "VND";
  const amountMatched = currencyMatched && params.vnp_Amount === String(Number(attempt.amount) * 100);
  const view = resolveView({ attempt, order, amountMatched });
  return {
    order_id: attempt.order_id,
    order_code: order?.order_code ?? null,
    txn_ref: attempt.txn_ref,
    amount: Number(attempt.amount),
    order_total: order ? Number(order.grand_total) : null,
    environment: attempt.environment,
    attempt_status: attempt.status,
    payment_status: order?.payment_status ?? null,
    ...view,
    verified_at: view.display_status === "paid_verified" && attempt.status === "succeeded" ? attempt.responded_at : null,
    amount_matched: amountMatched,
    // Chỉ để tham khảo; KHÔNG dùng làm căn cứ ghi nhận thanh toán.
    gateway_reported_success: gatewayOutcome(params) === "success",
    gateway_outcome: gatewayOutcome(params),
  };
}

module.exports = { readVnpayReturn, resolveView };
