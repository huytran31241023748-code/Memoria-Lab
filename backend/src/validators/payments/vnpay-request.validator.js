const { AppError } = require("../../utils/app-error");
// Vũ Huy: kiểm tra đầu vào tạo yêu cầu thanh toán VNPay.
// Không nhận số tiền từ client: số tiền luôn đọc từ orders.grand_total.

function invalid(code, message) {
  return new AppError(400, code, message);
}

function createVnpayPayment(input) {
  const body = input?.body;
  if (!body || typeof body !== "object" || Array.isArray(body)) throw invalid("VNPAY_INPUT_INVALID", "Thiếu dữ liệu yêu cầu.");
  const rawId = body.order_id;
  const orderId = typeof rawId === "string" && /^\d+$/.test(rawId) ? Number(rawId) : rawId;
  if (!Number.isSafeInteger(orderId) || orderId <= 0) throw invalid("ORDER_ID_INVALID", "Mã đơn không hợp lệ.");
  // Mã phương thức tại cổng là tùy chọn; theo tài liệu VNPay: Alphanumeric[3,20].
  const bankCode = body.bank_code ?? null;
  if (bankCode !== null && (typeof bankCode !== "string" || !/^[A-Za-z0-9]{3,20}$/.test(bankCode))) {
    throw invalid("VNPAY_INPUT_INVALID", "Mã phương thức thanh toán không hợp lệ.");
  }
  const locale = body.locale ?? "vn";
  if (locale !== "vn" && locale !== "en") throw invalid("VNPAY_INPUT_INVALID", "Ngôn ngữ cổng thanh toán chỉ nhận vn hoặc en.");
  let clientIp = typeof input.clientIp === "string" ? input.clientIp.replace(/^::ffff:/, "") : "";
  if (clientIp.length < 2 || clientIp.length > 45 || !/^[0-9A-Fa-f:.]+$/.test(clientIp)) {
    throw invalid("CLIENT_IP_UNAVAILABLE", "Không xác định được địa chỉ IP của khách để tạo giao dịch.");
  }
  return { orderId, bankCode, locale, clientIp };
}

module.exports = { createVnpayPayment };
