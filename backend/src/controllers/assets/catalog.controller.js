const service = require("../../services/assets/catalog.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  listAssets: createController(service.listAssets),
  resolveSticker: createController(service.resolveSticker),
};
