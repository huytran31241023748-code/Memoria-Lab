const service = require("../../services/designs/versions.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  saveDesignVersion: createController(service.saveDesignVersion),
};
