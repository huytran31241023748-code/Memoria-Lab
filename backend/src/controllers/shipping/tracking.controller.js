const service = require("../../services/shipping/tracking.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  getShipment: createController(service.getShipment),
  updateShipment: createController(service.updateShipment),
};
