const { notImplemented } = require("../../utils/app-error");
// Vũ Huy: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function createVnpayPayment(input) {
  throw notImplemented(
    "kiểm tra đầu vào tạo yêu cầu thanh toán từ số tiền đơn",
  );
}
module.exports = { createVnpayPayment };
