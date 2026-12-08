const service = require("../../services/assets/management.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  saveAsset: createController(service.saveAsset),
};
