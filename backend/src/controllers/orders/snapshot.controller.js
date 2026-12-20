const service = require("../../services/orders/snapshot.service");
const { createController } = require("../../utils/create-controller");
// Chuyển yêu cầu tạo bản ghi dữ liệu đơn hàng tại một thời điểm đến snapshot service.
module.exports = {
  createOrderSnapshot: createController(service.createOrderSnapshot),
};
