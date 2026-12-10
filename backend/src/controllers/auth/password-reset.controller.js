const service = require("../../services/auth/password-reset.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  requestPasswordReset: createController(service.requestPasswordReset),
  completePasswordReset: createController(service.completePasswordReset),
};
