const service = require("../../services/admin/design-approval.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  approveDesign: createController(service.approveDesign),
  requestDesignRevision: createController(service.requestDesignRevision),
};
