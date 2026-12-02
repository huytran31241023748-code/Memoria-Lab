const { notImplemented } = require("../../utils/app-error");
// Quyên: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function listOrders(input) {
  throw notImplemented("kiểm tra đầu vào đọc đơn và lịch sử theo quyền");
}
function getOrder(input) {
  throw notImplemented("kiểm tra đầu vào đọc đơn và lịch sử theo quyền");
}
module.exports = { listOrders, getOrder };
