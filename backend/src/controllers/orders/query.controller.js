const service = require("../../services/orders/query.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  listOrders: createController(service.listOrders),
  getOrder: createController(service.getOrder),
};
