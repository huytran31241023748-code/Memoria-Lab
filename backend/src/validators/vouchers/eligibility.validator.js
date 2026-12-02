const { notImplemented } = require("../../utils/app-error");
// Cường: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function evaluateVoucher(input) {
  throw notImplemented("kiểm tra đầu vào điều kiện và số tiền được giảm");
}
module.exports = { evaluateVoucher };
