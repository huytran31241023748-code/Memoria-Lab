const service = require("../../services/orders/state.service");
const { createController } = require("../../utils/create-controller");
// Chuyển yêu cầu thay đổi trạng thái đơn hàng đến service để kiểm tra điều kiện chuyển bước và cập nhật dữ liệu.
module.exports = {
  transitionOrder: createController(service.transitionOrder),
};
