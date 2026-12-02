const service = require("../../services/designs/persistence.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  createDesign: createController(service.createDesign),
  getDesign: createController(service.getDesign),
  updateDesign: createController(service.updateDesign),
};
