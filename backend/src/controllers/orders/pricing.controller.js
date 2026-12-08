const service = require("../../services/orders/pricing.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  calculateOrderTotal: createController(service.calculateOrderTotal),
};
