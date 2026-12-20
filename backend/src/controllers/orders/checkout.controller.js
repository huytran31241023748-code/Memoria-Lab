const service = require("../../services/orders/checkout.service");
const { createController } = require("../../utils/create-controller");
// Chuyển yêu cầu đặt hàng đến checkout service để xử lý nghiệp vụ tạo đơn.
module.exports = {
  createOrder: createController(service.createOrder),
};
