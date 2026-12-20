const service = require("../../services/admin/order-list.service");
const { createController } = require("../../utils/create-controller");
// Chuyển yêu cầu lấy danh sách đơn hàng của Admin đến service xử lý bộ lọc và phân trang.
module.exports = {
  listAdminOrders: createController(service.listAdminOrders),
};
