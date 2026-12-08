const service = require("../../services/payments/vnpay-return.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  readVnpayReturn: createController(service.readVnpayReturn),
};
