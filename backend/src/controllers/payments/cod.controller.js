const service = require("../../services/payments/cod.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  registerCod: createController(service.registerCod),
  recordCodCollection: createController(service.recordCodCollection),
};
