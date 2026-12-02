const service = require("../../services/orders/snapshot.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  createOrderSnapshot: createController(service.createOrderSnapshot),
};
