const { notImplemented } = require("../../utils/app-error");
// Vũ Huy: xử lý thông báo xác minh phía server. Đầu vào/đầu ra theo đặc tả GĐ1; chưa thực hiện nghiệp vụ.
async function processVnpayIpn(command) {
  throw notImplemented("xử lý thông báo xác minh phía server");
}
module.exports = { processVnpayIpn };
