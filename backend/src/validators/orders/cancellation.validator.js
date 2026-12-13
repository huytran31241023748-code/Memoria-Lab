const { AppError } = require('../../utils/app-error');
const { getOrder } = require('./query.validator');
function cancelOrder(input) {
  const {userId,orderId}=getOrder(input);
  if (!input.body || typeof input.body !== 'object' || Array.isArray(input.body) || Object.keys(input.body).some(key=>key!=='reason')) throw new AppError(400,'CANCEL_INPUT_INVALID','Thông tin không hợp lệ.');
  const reason=typeof input.body.reason==='string' ? input.body.reason.trim() : '';
  if (!reason || reason.length>1000) throw new AppError(400,'CANCEL_REASON_INVALID','Nhập lý do từ 1 đến 1000 ký tự.');
  return {userId,orderId,reason};
}
module.exports = { cancelOrder };
