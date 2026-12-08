const { AppError } = require("../../utils/app-error");
// Vũ Huy: tách tham số vnp_* từ query của Return URL / IPN.
// Mỗi tham số phải là một chuỗi đơn (không chấp nhận khóa lặp tạo mảng).

const REQUIRED = ["vnp_TxnRef", "vnp_Amount", "vnp_ResponseCode", "vnp_TransactionStatus", "vnp_SecureHash", "vnp_TmnCode"];

// Trả { params } nếu hợp lệ, hoặc { error } mô tả thiếu/sai dữ liệu (không ném để IPN còn trả mã cho VNPay).
function extractVnpayParams(query) {
  const params = {};
  for (const [key, value] of Object.entries(query || {})) {
    if (!key.startsWith("vnp_")) continue;
    if (typeof value !== "string" || value.length > 1000) return { error: `Tham số ${key} không hợp lệ.` };
    params[key] = value;
  }
  const missing = REQUIRED.filter((key) => !params[key]);
  if (missing.length) return { error: `Thiếu tham số ${missing.join(", ")}.`, params };
  if (!/^\d{1,15}$/.test(params.vnp_Amount)) return { error: "Số tiền phản hồi không hợp lệ.", params };
  return { params };
}

function readVnpayReturn(input) {
  const { params, error } = extractVnpayParams(input?.query);
  if (error) throw new AppError(400, "VNPAY_RETURN_INVALID", "Kết quả thanh toán trả về không hợp lệ.");
  return params;
}

module.exports = { readVnpayReturn, extractVnpayParams };
