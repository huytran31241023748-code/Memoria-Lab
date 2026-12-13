const service = require("../../services/orders/cancellation.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  cancelOrder: createController(service.cancelOrder),
  approveCancel: createController(service.approveCancel),
  rejectCancel: createController(service.rejectCancel),
  cancelUnpaid: createController(service.cancelUnpaid),
};
