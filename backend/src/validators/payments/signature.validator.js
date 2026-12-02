const { notImplemented } = require("../../utils/app-error");
// Vũ Huy: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function verifyVnpaySignature(input) {
  throw notImplemented("kiểm tra đầu vào xác minh chữ ký theo cấu hình VNPay");
}
module.exports = { verifyVnpaySignature };
