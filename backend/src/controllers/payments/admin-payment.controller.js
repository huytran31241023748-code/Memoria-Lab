const service = require("../../services/payments/admin-payment.service");
const { createController } = require("../../utils/create-controller");
// Màn Admin Thanh toán chỉ đọc: route yêu cầu vai trò admin và service kiểm tra lại quyền.
// Không có thao tác đánh dấu "đã thanh toán" thủ công; đơn VNPay chỉ thành paid khi IPN hợp lệ ghi nhận.
module.exports = {
  listAdminPayments: createController(service.listAdminPayments),
  getAdminPaymentDetail: createController(service.getAdminPaymentDetail),
};
