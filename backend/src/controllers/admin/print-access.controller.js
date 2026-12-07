const service = require("../../services/admin/print-access.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  readApprovedPrint: createController(service.readApprovedPrint),
};
