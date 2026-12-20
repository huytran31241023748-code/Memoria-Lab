const service = require("../../services/payments/signature.service");
const { createController } = require("../../utils/create-controller");
// Xác minh chữ ký VNPay (HMAC-SHA512) được Return URL và IPN gọi trực tiếp ở tầng service trước khi
// đọc hoặc ghi kết quả; chữ ký sai thì bên gọi phải từ chối. Hiện không có route HTTP nào gắn hàm này.
module.exports = {
  verifyVnpaySignature: createController(service.verifyVnpaySignature),
};
