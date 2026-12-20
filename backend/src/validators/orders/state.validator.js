const { AppError } = require('../../utils/app-error');
function transitionOrder(input) {
  if (!input?.user || !Number.isSafeInteger(input.user.id) || input.user.id < 1) throw new AppError(401, 'AUTH_REQUIRED', 'Vui lòng đăng nhập.');
  if (input.user.role !== 'admin') throw new AppError(403, 'FORBIDDEN', 'Không có quyền.');
  const raw = input.params?.orderId;
  const orderId = typeof raw === 'string' && /^\d+$/.test(raw) ? Number(raw) : raw;
  if (!Number.isSafeInteger(orderId) || orderId < 1 || orderId > 2147483647) throw new AppError(400, 'ORDER_ID_INVALID', 'Mã đơn không hợp lệ.');
  // Chỉ nhận trường status với một trong các trạng thái đích mà Admin được phép gửi.
  const toStatus = input.body?.status;
  if (!['in_production','handed_over','completed'].includes(toStatus) || Object.keys(input.body || {}).some(key => key !== 'status')) throw new AppError(400, 'ORDER_STATUS_INVALID', 'Trạng thái không hợp lệ.');
  return {actorUserId: input.user.id, orderId, toStatus};
}
module.exports = { transitionOrder };
