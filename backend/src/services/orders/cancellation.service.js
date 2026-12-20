const { AppError } = require('../../utils/app-error');
const validator = require('../../validators/orders/cancellation.validator');
const db = require('../../models/payments/db-session.model');
const paymentOrder = require('../../models/payments/order-payment.model');
const attempts = require('../../models/payments/attempt.model');
const orders = require('../../models/orders/order.model');
const history = require('../../models/orders/state-history.model');
const vouchers = require('../vouchers/usage.service');

// cancel_reason khác NULL nghĩa là đơn đang có yêu cầu hủy chờ xử lý (state.service chặn chuyển trạng thái
// khi còn yêu cầu); đặt về NULL khi Admin từ chối. Hàm này không đổi order_status.
async function setPendingReason(orderId, reason, transaction) {
  const request = await db.createRequest(transaction);
  request.input('orderId', db.sql.Int, orderId);
  request.input('reason', db.sql.NVarChar(1000), reason);
  await request.query('UPDATE dbo.orders SET cancel_reason=@reason, updated_at=SYSUTCDATETIME() WHERE order_id=@orderId');
}

// Yêu cầu hủy chỉ áp dụng cho đơn approved nên lịch sử ghi approved → cancel_requested, dù order_status
// thực tế không đổi. history_id trả về được dùng làm mã yêu cầu (request_id) khi Admin xử lý.
function recordRequest(orderId, userId, reason, transaction) {
  return history.insertOrderStateEvent({
    orderId, fromStatus: 'approved', toStatus: 'cancel_requested',
    actorType: 'customer', actorUserId: userId, reason,
  }, transaction);
}
async function cancelUnpaid(command) {
  const {userId,orderId}=require('../../validators/orders/query.validator').getOrder(command);
  if (command.user.role !== 'customer') throw new AppError(403,'FORBIDDEN','Không có quyền.');
  // Hủy ngay không nhận dữ liệu trong body: danh tính lấy từ phiên, mã đơn lấy từ đường dẫn.
  if (!command.body || typeof command.body !== 'object' || Array.isArray(command.body) || Object.keys(command.body).length) throw new AppError(400,'CANCEL_INPUT_INVALID','Thông tin không hợp lệ.');
  return db.runInTransaction(command.transaction,async tx=>{
    const order=await paymentOrder.findOrderForPayment({orderId,lock:true},tx);
    if (!order || order.user_id!==userId) throw new AppError(404,'ORDER_NOT_FOUND','Không tìm thấy đơn hàng.');
    // Chỉ đơn VNPay chưa trả tiền và chưa có yêu cầu hủy mới được hủy ngay (chưa có tiền phải hoàn).
    // Đơn đã có tiền hoặc đang đối soát (payment_status khác unpaid) không đi qua luồng này.
    if (order.order_status!=='awaiting_payment' || order.payment_method!=='VNPAY' || order.payment_status!=='unpaid' || order.cancel_reason) throw new AppError(409,'CANCEL_UNAVAILABLE','Không thể hủy đơn ở trạng thái hiện tại.');
    // Cập nhật có điều kiện theo trạng thái cũ: nếu đơn vừa bị luồng khác đổi trạng thái thì báo ORDER_CHANGED.
    if (!await orders.updateOrderStatus({orderId,fromStatus:'awaiting_payment',toStatus:'cancelled'},tx)) throw new AppError(409,'ORDER_CHANGED','Đơn đã thay đổi.');
    await vouchers.releaseVoucherUsage(tx,{orderId,actorUserId:userId,reason:'Khách hủy đơn chờ thanh toán'});
    await history.insertOrderStateEvent({orderId,fromStatus:'awaiting_payment',toStatus:'cancelled',actorType:'customer',actorUserId:userId,reason:'Khách hủy đơn chờ thanh toán'},tx);
    return {order_id:orderId,order_status:'cancelled',payment_status:'unpaid'};
  });
}
async function cancelOrder(command) {
  const input=validator.cancelOrder(command);
  if (command.user.role !== 'customer') throw new AppError(403, 'FORBIDDEN', 'Không có quyền.');
  return db.runInTransaction(command.transaction,async tx=>{
    const order=await paymentOrder.findOrderForPayment({orderId:input.orderId,lock:true},tx);
    if (!order || order.user_id!==input.userId) throw new AppError(404,'ORDER_NOT_FOUND','Không tìm thấy đơn hàng.');
    // Chỉ đơn đã thanh toán và đang ở approved (chưa vào sản xuất) mới được gửi yêu cầu; mỗi đơn chỉ có
    // một yêu cầu đang chờ. Gửi yêu cầu chỉ ghi cancel_reason và lịch sử, chưa hủy đơn.
    if (order.order_status !== 'approved' || order.payment_status !== 'paid' || order.cancel_reason) throw new AppError(409,'CANCEL_UNAVAILABLE','Đơn không thể yêu cầu hủy hoặc đã có yêu cầu.');
    await setPendingReason(input.orderId, input.reason, tx);
    const requestId = await recordRequest(input.orderId, input.userId, input.reason, tx);
    return {order_id:input.orderId,cancel_request:{status:'pending',request_id:requestId,reason:input.reason}};
  });
}

// Admin duyệt (reject = false) hoặc từ chối (reject = true) yêu cầu hủy, trong cùng transaction có khóa đơn.
async function resolveCancel(command, reject) {
  const { orderId, userId, requestId, reason } = validator.resolveCancel(command, { requireReason: reject });
  return db.runInTransaction(command.transaction,async tx=>{
    const order=await paymentOrder.findOrderForPayment({orderId,lock:true},tx);
    if(!order) throw new AppError(404,'ORDER_NOT_FOUND','Không tìm thấy đơn hàng.');
    if (order.order_status !== 'approved' || !order.cancel_reason) throw new AppError(409,'CANCEL_UNAVAILABLE','Không có yêu cầu hủy hợp lệ.');
    // request_id phải khớp yêu cầu đang chờ mới nhất để Admin không xử lý nhầm một yêu cầu cũ
    // (khách có thể gửi lại sau lần bị từ chối). pendingId = null khi đơn có cancel_reason nhưng lịch sử
    // thiếu dòng cancel_requested tương ứng; khi đó client gửi request_id rỗng và service bổ sung dòng
    // yêu cầu trước khi ghi quyết định để lịch sử đủ cặp yêu cầu – quyết định.
    const latest = await history.findLatestCancelRequestEvent({ orderId }, tx);
    const pendingId = latest?.to_status === 'cancel_requested' ? latest.history_id : null;
    if (requestId !== pendingId) {
      throw new AppError(409, 'CANCEL_REQUEST_CHANGED', 'Yêu cầu hủy đã thay đổi. Vui lòng tải lại đơn.');
    }
    // Từ chối: xóa cancel_reason để đơn tiếp tục quy trình bình thường, order_status giữ nguyên.
    if (reject) {
      if (pendingId === null) await recordRequest(orderId, order.user_id, order.cancel_reason, tx);
      await setPendingReason(orderId, null, tx);
      await history.insertOrderStateEvent({
        orderId, fromStatus: 'approved', toStatus: 'cancel_rejected', actorType: 'admin', actorUserId: userId, reason,
      }, tx);
      return { order_id: orderId, order_status: order.order_status, cancel_request: { status: 'rejected', decision_reason: reason } };
    }
    // Chỉ duyệt hủy khi tiền đã được ghi nhận chắc chắn: đơn đang đối soát, hoặc còn lần thử VNPay chưa hết
    // hạn (kết quả IPN có thể còn tới), thì chờ đối soát trước để không hủy đơn rồi mới nhận thanh toán.
    if (order.payment_status !== 'paid') throw new AppError(409,'PAYMENT_UNDER_REVIEW','Thanh toán cần đối soát trước khi xử lý.');
    if (await attempts.findReusablePendingAttempt({orderId,now:new Date()},tx)) throw new AppError(409,'PAYMENT_ATTEMPT_PENDING','Giao dịch còn hiệu lực, vui lòng chờ đối soát.');
    if (pendingId === null) await recordRequest(orderId, order.user_id, order.cancel_reason, tx);
    if(!await orders.updateOrderStatus({orderId,fromStatus:order.order_status,toStatus:'cancelled'},tx)) throw new AppError(409,'ORDER_CHANGED','Đơn đã thay đổi.');
    await vouchers.releaseVoucherUsage(tx,{orderId,actorUserId:userId,reason:order.cancel_reason});
    await history.insertOrderStateEvent({orderId,fromStatus:order.order_status,toStatus:'cancelled',actorType:'admin',actorUserId:userId,reason:reason || order.cancel_reason},tx);
    // Hệ thống không gọi hoàn tiền qua VNPay: refund_manual báo cửa hàng phải hoàn tiền thủ công cho khách.
    return {order_id:orderId,order_status:'cancelled',refund_manual:order.payment_status==='paid'};
  });
}
const approveCancel = command => resolveCancel(command, false);
const rejectCancel = command => resolveCancel(command, true);

module.exports = { cancelOrder, approveCancel, rejectCancel, cancelUnpaid };
