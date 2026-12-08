const service = require("../../services/memories/sharing.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  getSharedMemory: createController(service.getSharedMemory),
};
