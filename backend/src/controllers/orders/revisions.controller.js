const service = require("../../services/orders/revisions.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  submitOrderRevision: createController(service.submitOrderRevision),
};
