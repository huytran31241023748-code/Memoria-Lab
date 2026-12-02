const { notImplemented } = require("../../utils/app-error");
// Vũ Huy: trạng thái giao hàng và ghi nhận giao thất bại. Đầu vào/đầu ra theo đặc tả GĐ1; chưa thực hiện nghiệp vụ.
async function getShipment(command) {
  throw notImplemented("trạng thái giao hàng và ghi nhận giao thất bại");
}
async function updateShipment(command) {
  throw notImplemented("trạng thái giao hàng và ghi nhận giao thất bại");
}
module.exports = { getShipment, updateShipment };
