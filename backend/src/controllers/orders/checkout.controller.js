const service = require("../../services/orders/checkout.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  createOrder: createController(service.createOrder),
};
