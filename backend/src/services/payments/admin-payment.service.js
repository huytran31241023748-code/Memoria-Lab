const { AppError } = require("../../utils/app-error");
const model = require("../../models/payments/admin-payment.model");
const validator = require("../../validators/payments/admin-payment.validator");
// Vũ Huy: dữ liệu cho màn Admin Thanh toán (Cường gắn vào khung Admin).
// CHỈ ĐỌC. Admin không có thao tác đặt "đã thanh toán": chỉ IPN hợp lệ mới ghi nhận paid.

function requireAdmin(user) {
  if (!user) throw new AppError(401, "AUTH_REQUIRED", "Vui lòng đăng nhập để tiếp tục.");
  if (user.role !== "admin") throw new AppError(403, "FORBIDDEN", "Chỉ Admin được xem thanh toán.");
}

// GET /api/payments/admin
async function listAdminPayments(command) {
  requireAdmin(command?.user);
  const filters = validator.listAdminPayments(command);
  const { total, items } = await model.listPaymentOrders(filters);
  return {
    items,
    page: filters.page,
    page_size: filters.pageSize,
    total,
    total_pages: Math.max(1, Math.ceil(total / filters.pageSize)),
  };
}

// GET /api/payments/admin/:orderId — chi tiết đơn, mọi lần thử và nhật ký nhận kết quả.
async function getAdminPaymentDetail(command) {
  requireAdmin(command?.user);
  const { orderId } = validator.getAdminPaymentDetail(command);
  const order = await model.findPaymentOrder({ orderId });
  if (!order || order.payment_method !== "VNPAY") throw new AppError(404, "ORDER_NOT_FOUND", "Không tìm thấy đơn thanh toán VNPay.");
  const [attempts, events] = await Promise.all([model.listOrderAttempts({ orderId }), model.listOrderEvents({ orderId })]);
  return { order, attempts, events };
}

module.exports = { listAdminPayments, getAdminPaymentDetail };
