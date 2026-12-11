const service = require("../../services/memories/content.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  getEditorMemory: createController(service.getEditorMemory),
  createMemory: createController(service.createMemory),
  updateMemory: createController(service.updateMemory),
  disableMemory: createController(service.disableMemory),
  receiveMemoryPhoto: createController(service.receiveMemoryPhoto),
  completeMemoryPhoto: createController(service.completeMemoryPhoto),
};
