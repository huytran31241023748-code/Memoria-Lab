const { AppError } = require('../../utils/app-error');
const { getOrder } = require('./query.validator');
// Khách chỉ được gửi trường reason (1–1000 ký tự sau khi bỏ khoảng trắng). Trường khác như user_id
// bị từ chối để danh tính luôn lấy từ phiên đăng nhập.
function cancelOrder(input) {
  const {userId,orderId}=getOrder(input);
  if (!input.body || typeof input.body !== 'object' || Array.isArray(input.body) || Object.keys(input.body).some(key=>key!=='reason')) throw new AppError(400,'CANCEL_INPUT_INVALID','Thông tin không hợp lệ.');
  const reason=typeof input.body.reason==='string' ? input.body.reason.trim() : '';
  if (!reason || reason.length>1000) throw new AppError(400,'CANCEL_REASON_INVALID','Nhập lý do từ 1 đến 1000 ký tự.');
  return {userId,orderId,reason};
}

// Admin: reason bắt buộc khi từ chối, tùy chọn khi duyệt (nếu gửi thì cũng phải 1–1000 ký tự).
// request_id là history_id của yêu cầu đang chờ; để trống khi yêu cầu chưa có dòng lịch sử (xem service).
function resolveCancel(input, { requireReason = false } = {}) {
  const { userId, role, orderId } = getOrder(input);
  if (role !== 'admin') throw new AppError(403, 'FORBIDDEN', 'Không có quyền.');
  const body = input.body ?? {};
  if (typeof body !== 'object' || Array.isArray(body) || Object.keys(body).some(key => !['reason', 'request_id'].includes(key))) {
    throw new AppError(400, 'CANCEL_INPUT_INVALID', 'Thông tin không hợp lệ.');
  }
  const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
  if ((requireReason || body.reason !== undefined) && (!reason || reason.length > 1000)) {
    throw new AppError(400, 'CANCEL_REASON_INVALID', 'Nhập lý do từ 1 đến 1000 ký tự.');
  }
  if (body.request_id !== undefined && (!Number.isInteger(body.request_id) || body.request_id < 1 || body.request_id > 2147483647)) {
    throw new AppError(400, 'CANCEL_INPUT_INVALID', 'Mã yêu cầu hủy không hợp lệ.');
  }
  return { userId, orderId, reason, requestId: body.request_id ?? null };
}

module.exports = { cancelOrder, resolveCancel };
