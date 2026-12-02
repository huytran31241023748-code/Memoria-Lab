const service = require("../../services/payments/vnpay-request.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  createVnpayPayment: createController(service.createVnpayPayment),
};
