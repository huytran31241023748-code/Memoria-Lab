const service = require("../../services/orders/pricing.service");
const { createController } = require("../../utils/create-controller");
// Chuyển yêu cầu tính tổng giá trị đơn hàng đến pricing service để thực hiện tính toán phía máy chủ.
module.exports = {
  calculateOrderTotal: createController(service.calculateOrderTotal),
};
