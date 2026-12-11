const db = require("../../models/payments/db-session.model");
const orderModel = require("../../models/payments/order-payment.model");
const attemptModel = require("../../models/payments/attempt.model");
const eventModel = require("../../models/payments/event.model");
const signature = require("./signature.service");
const idempotency = require("./idempotency.service");
const vnpayConfig = require("./vnpay-config.service");
const validator = require("../../validators/payments/vnpay-ipn.validator");
const orderState = require("../orders/state.service");
// Vũ Huy: xử lý IPN (VNPay gọi server-to-server). Đây là nơi DUY NHẤT ghi nhận thanh toán VNPay.
// Thứ tự theo tài liệu VNPay: kiểm tra checksum → tìm giao dịch → kiểm tra số tiền →
// kiểm tra trạng thái trước khi cập nhật → cập nhật → trả RspCode/Message.
// Không đổi order_status (Quyên) và không khôi phục đơn đã hủy.

// RspCode/Message theo code mẫu IPN trong tài liệu VNPay.
// 00, 02: VNPay kết thúc luồng. 01, 04, 97, 99: VNPay gọi lại (tối đa 10 lần, cách 5 phút).
const RSP = {
  success: { RspCode: "00", Message: "Confirm Success" },
  notFound: { RspCode: "01", Message: "Order not found" },
  alreadyConfirmed: { RspCode: "02", Message: "Order already confirmed" },
  invalidAmount: { RspCode: "04", Message: "invalid amount" },
  invalidSignature: { RspCode: "97", Message: "Invalid signature" },
  unknown: { RspCode: "99", Message: "Unknow error" },
};

// Diễn giải ngắn vnp_ResponseCode theo bảng mã lỗi của tài liệu VNPay (cho Admin xem).
const RESPONSE_MESSAGES = {
  "00": "Giao dịch thành công",
  "07": "Trừ tiền thành công, giao dịch bị nghi ngờ",
  "09": "Thẻ/tài khoản chưa đăng ký InternetBanking",
  "10": "Xác thực thông tin thẻ/tài khoản sai quá 3 lần",
  "11": "Hết hạn chờ thanh toán",
  "12": "Thẻ/tài khoản bị khóa",
  "13": "Nhập sai OTP",
  "24": "Khách hàng hủy giao dịch",
  "51": "Tài khoản không đủ số dư",
  "65": "Vượt hạn mức giao dịch trong ngày",
  "75": "Ngân hàng thanh toán đang bảo trì",
  "79": "Nhập sai mật khẩu thanh toán quá số lần quy định",
  "99": "Lỗi khác",
};

function withoutSignature(params = {}) {
  const { vnp_SecureHash, vnp_SecureHashType, ...rest } = params;
  return rest;
}

function logEvent(transaction, { attemptId = null, params, signatureValid, processingResult, note }) {
  return eventModel.recordUniquePaymentEvent(
    { attemptId, source: "ipn", rawParams: withoutSignature(params), signatureValid, processingResult, note },
    transaction,
  );
}

// Trạng thái lần thử khi cổng báo không thành công.
function failureStatus(responseCode) {
  if (responseCode === "24") return "cancelled";
  if (responseCode === "11") return "expired";
  if (responseCode === "07") return "needs_review";
  return "failed";
}

function paymentDeadline(order) {
  if (order.payment_due_at) return new Date(order.payment_due_at);
  if (order.created_at) return new Date(new Date(order.created_at).getTime() + vnpayConfig.ORDER_PAYMENT_WINDOW_HOURS * 3600_000);
  return null;
}

// Lý do đưa lần thử thành công vào đối soát thay vì ghi nhận (P9, P10 và các trường hợp bất thường).
function successReviewReason(order, attempt, now) {
  if (order.order_status === "cancelled") return "IPN thành công sau khi đơn đã hủy; giữ nguyên trạng thái hủy.";
  if (order.payment_status === "paid") return "Thanh toán trùng: đơn đã được thanh toán bởi lần thử khác.";
  if (attempt.status === "expired") return "IPN thành công cho lần thử đã hết hạn URL.";
  if (order.payment_status !== "unpaid") return `Đơn đang ở trạng thái thanh toán ${order.payment_status}.`;
  if (order.order_status !== "awaiting_payment") return `Đơn không ở trạng thái chờ thanh toán (${order.order_status}).`;
  const deadline = paymentDeadline(order);
  if (deadline && now >= deadline) return "IPN thành công sau thời hạn chờ thanh toán 24 giờ của đơn.";
  return null;
}

// Thứ tự khóa thống nhất với createVnpayPayment: khóa đơn trước, rồi mới khóa lần thử.
// `lookup` là kết quả đọc không khóa theo txn_ref (chỉ để biết order_id); sau khi khóa phải kiểm tra lại.
async function handleVerifiedIpn(transaction, params, lookup) {
  const now = new Date();
  const order = await orderModel.findOrderForPayment({ orderId: lookup.order_id, lock: true }, transaction);
  const attempt = await attemptModel.findPaymentAttempt({ txnRef: params.vnp_TxnRef, lock: true }, transaction);
  if (!attempt) {
    await logEvent(transaction, { params, signatureValid: true, processingResult: "rejected", note: "Không tìm thấy lần thử theo vnp_TxnRef." });
    return RSP.notFound;
  }
  if (attempt.attempt_id !== lookup.attempt_id || attempt.order_id !== lookup.order_id) {
    // Quan hệ txn_ref ↔ order_id đổi giữa bước tra cứu và bước khóa: không xử lý, VNPay gọi lại.
    await logEvent(transaction, { attemptId: attempt.attempt_id, params, signatureValid: true, processingResult: "rejected", note: "Lần thử thay đổi giữa bước tra cứu và bước khóa." });
    return RSP.unknown;
  }
  if (!order || order.payment_method !== "VNPAY") {
    await logEvent(transaction, { attemptId: attempt.attempt_id, params, signatureValid: true, processingResult: "rejected", note: "Lần thử không thuộc đơn VNPay hợp lệ." });
    return RSP.notFound;
  }

  const gatewaySuccess = params.vnp_ResponseCode === "00" && params.vnp_TransactionStatus === "00";
  if (!["pending", "expired"].includes(attempt.status) || (attempt.status === "expired" && !gatewaySuccess)) {
    await logEvent(transaction, { attemptId: attempt.attempt_id, params, signatureValid: true, processingResult: "duplicate", note: `Lần thử đã ở trạng thái ${attempt.status}.` });
    return RSP.alreadyConfirmed;
  }

  const reportedAmount = Number(params.vnp_Amount) / 100;
  // Yêu cầu luôn gửi vnp_CurrCode=VND. IPN thường không kèm vnp_CurrCode; nếu có thì phải là VND.
  const currencyMatched = params.vnp_CurrCode === undefined || params.vnp_CurrCode === "VND";
  const amountMatched = currencyMatched && Number.isSafeInteger(reportedAmount) && reportedAmount === Number(attempt.amount);
  const gatewayFields = {
    gatewayTxnNo: params.vnp_TransactionNo || null,
    bankCode: params.vnp_BankCode || null,
    responseCode: params.vnp_ResponseCode,
    transactionStatus: params.vnp_TransactionStatus,
    responseMessage: RESPONSE_MESSAGES[params.vnp_ResponseCode] || "Mã phản hồi khác",
    amountMatched,
  };

  // Đưa vào đối soát: lần thử needs_review; đơn unpaid -> needs_review (đơn đã paid giữ paid).
  async function sendToReview(note) {
    const { applied } = await idempotency.recordPaymentOnce({
      transaction,
      attemptId: attempt.attempt_id,
      fromStatuses: [attempt.status],
      result: { ...gatewayFields, toStatus: "needs_review", reconciliationStatus: "pending", reconciliationNote: note },
    });
    if (!applied) {
      await logEvent(transaction, { attemptId: attempt.attempt_id, params, signatureValid: true, processingResult: "duplicate", note: "Lần thử vừa được xử lý bởi callback khác." });
      return false;
    }
    if (order.payment_status === "unpaid") {
      await orderModel.updateOrderPaymentStatus({ orderId: order.order_id, fromStatus: "unpaid", toStatus: "needs_review" }, transaction);
    }
    await logEvent(transaction, { attemptId: attempt.attempt_id, params, signatureValid: true, processingResult: "applied", note });
    return true;
  }

  // P8: sai số tiền.
  if (!amountMatched) {
    const ok = await sendToReview(currencyMatched
      ? `Sai số tiền: VNPay báo ${params.vnp_Amount}/100, lần thử ${attempt.amount}.`
      : `Sai đơn vị tiền: VNPay báo ${params.vnp_CurrCode}, lần thử dùng VND.`);
    return ok ? RSP.invalidAmount : RSP.alreadyConfirmed;
  }

  // P2, P3: cổng báo không thành công.
  if (!gatewaySuccess) {
    const toStatus = failureStatus(params.vnp_ResponseCode);
    if (toStatus === "needs_review") {
      const ok = await sendToReview("VNPay báo trừ tiền thành công nhưng giao dịch bị nghi ngờ (mã 07).");
      return ok ? RSP.success : RSP.alreadyConfirmed;
    }
    const { applied } = await idempotency.recordPaymentOnce({
      transaction,
      attemptId: attempt.attempt_id,
      fromStatuses: ["pending"],
      result: { ...gatewayFields, toStatus, reconciliationStatus: "not_required" },
    });
    await logEvent(transaction, { attemptId: attempt.attempt_id, params, signatureValid: true, processingResult: applied ? "applied" : "duplicate", note: `Lần thử chuyển ${toStatus}.` });
    return applied ? RSP.success : RSP.alreadyConfirmed;
  }

  // Số tiền lần thử phải bằng tổng tiền đơn hiện tại (lần thử lưu grand_total lúc tạo yêu cầu).
  // Lệch thì đối soát, trả 04; không sửa grand_total, không ghi paid.
  if (Number(attempt.amount) !== Number(order.grand_total)) {
    const ok = await sendToReview(`Số tiền lần thử ${attempt.amount} khác tổng tiền đơn ${order.grand_total}.`);
    return ok ? RSP.invalidAmount : RSP.alreadyConfirmed;
  }

  // P9, P10 và trường hợp bất thường khác: đối soát, không ghi nhận thành công.
  const reviewReason = successReviewReason(order, attempt, now);
  if (reviewReason) {
    const ok = await sendToReview(reviewReason);
    return ok ? RSP.success : RSP.alreadyConfirmed;
  }

  // P1: thành công hợp lệ — ghi nhận đúng một lần.
  const { applied } = await idempotency.recordPaymentOnce({
    transaction,
    attemptId: attempt.attempt_id,
    fromStatuses: ["pending"],
    result: { ...gatewayFields, toStatus: "succeeded", reconciliationStatus: "not_required" },
  });
  if (!applied) {
    await logEvent(transaction, { attemptId: attempt.attempt_id, params, signatureValid: true, processingResult: "duplicate", note: "Lần thử vừa được xử lý bởi callback khác." });
    return RSP.alreadyConfirmed;
  }
  const orderPaid = await idempotency.markOrderPaidOnce({ transaction, orderId: order.order_id });
  if (!orderPaid) throw new Error("PAYMENT_STATUS_CHANGED_DURING_IPN"); // rollback, VNPay sẽ gọi lại
  await orderState.moveOrderAfterPaymentSuccess(transaction, { orderId: order.order_id }); // Quyên: đơn → Chờ sản xuất, trừ lượt voucher
  await logEvent(transaction, { attemptId: attempt.attempt_id, params, signatureValid: true, processingResult: "applied", note: "Thanh toán thành công đã xác minh." });
  return RSP.success;
}

// GET /api/payments/vnpay/ipn — trả { RspCode, Message } (controller gửi nguyên dạng VNPay yêu cầu).
async function processVnpayIpn(command) {
  const config = vnpayConfig.readVnpayConfig(process.env, ["hashSecret", "tmnCode"]); // thiếu cấu hình: 503
  const { params, error } = validator.processVnpayIpn(command);
  try {
    if (error) {
      await logEvent(undefined, { params, signatureValid: false, processingResult: "rejected", note: error });
      return { RspCode: "99", Message: "Input data required" };
    }
    if (!signature.verifyVnpaySignature({ params, hashSecret: config.hashSecret })) {
      await logEvent(undefined, { params, signatureValid: false, processingResult: "rejected", note: "Sai chữ ký." });
      return RSP.invalidSignature;
    }
    if (params.vnp_TmnCode !== config.tmnCode) {
      await logEvent(undefined, { params, signatureValid: true, processingResult: "rejected", note: "vnp_TmnCode không khớp cấu hình." });
      return RSP.invalidSignature;
    }
    // Đọc không khóa để lấy order_id; khóa đơn → lần thử nằm trong transaction phía dưới.
    const lookup = await attemptModel.findPaymentAttempt({ txnRef: params.vnp_TxnRef });
    if (!lookup) {
      await logEvent(undefined, { params, signatureValid: true, processingResult: "rejected", note: "Không tìm thấy lần thử theo vnp_TxnRef." });
      return RSP.notFound;
    }
    return await db.runInTransaction(undefined, (transaction) => handleVerifiedIpn(transaction, params, lookup));
  } catch (unexpected) {
    console.error("VNPAY_IPN_ERROR: không xử lý được IPN, VNPay sẽ gọi lại.");
    return RSP.unknown;
  }
}

module.exports = { processVnpayIpn };
