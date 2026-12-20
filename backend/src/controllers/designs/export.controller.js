const service = require("../../services/designs/export.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  // Chuyển yêu cầu xuất của HTTP controller sang service xử lý nghiệp vụ.
  exportDesign: createController(service.exportDesign),
};
