const service = require("../../services/vouchers/eligibility.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  evaluateVoucher: createController(service.evaluateVoucher),
};
