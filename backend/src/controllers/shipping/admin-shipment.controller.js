const service = require("../../services/shipping/admin-shipment.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  listAdminShipments: createController(service.listAdminShipments),
  updateShipmentByAdmin: createController(service.updateShipmentByAdmin),
};
