const service = require("../../services/payments/idempotency.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  recordPaymentOnce: createController(service.recordPaymentOnce),
};
