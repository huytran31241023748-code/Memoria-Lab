const service = require("../../services/orders/query.service");
const { createController } = require("../../utils/create-controller");
// Phân tách yêu cầu xem danh sách đơn hàng và truy xuất thông tin chi tiết của từng đơn.
module.exports = {
  listOrders: createController(service.listOrders),
  getOrder: createController(service.getOrder),
};
