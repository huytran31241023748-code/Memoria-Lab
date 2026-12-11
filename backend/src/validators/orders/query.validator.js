const { AppError } = require("../../utils/app-error");
const { requireUser } = require("../cart/items.validator");
// Quyên: đọc đơn của tài khoản đang đăng nhập. Danh tính chỉ lấy từ phiên (req.user), không từ query/body.

function listOrders(input) {
  return { userId: requireUser(input) };
}

function getOrder(input) {
  const userId = requireUser(input);
  const raw = input?.params?.orderId;
  const orderId = typeof raw === "string" && /^\d+$/.test(raw) ? Number(raw) : raw;
  if (!Number.isSafeInteger(orderId) || orderId <= 0 || orderId > 2147483647) {
    throw new AppError(404, "ORDER_NOT_FOUND", "Không tìm thấy đơn hàng.");
  }
  return { userId, role: input.user.role, orderId };
}

module.exports = { listOrders, getOrder };
