const service = require("../../services/assets/management.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  listAssets: createController(service.listAssets),
  getAsset: createController(service.getAsset),
  saveAsset: createController(service.saveAsset),
  setStatus: createController(service.setStatus),
};
