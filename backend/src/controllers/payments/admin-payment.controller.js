const service = require("../../services/payments/admin-payment.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  listAdminPayments: createController(service.listAdminPayments),
  getAdminPaymentDetail: createController(service.getAdminPaymentDetail),
};
