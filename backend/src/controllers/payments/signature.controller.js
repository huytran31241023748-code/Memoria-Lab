const service = require("../../services/payments/signature.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  verifyVnpaySignature: createController(service.verifyVnpaySignature),
};
