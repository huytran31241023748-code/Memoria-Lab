const service = require("../../services/orders/revisions.service");
const { createController } = require("../../utils/create-controller");
// Tiếp nhận yêu cầu gửi bản chỉnh sửa của đơn hàng và chuyển đến service xử lý tương ứng.
module.exports = {
  submitOrderRevision: createController(service.submitOrderRevision),
};
