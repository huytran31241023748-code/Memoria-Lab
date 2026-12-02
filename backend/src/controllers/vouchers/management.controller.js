const service = require("../../services/vouchers/management.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  createVoucher: createController(service.createVoucher),
  updateVoucher: createController(service.updateVoucher),
};
