const service = require("../../services/shipping/tracking.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  // GET /api/shipping/:orderId: chủ đơn hoặc Admin xem lô vận chuyển; ID nhân viên nội bộ chỉ trả cho Admin.
  getShipment: createController(service.getShipment),
  // Không gắn route trực tiếp: Admin cập nhật qua PATCH /api/shipping/admin/:orderId (admin-shipment.controller).
  updateShipment: createController(service.updateShipment),
};
