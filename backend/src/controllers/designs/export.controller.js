const service = require("../../services/designs/export.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  exportDesign: createController(service.exportDesign),
};
