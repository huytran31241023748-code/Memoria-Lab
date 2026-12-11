const { AppError } = require("../../utils/app-error");
const model = require("../../models/shipping/admin-shipment.model");
const validator = require("../../validators/shipping/admin-shipment.validator");
const tracking = require("./tracking.service");
// Vũ Huy: dữ liệu và thao tác cho màn Admin Vận chuyển (Cường gắn vào khung Admin).
// Cập nhật đi qua tracking.updateShipment (thứ tự trạng thái, lịch sử, khóa dòng, chống ghi đè).

function requireAdmin(user) {
  if (!user) throw new AppError(401, "AUTH_REQUIRED", "Vui lòng đăng nhập để tiếp tục.");
  if (user.role !== "admin") throw new AppError(403, "FORBIDDEN", "Chỉ Admin được quản lý vận chuyển.");
}

// GET /api/shipping/admin
async function listAdminShipments(command) {
  requireAdmin(command?.user);
  const filters = validator.listAdminShipments(command);
  const { total, items } = await model.listShipments(filters);
  return {
    items: items.map((item) => ({ ...item, allowed_next_statuses: tracking.SHIPMENT_TRANSITIONS[item.status] || [] })),
    page: filters.page,
    page_size: filters.pageSize,
    total,
    total_pages: Math.max(1, Math.ceil(total / filters.pageSize)),
  };
}

// PATCH /api/shipping/admin/:orderId — mã đơn lấy từ đường dẫn; nếu body cũng gửi order_id thì phải khớp.
async function updateShipmentByAdmin(command) {
  requireAdmin(command?.user);
  const fromPath = command?.params?.orderId;
  const body = command?.body && typeof command.body === "object" && !Array.isArray(command.body) ? command.body : null;
  if (!body) throw new AppError(400, "SHIPMENT_INPUT_INVALID", "Thiếu dữ liệu yêu cầu.");
  if (body.order_id !== undefined && String(body.order_id) !== String(fromPath)) {
    throw new AppError(400, "ORDER_ID_INVALID", "Mã đơn trong đường dẫn và dữ liệu không khớp.");
  }
  return tracking.updateShipment({ user: command.user, body: { ...body, order_id: fromPath } });
}

module.exports = { listAdminShipments, updateShipmentByAdmin };
