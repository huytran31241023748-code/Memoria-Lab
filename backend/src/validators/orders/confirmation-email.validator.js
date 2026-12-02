const { notImplemented } = require("../../utils/app-error");
// Quyên: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function sendOrderConfirmation(input) {
  throw notImplemented(
    "kiểm tra đầu vào nội dung xác nhận đơn, dùng tiện ích gửi email chung",
  );
}
module.exports = { sendOrderConfirmation };
