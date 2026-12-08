const service = require("../../services/auth/profile.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  getProfile: createController(service.getProfile),
  updateProfile: createController(service.updateProfile),
};
