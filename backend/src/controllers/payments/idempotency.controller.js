const service = require("../../services/payments/idempotency.service");
const { createController } = require("../../utils/create-controller");
// recordPaymentOnce chống ghi nhận lặp kết quả thanh toán: chỉ cập nhật lần thử khi trạng thái hiện tại
// còn nằm trong fromStatuses, nên IPN gửi lặp hoặc đến đồng thời chỉ được áp dụng một lần.
// Hàm được vnpay-ipn.service gọi trực tiếp trong transaction IPN; hiện không có route HTTP nào gắn hàm này.
module.exports = {
  recordPaymentOnce: createController(service.recordPaymentOnce),
};
