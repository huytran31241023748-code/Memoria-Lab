// Nối phép đánh giá voucher với service; tiền giảm và điều kiện áp dụng do server quyết định.
const service = require("../../services/vouchers/eligibility.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  evaluateVoucher: createController(service.evaluateVoucher),
};
