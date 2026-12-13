const { AppError } = require('../../utils/app-error');
const validator = require('../../validators/orders/cancellation.validator');
const db = require('../../models/payments/db-session.model');
const paymentOrder = require('../../models/payments/order-payment.model');
const attempts = require('../../models/payments/attempt.model');
const orders = require('../../models/orders/order.model');
const history = require('../../models/orders/state-history.model');
const vouchers = require('../vouchers/usage.service');
async function cancelUnpaid(command) {
  const {userId,orderId}=require('../../validators/orders/query.validator').getOrder(command);
  if (command.user.role !== 'customer') throw new AppError(403,'FORBIDDEN','Không có quyền.');
  if (!command.body || typeof command.body !== 'object' || Array.isArray(command.body) || Object.keys(command.body).length) throw new AppError(400,'CANCEL_INPUT_INVALID','Thông tin không hợp lệ.');
  return db.runInTransaction(command.transaction,async tx=>{
    const order=await paymentOrder.findOrderForPayment({orderId,lock:true},tx);
    if (!order || order.user_id!==userId) throw new AppError(404,'ORDER_NOT_FOUND','Không tìm thấy đơn hàng.');
    if (order.order_status!=='awaiting_payment' || order.payment_method!=='VNPAY' || order.payment_status!=='unpaid' || order.cancel_reason) throw new AppError(409,'CANCEL_UNAVAILABLE','Không thể hủy đơn ở trạng thái hiện tại.');
    if (!await orders.updateOrderStatus({orderId,fromStatus:'awaiting_payment',toStatus:'cancelled'},tx)) throw new AppError(409,'ORDER_CHANGED','Đơn đã thay đổi.');
    await vouchers.releaseVoucherUsage(tx,{orderId,actorUserId:userId,reason:'Khách hủy đơn chờ thanh toán'});
    await history.insertOrderStateEvent({orderId,fromStatus:'awaiting_payment',toStatus:'cancelled',actorType:'customer',actorUserId:userId,reason:'Khách hủy đơn chờ thanh toán'},tx);
    return {order_id:orderId,order_status:'cancelled',payment_status:'unpaid'};
  });
}
async function cancelOrder(command) {
  const input=validator.cancelOrder(command);
  return db.runInTransaction(command.transaction,async tx=>{
    const order=await paymentOrder.findOrderForPayment({orderId:input.orderId,lock:true},tx);
    if (!order || order.user_id!==input.userId) throw new AppError(404,'ORDER_NOT_FOUND','Không tìm thấy đơn hàng.');
    if (order.order_status !== 'approved' || order.payment_status !== 'paid' || order.cancel_reason) throw new AppError(409,'CANCEL_UNAVAILABLE','Đơn không thể yêu cầu hủy hoặc đã có yêu cầu.');
    const request=await db.createRequest(tx);request.input('orderId',db.sql.Int,input.orderId);request.input('reason',db.sql.NVarChar(1000),input.reason);
    await request.query('UPDATE dbo.orders SET cancel_reason=@reason, updated_at=SYSUTCDATETIME() WHERE order_id=@orderId');
    return {order_id:input.orderId,cancel_request:{status:'pending',reason:input.reason}};
  });
}
async function approveCancel(command) {
  if (!command.user || !Number.isSafeInteger(command.user.id) || command.user.id < 1) throw new AppError(401,'AUTH_REQUIRED','Vui lòng đăng nhập.');
  if (command.user.role!=='admin') throw new AppError(403,'FORBIDDEN','Không có quyền.');
  const raw=command.params?.orderId;const orderId=typeof raw==='string' && /^\d+$/.test(raw)?Number(raw):raw;
  if (!Number.isSafeInteger(orderId) || orderId<1 || orderId>2147483647) throw new AppError(400,'ORDER_ID_INVALID','Mã đơn không hợp lệ.');
  return db.runInTransaction(command.transaction,async tx=>{
    const order=await paymentOrder.findOrderForPayment({orderId,lock:true},tx);
    if(!order) throw new AppError(404,'ORDER_NOT_FOUND','Không tìm thấy đơn hàng.');
    if (order.order_status !== 'approved' || !order.cancel_reason) throw new AppError(409,'CANCEL_UNAVAILABLE','Không có yêu cầu hủy hợp lệ.');
    if (order.payment_status !== 'paid') throw new AppError(409,'PAYMENT_UNDER_REVIEW','Thanh toán cần đối soát trước khi xử lý.');
    if (await attempts.findReusablePendingAttempt({orderId,now:new Date()},tx)) throw new AppError(409,'PAYMENT_ATTEMPT_PENDING','Giao dịch còn hiệu lực, vui lòng chờ đối soát.');
    if(!await orders.updateOrderStatus({orderId,fromStatus:order.order_status,toStatus:'cancelled'},tx)) throw new AppError(409,'ORDER_CHANGED','Đơn đã thay đổi.');
    await vouchers.releaseVoucherUsage(tx,{orderId,actorUserId:command.user.id,reason:order.cancel_reason});
    await history.insertOrderStateEvent({orderId,fromStatus:order.order_status,toStatus:'cancelled',actorType:'admin',actorUserId:command.user.id,reason:order.cancel_reason},tx);
    return {order_id:orderId,order_status:'cancelled',refund_manual:order.payment_status==='paid'};
  });
}
module.exports = { cancelOrder, approveCancel, cancelUnpaid };
