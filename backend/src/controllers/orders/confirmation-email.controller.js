const service = require("../../services/orders/confirmation-email.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  sendOrderConfirmation: createController(service.sendOrderConfirmation),
};
