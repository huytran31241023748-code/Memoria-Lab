const service = require("../../services/vouchers/available.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  listAvailableVouchers: createController(service.listAvailableVouchers),
};
