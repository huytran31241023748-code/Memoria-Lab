const service = require("../../services/uploads/validation.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  validateFileContent: createController(service.validateFileContent),
};
