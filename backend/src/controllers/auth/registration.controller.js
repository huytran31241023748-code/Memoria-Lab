const service = require("../../services/auth/registration.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  registerAccount: createController(service.registerAccount),
};
