// Controller xử lý yêu cầu kiểm tra nội dung tệp tải lên.
const service = require("../../services/uploads/validation.service");
const { createController } = require("../../utils/create-controller");
// Ánh xạ hàm kiểm tra nội dung tệp từ service vào controller dùng chung.
module.exports = {
  validateFileContent: createController(service.validateFileContent),
};
