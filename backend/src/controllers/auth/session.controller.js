const service = require("../../services/auth/session.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  login: createController(service.login),
  logout: createController(service.logout),
};
