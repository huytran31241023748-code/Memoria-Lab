const { notImplemented } = require("../../utils/app-error");
// Vũ Huy: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function getShipment(input) {
  throw notImplemented(
    "kiểm tra đầu vào trạng thái giao hàng và ghi nhận giao thất bại",
  );
}
function updateShipment(input) {
  throw notImplemented(
    "kiểm tra đầu vào trạng thái giao hàng và ghi nhận giao thất bại",
  );
}
module.exports = { getShipment, updateShipment };
