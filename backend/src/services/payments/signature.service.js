const { notImplemented } = require("../../utils/app-error");
// Vũ Huy: xác minh chữ ký theo cấu hình VNPay. Đầu vào/đầu ra theo đặc tả GĐ1; chưa thực hiện nghiệp vụ.
async function verifyVnpaySignature(command) {
  throw notImplemented("xác minh chữ ký theo cấu hình VNPay");
}
module.exports = { verifyVnpaySignature };
