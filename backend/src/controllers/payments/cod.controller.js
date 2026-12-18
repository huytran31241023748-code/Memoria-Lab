const service = require("../../services/payments/cod.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  // POST /api/payments/cod (route chỉ cho khách hàng): đăng ký thu COD cho đơn của chính khách.
  // Gọi lặp trả bản ghi sẵn có, không tạo trùng; payment_status vẫn là unpaid cho tới khi thu tiền.
  registerCod: createController(service.registerCod),
  // Xác nhận thu COD dành cho Admin, hiện chưa gắn route HTTP. Chỉ nhận khi lô hàng đã delivered;
  // thu đủ thì đơn thành paid, số tiền lệch thì chuyển needs_review và bắt buộc ghi nguyên nhân.
  recordCodCollection: createController(service.recordCodCollection),
};
