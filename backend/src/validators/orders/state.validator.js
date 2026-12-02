const { notImplemented } = require("../../utils/app-error");
// Quyên: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function transitionOrder(input) {
  throw notImplemented(
    "kiểm tra đầu vào kiểm tra quyền/điều kiện chuyển trạng thái đơn",
  );
}
module.exports = { transitionOrder };
