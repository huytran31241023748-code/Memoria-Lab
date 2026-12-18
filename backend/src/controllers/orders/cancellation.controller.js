const service = require("../../services/orders/cancellation.service");
const { createController } = require("../../utils/create-controller");
// Hai luồng hủy đơn tách riêng; điều kiện trạng thái và kiểm tra quyền nằm ở cancellation.service.
// - cancelUnpaid: khách tự hủy ngay đơn VNPay đang chờ thanh toán, đơn chuyển thẳng sang cancelled.
// - cancelOrder: đơn đã thanh toán chỉ được GỬI yêu cầu hủy; đơn giữ nguyên trạng thái cho tới khi
//   Admin duyệt (approveCancel) hoặc từ chối (rejectCancel) qua /api/admin/orders/:orderId/cancel/*.
module.exports = {
  cancelOrder: createController(service.cancelOrder),
  approveCancel: createController(service.approveCancel),
  rejectCancel: createController(service.rejectCancel),
  cancelUnpaid: createController(service.cancelUnpaid),
};
