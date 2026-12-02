const { notImplemented } = require("../../utils/app-error");
// Cường: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function listAdminOrders(input) {
  throw notImplemented("kiểm tra đầu vào danh sách đơn quản trị");
}
module.exports = { listAdminOrders };
