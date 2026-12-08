const service = require("../../services/orders/state.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  transitionOrder: createController(service.transitionOrder),
};
