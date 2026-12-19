const service = require("../../services/designs/preview.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  // Dùng bộ chuyển tiếp chung để gọi service tạo preview thiết kế.
  createDesignPreview: createController(service.createDesignPreview),
};
