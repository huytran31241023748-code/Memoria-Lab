const { AppError } = require("../../utils/app-error");
// Vũ Huy: đọc cấu hình VNPay Sandbox từ biến môi trường. Không ghi giá trị secret vào log/lỗi.
// Tên biến theo backend/.env.example: VNPAY_TMN_CODE, VNPAY_HASH_SECRET, VNPAY_PAYMENT_URL,
// VNPAY_RETURN_URL, VNPAY_IPN_URL. IPN URL được đăng ký trên cổng merchant VNPay, không gửi trong yêu cầu thanh toán.

// Chỉ hai máy chủ Sandbox của VNPay. So khớp chính xác hostname (không endsWith/chuỗi con)
// để chặn tên giả như sandbox.vnpaytest.vn.example.com và mọi cổng thật.
// sandbox.vnpaytest.vn là địa chỉ VNPay cấp cho merchant thử của nhóm.
const SANDBOX_HOSTS = new Set(["sandbox.vnpayment.vn", "sandbox.vnpaytest.vn"]);
const PAYMENT_URL_TTL_MINUTES = 15; // hợp đồng nhóm: URL thanh toán hết hạn sau 15 phút
const ORDER_PAYMENT_WINDOW_HOURS = 24; // hợp đồng nhóm: đơn chờ thanh toán tối đa 24 giờ

function notReady(message) {
  return new AppError(503, "VNPAY_NOT_CONFIGURED", message);
}

function parseUrl(value, protocols) {
  try {
    const url = new URL(value);
    return protocols.includes(url.protocol) ? url : null;
  } catch {
    return null;
  }
}
const httpsUrl = (value) => parseUrl(value, ["https:"]);
// Return URL chỉ là trang trình duyệt quay về; cho phép http khi thử cục bộ.
const webUrl = (value) => parseUrl(value, ["https:", "http:"]);

// needs: danh sách phần cấu hình bắt buộc cho thao tác hiện tại.
function readVnpayConfig(env = process.env, needs = ["hashSecret"]) {
  const config = {
    tmnCode: env.VNPAY_TMN_CODE?.trim() || "",
    hashSecret: env.VNPAY_HASH_SECRET || "",
    paymentUrl: env.VNPAY_PAYMENT_URL?.trim() || "",
    returnUrl: env.VNPAY_RETURN_URL?.trim() || "",
    environment: "sandbox",
  };
  if (needs.includes("hashSecret") && !config.hashSecret) throw notReady("VNPay chưa được cấu hình (thiếu khóa ký).");
  if (needs.includes("tmnCode") && !/^[A-Za-z0-9]{8}$/.test(config.tmnCode)) throw notReady("VNPay chưa được cấu hình (mã website).");
  if (needs.includes("paymentUrl")) {
    const url = httpsUrl(config.paymentUrl);
    if (!url) throw notReady("VNPay chưa được cấu hình (địa chỉ cổng thanh toán).");
    // Đồ án chỉ dùng Sandbox: từ chối mọi địa chỉ cổng không phải Sandbox để tránh giao dịch thật.
    if (!SANDBOX_HOSTS.has(url.hostname) || url.port !== "" || url.username || url.password) throw notReady("Chỉ cho phép VNPay Sandbox trong dự án này.");
  }
  if (needs.includes("returnUrl") && !webUrl(config.returnUrl)) throw notReady("VNPay chưa được cấu hình (Return URL).");
  return config;
}

module.exports = { readVnpayConfig, SANDBOX_HOSTS, PAYMENT_URL_TTL_MINUTES, ORDER_PAYMENT_WINDOW_HOURS };
