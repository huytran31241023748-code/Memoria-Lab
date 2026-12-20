// Controller xử lý yêu cầu gửi email xác nhận đơn hàng.
const service = require("../../services/orders/confirmation-email.service");
const { createController } = require("../../utils/create-controller");
// Ánh xạ hàm xử lý từ service vào controller dùng chung.
module.exports = {
  sendOrderConfirmation: createController(service.sendOrderConfirmation),
};
