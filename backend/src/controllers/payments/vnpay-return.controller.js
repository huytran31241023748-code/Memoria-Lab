const service = require("../../services/payments/vnpay-return.service");
const { createController } = require("../../utils/create-controller");
// GET /api/payments/vnpay/return: trang khách quay về sau khi thanh toán. Chỉ đọc: xác minh chữ ký rồi
// hiển thị trạng thái lấy từ DB, không ghi paid. Ghi nhận thanh toán chỉ do IPN thực hiện, vì Return đi qua
// trình duyệt của khách và có thể bị tải lại nhiều lần; gọi lặp với cùng tham số không đổi dữ liệu.
module.exports = {
  readVnpayReturn: createController(service.readVnpayReturn),
};
