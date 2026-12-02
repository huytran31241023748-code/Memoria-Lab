const service = require("../../services/memories/content.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  createMemory: createController(service.createMemory),
  updateMemory: createController(service.updateMemory),
  disableMemory: createController(service.disableMemory),
};
