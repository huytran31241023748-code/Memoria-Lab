// Kiểm tra quyền Admin và bộ chọn dòng/thành phần; không tự chọn file khi thiếu định danh công việc.
const { AppError } = require('../../utils/app-error');
const fail = () => { throw new AppError(400, 'PRINT_INPUT_INVALID', 'Thông tin công việc sản xuất không hợp lệ.'); };
function requireAdmin(command) {
  if (!command?.user?.id) throw new AppError(401, 'AUTH_REQUIRED', 'Vui lòng đăng nhập.');
  if (command.user.role !== 'admin') throw new AppError(403, 'FORBIDDEN', 'Chỉ Admin được truy cập file sản xuất.');
}
function integer(value) {
  if (!/^[1-9]\d*$/.test(String(value)) || !Number.isSafeInteger(Number(value)) || Number(value) > 2147483647) fail();
  return Number(value);
}
function selection(command) {
  requireAdmin(command);
  const query = command.query || {};
  if (Object.keys(query).some(k => !['item_id', 'component_no'].includes(k))) fail();
  // SP8 có hai thành phần; null dành cho dòng đơn một mặt, không mặc định chọn thành phần thứ nhất.
  const componentNo = query.component_no === undefined ? null : integer(query.component_no);
  if (componentNo !== null && ![1, 2].includes(componentNo)) fail();
  return { orderId: integer(command.params?.orderId), itemId: integer(query.item_id), componentNo };
}
function list(command) {
  requireAdmin(command);
  const query = command.query || {};
  if (Object.keys(query).some(k => !['q', 'page', 'page_size', 'file_status', 'production_status', 'payment_status'].includes(k))) fail();
  const { q = '', file_status = '', production_status = '', payment_status = '' } = query;
  if (typeof q !== 'string' || q.length > 200 ||
      !['', 'ready', 'missing', 'processing', 'failed', 'invalid', 'blocked', 'error'].includes(file_status) ||
      !['', 'awaiting_payment', 'approved', 'in_production', 'handed_over', 'completed', 'cancelled', 'pending_review', 'needs_revision'].includes(production_status) ||
      !['', 'paid', 'unpaid', 'needs_review', 'refund_requested', 'refunded'].includes(payment_status)) fail();
  const page = integer(query.page ?? '1'), pageSize = integer(query.page_size ?? '10');
  if (pageSize > 50 || (page - 1) * pageSize > 2147483647) fail();
  return { q: q.trim(), page, pageSize, fileStatus: file_status, productionStatus: production_status, paymentStatus: payment_status };
}
module.exports = { requireAdmin, selection, list };
