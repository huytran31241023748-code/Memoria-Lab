const service = require("../../services/designs/preview.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  createDesignPreview: createController(service.createDesignPreview),
};
