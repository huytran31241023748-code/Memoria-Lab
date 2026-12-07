const { notImplemented } = require("../../utils/app-error");
// Vũ Huy: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function recordPaymentOnce(input) {
  throw notImplemented(
    "kiểm tra đầu vào đối chiếu tiền/mã đơn và chống ghi nhận lặp",
  );
}
module.exports = { recordPaymentOnce };
