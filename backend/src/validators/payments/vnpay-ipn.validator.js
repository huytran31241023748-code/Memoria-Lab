const { notImplemented } = require("../../utils/app-error");
// Vũ Huy: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function processVnpayIpn(input) {
  throw notImplemented("kiểm tra đầu vào xử lý thông báo xác minh phía server");
}
module.exports = { processVnpayIpn };
