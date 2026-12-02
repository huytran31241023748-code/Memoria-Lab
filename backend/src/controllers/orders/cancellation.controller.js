const service = require("../../services/orders/cancellation.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  cancelOrder: createController(service.cancelOrder),
};
