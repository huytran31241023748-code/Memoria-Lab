const service = require("../../services/uploads/access.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  readPrivateFile: createController(service.readPrivateFile),
};
