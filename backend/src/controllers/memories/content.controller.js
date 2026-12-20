const service = require("../../services/memories/content.service");
const { createController } = require("../../utils/create-controller");
// Các thao tác này dùng phiên của khách và do dịch vụ kiểm tra quyền đối với dòng đơn hoặc trang kỷ niệm.
module.exports = {
  getEditorMemory: createController(service.getEditorMemory),
  createMemory: createController(service.createMemory),
  updateMemory: createController(service.updateMemory),
  disableMemory: createController(service.disableMemory),
  receiveMemoryPhoto: createController(service.receiveMemoryPhoto),
  completeMemoryPhoto: createController(service.completeMemoryPhoto),
};
