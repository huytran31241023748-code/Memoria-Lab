const service = require("../../services/payments/vnpay-ipn.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  processVnpayIpn: createController(service.processVnpayIpn),
};
