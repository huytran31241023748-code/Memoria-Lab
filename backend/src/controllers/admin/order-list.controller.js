const service = require("../../services/admin/order-list.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  listAdminOrders: createController(service.listAdminOrders),
};
