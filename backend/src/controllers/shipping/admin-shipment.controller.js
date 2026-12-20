const service = require("../../services/shipping/admin-shipment.service");
const { createController } = require("../../utils/create-controller");
// Màn Admin Vận chuyển (route yêu cầu vai trò admin). Danh sách trả kèm allowed_next_statuses theo bảng
// chuyển trạng thái; cập nhật lấy mã đơn từ đường dẫn rồi đi qua tracking.updateShipment để áp dụng
// cùng quy tắc thứ tự trạng thái, khóa dòng và ghi lịch sử như mọi lần đổi trạng thái giao hàng.
module.exports = {
  listAdminShipments: createController(service.listAdminShipments),
  updateShipmentByAdmin: createController(service.updateShipmentByAdmin),
};
