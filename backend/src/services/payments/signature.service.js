const crypto = require("node:crypto");
// Vũ Huy: tạo và xác minh chữ ký VNPay (API 2.1.0).
// Căn cứ: tài liệu chính thức https://sandbox.vnpayment.vn/apis/docs/thanh-toan-pay/pay.html
// (đọc ngày 08/12/2026): code mẫu PHP sắp xếp tham số theo tên (ksort), nối
// urlencode(key)=urlencode(value) bằng '&', ký HMAC-SHA512 với Hash Secret, mã hex.
// Khi xác minh: bỏ vnp_SecureHash và vnp_SecureHashType trước khi ký lại.

const EXCLUDED_FROM_SIGNATURE = new Set(["vnp_SecureHash", "vnp_SecureHashType"]);

// Tương đương urlencode() của PHP: khoảng trắng thành '+', mã hóa mọi ký tự trừ A-Z a-z 0-9 - _ .
function phpUrlencode(value) {
  return encodeURIComponent(String(value))
    .replace(/[!'()*~]/g, (char) => "%" + char.charCodeAt(0).toString(16).toUpperCase())
    .replace(/%20/g, "+");
}

// Chuỗi dữ liệu ký: chỉ tham số vnp_*, sắp xếp theo tên tham số.
// Giữ cả giá trị chuỗi rỗng như code mẫu IPN (lấy toàn bộ $_GET vnp_*); bên tạo yêu cầu
// tự không đưa tham số tùy chọn rỗng vào.
function buildVnpaySignData(params) {
  return Object.keys(params)
    .filter((key) => key.startsWith("vnp_") && !EXCLUDED_FROM_SIGNATURE.has(key))
    .filter((key) => params[key] !== undefined && params[key] !== null)
    .sort()
    .map((key) => `${phpUrlencode(key)}=${phpUrlencode(params[key])}`)
    .join("&");
}

function signVnpayParams(params, hashSecret) {
  if (!hashSecret) throw new Error("Thiếu Hash Secret để ký VNPay.");
  return crypto.createHmac("sha512", hashSecret).update(Buffer.from(buildVnpaySignData(params), "utf-8")).digest("hex");
}

// Trả true/false. Không ném lỗi khi chữ ký sai; bên gọi phải từ chối khi false.
function verifyVnpaySignature({ params, hashSecret }) {
  const received = params?.vnp_SecureHash;
  if (typeof received !== "string" || !/^[0-9a-fA-F]{128}$/.test(received) || !hashSecret) return false;
  const expected = Buffer.from(signVnpayParams(params, hashSecret), "hex");
  const actual = Buffer.from(received.toLowerCase(), "hex");
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

// URL thanh toán: query string dùng cùng cách mã hóa với chuỗi ký, thêm vnp_SecureHash ở cuối.
function buildSignedPaymentUrl(baseUrl, params, hashSecret) {
  const query = buildVnpaySignData(params);
  return `${baseUrl}?${query}&vnp_SecureHash=${signVnpayParams(params, hashSecret)}`;
}

module.exports = { phpUrlencode, buildVnpaySignData, signVnpayParams, verifyVnpaySignature, buildSignedPaymentUrl };
