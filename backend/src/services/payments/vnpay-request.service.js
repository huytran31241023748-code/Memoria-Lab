const crypto = require("node:crypto");
const { AppError } = require("../../utils/app-error");
const db =require("../../models/payments/db-session.model");
const orderModel = require("../../models/payments/order-payment.model");
const attemptModel = require("../../models/payments/attempt.model");
const signature = require("./signature.service");
const vnpayConfig = require("./vnpay-config.service");
const validator = require("../../validators/payments/vnpay-request.validator");
// Vũ Huy: tạo yêu cầu thanh toán VNPay Sandbox từ số tiền đơn (orders.grand_total).
// - Mỗi lần thử có txn_ref riêng; URL hết hạn sau 15 phút; lần thử pending còn hạn thì dùng lại.
// - Đơn đã paid hoặc đã có lần thành công thì không tạo lần thử mới.
// - Không tính lại tổng đơn, không đổi order_status.

const MAX_VNPAY_AMOUNT = 9_999_999_999; // vnp_Amount Numeric[1,12] sau khi nhân 100

// Định dạng yyyyMMddHHmmss theo GMT+7 (yêu cầu của VNPay).
function formatVnpayDate(date) {
  const gmt7 = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  const pad = (n) => String(n).padStart(2, "0");
  return `${gmt7.getUTCFullYear()}${pad(gmt7.getUTCMonth() + 1)}${pad(gmt7.getUTCDate())}` +
    `${pad(gmt7.getUTCHours())}${pad(gmt7.getUTCMinutes())}${pad(gmt7.getUTCSeconds())}`;
}

// vnp_TxnRef theo tài liệu là Alphanumeric[1,100] nên không dùng dấu '-'.
// Mẫu: ML{order_id}T{attempt_no}R{8 ký tự ngẫu nhiên}, ví dụ ML1203T2R7KQ2M9XA.
// Phần ML{order_id}T{attempt_no} đã duy nhất trong một database (UNIQUE (order_id, attempt_no)).
// Phần R… ngẫu nhiên để hai môi trường dùng chung TMN Code (production, DB thử, máy local) không sinh
// cùng mã: IPN của giao dịch môi trường khác gửi về URL đã đăng ký sẽ không khớp nhầm đơn production.
// Tra cứu luôn so nguyên chuỗi txn_ref nên mã cũ dạng ML{id}T{n} trong DB vẫn dùng được.
const TXN_NONCE_ALPHABET = "0123456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // bỏ I, O dễ nhầm
const TXN_NONCE_LENGTH = 8;
function randomTxnNonce() {
  let nonce = "";
  for (let i = 0; i < TXN_NONCE_LENGTH; i += 1) nonce += TXN_NONCE_ALPHABET[crypto.randomInt(TXN_NONCE_ALPHABET.length)];
  return nonce;
}
function buildTxnRef(orderId, attemptNo, nonce = randomTxnNonce()) {
  return `ML${orderId}T${attemptNo}R${nonce}`;
}

function paymentDeadline(order) {
  if (order.payment_due_at) return new Date(order.payment_due_at);
  if (order.created_at) return new Date(new Date(order.created_at).getTime() + vnpayConfig.ORDER_PAYMENT_WINDOW_HOURS * 3600_000);
  return null;
}

function buildPaymentUrl(config, order, attempt, input) {
  const params = {
    vnp_Version: "2.1.0",
    vnp_Command: "pay",
    vnp_TmnCode: config.tmnCode,
    vnp_Amount: String(Number(attempt.amount) * 100),
    vnp_CreateDate: formatVnpayDate(new Date(attempt.created_at)),
    vnp_CurrCode: "VND",
    vnp_IpAddr: input.clientIp,
    vnp_Locale: input.locale,
    // Tiếng Việt không dấu, không ký tự đặc biệt (yêu cầu của VNPay).
    vnp_OrderInfo: `Thanh toan don hang ${String(order.order_code || order.order_id).replace(/[^A-Za-z0-9]/g, "")}`,
    vnp_OrderType: "other",
    vnp_ReturnUrl: config.returnUrl,
    vnp_ExpireDate: formatVnpayDate(new Date(attempt.expires_at)),
    vnp_TxnRef: attempt.txn_ref,
  };
  if (input.bankCode) params.vnp_BankCode = input.bankCode;
  return signature.buildSignedPaymentUrl(config.paymentUrl, params, config.hashSecret);
}

// POST /api/payments/vnpay/create — chủ đơn đã đăng nhập.
async function createVnpayPayment(command) {
  const input = validator.createVnpayPayment(command);
  const config = vnpayConfig.readVnpayConfig(process.env, ["hashSecret", "tmnCode", "paymentUrl", "returnUrl"]);
  const user = command.user;
  const now = new Date();

  return db.runInTransaction(undefined, async (transaction) => {
    // Thứ tự khóa: đơn trước, lần thử sau (IPN dùng cùng thứ tự để tránh deadlock).
    const order = await orderModel.findOrderForPayment({ orderId: input.orderId, lock: true }, transaction);
    if (!order) throw new AppError(404, "ORDER_NOT_FOUND", "Không tìm thấy đơn hàng.");
    if (!user || (order.user_id !== user.id && user.role !== "admin")) {
      throw new AppError(403, "FORBIDDEN", "Bạn không có quyền thanh toán đơn này.");
    }
    if (order.payment_method !== "VNPAY") throw new AppError(400, "PAYMENT_METHOD_MISMATCH", "Đơn này không dùng phương thức VNPay.");
    if (order.payment_status === "paid") throw new AppError(409, "ORDER_ALREADY_PAID", "Đơn đã được thanh toán.");
    if (order.payment_status !== "unpaid") throw new AppError(409, "PAYMENT_UNDER_REVIEW", "Thanh toán của đơn đang được kiểm tra.");
    if (order.order_status !== "awaiting_payment") throw new AppError(409, "ORDER_NOT_PAYABLE", "Đơn không còn ở trạng thái chờ thanh toán.");
    if (order.cancel_reason) throw new AppError(409, 'CANCEL_REQUEST_PENDING', 'Đơn đang có yêu cầu hủy.');
    const deadline = paymentDeadline(order);
    if (deadline && now >= deadline) throw new AppError(409, "PAYMENT_WINDOW_EXPIRED", "Đơn đã quá thời hạn chờ thanh toán 24 giờ.");

    const amount = Number(order.grand_total);
    if (!Number.isSafeInteger(amount) || amount <= 0 || amount > MAX_VNPAY_AMOUNT) {
      throw new AppError(409, "ORDER_AMOUNT_INVALID", "Số tiền của đơn không hợp lệ để thanh toán VNPay.");
    }

    await attemptModel.expireStalePendingAttempts({ orderId: order.order_id, now }, transaction);
    const pending = await attemptModel.findReusablePendingAttempt({ orderId: order.order_id, now }, transaction);
    // Chỉ dùng lại URL còn hạn khi số tiền lần thử vẫn bằng tổng tiền đơn hiện tại.
    const reusable = pending && Number(pending.amount) === amount ? pending : null;
    let attempt = reusable;
    if (!attempt) {
      const attemptNo = await attemptModel.getNextAttemptNo({ orderId: order.order_id }, transaction);
      const expiresAt = new Date(now.getTime() + vnpayConfig.PAYMENT_URL_TTL_MINUTES * 60_000);
      attempt = await attemptModel.insertPaymentAttempt(
        {
          orderId: order.order_id,
          attemptNo,
          environment: config.environment,
          txnRef: buildTxnRef(order.order_id, attemptNo),
          amount,
          createdAt: now,
          expiresAt: deadline && deadline < expiresAt ? deadline : expiresAt,
        },
        transaction,
      );
    }
    return {
      order_id: order.order_id,
      order_code: order.order_code,
      attempt_id: attempt.attempt_id,
      attempt_no: attempt.attempt_no,
      txn_ref: attempt.txn_ref,
      amount: Number(attempt.amount),
      environment: config.environment,
      expires_at: attempt.expires_at,
      reused: Boolean(reusable),
      payment_url: buildPaymentUrl(config, order, attempt, input),
    };
  });
}

module.exports = { createVnpayPayment, formatVnpayDate, buildTxnRef };
