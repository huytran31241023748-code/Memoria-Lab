const { notImplemented } = require("../../utils/app-error");
// Quyên: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function cancelOrder(input) {
  throw notImplemented(
    "kiểm tra đầu vào điều kiện hủy và ảnh hưởng các phần liên quan",
  );
}
module.exports = { cancelOrder };
