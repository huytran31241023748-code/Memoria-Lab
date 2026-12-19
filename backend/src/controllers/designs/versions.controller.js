const service = require("../../services/designs/versions.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  // Chuyển yêu cầu lưu phiên bản mới tới service phiên bản thiết kế.
  saveDesignVersion: createController(service.saveDesignVersion),
};
