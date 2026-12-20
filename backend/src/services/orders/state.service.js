const { AppError } = require("../../utils/app-error");
const db = require('../../models/payments/db-session.model');
const paymentOrder = require('../../models/payments/order-payment.model');
const shipmentModel = require('../../models/shipping/shipment.model');
const itemModel = require('../../models/orders/order-item.model');
const lineCheck = require('../cart/line-check.service');
const validator = require('../../validators/orders/state.validator');
const orderModel = require("../../models/orders/order.model");
const historyModel = require("../../models/orders/state-history.model");
const voucherUsage = require("../vouchers/usage.service");
// Quyên: chuyển trạng thái đơn.
// QUY TẮC THIẾT KẾ 10/12: bỏ duyệt thiết kế, bỏ COD, chỉ VNPay Sandbox.
// Trạng thái thanh toán (orders.payment_status) do Vũ Huy ghi; trạng thái xử lý (orders.order_status) do Quyên ghi.
// Hai trạng thái hiển thị riêng, không gộp thành một nhãn (QUY TẮC 12.1).

// Tên hiển thị của trạng thái xử lý đơn theo scope mới. Giá trị lưu vẫn dùng bộ mã của create-tables.sql,
// không đổi CHECK: "approved" nay có nghĩa "Đã thanh toán, chờ sản xuất" (không còn bước Admin duyệt).
const ORDER_STATUS_LABELS = {
  awaiting_payment: "Chờ thanh toán",
  approved: "Chờ sản xuất",
  in_production: "Đang sản xuất",
  handed_over: "Đang giao hàng",
  completed: "Hoàn thành",
  cancelled: "Đã hủy",
  // Hai mã cũ của bước duyệt; đơn mới không dùng nữa, giữ nhãn để đọc dữ liệu cũ nếu có.
  pending_review: "Chờ sản xuất",
  needs_revision: "Chờ sản xuất",
};

// Gọi trong CÙNG transaction ghi nhận thanh toán thành công của Vũ Huy (IPN VNPay, ngay sau markOrderPaidOnce).
// - Đơn awaiting_payment → approved ("Chờ sản xuất"); thiết kế của đơn từ đây coi là "Đã đặt hàng" và bị khóa.
// - Lượt voucher reserved → consumed (hàm của Cường).
// - Ghi lịch sử, người thực hiện là hệ thống.
// Gọi lặp không chuyển thêm và không trừ voucher thêm lần nữa.
async function moveOrderAfterPaymentSuccess(transaction, { orderId }) {
  const moved = await orderModel.updateOrderStatus(
    { orderId, fromStatus: "awaiting_payment", toStatus: "approved" }, transaction);
  if (!moved) return { moved: false };
  await voucherUsage.consumeVoucherUsage(transaction, { orderId });
  await historyModel.insertOrderStateEvent({
    orderId,
    fromStatus: "awaiting_payment",
    toStatus: "approved",
    actorType: "system",
    actorUserId: null,
    reason: "VNPay xác nhận thanh toán thành công",
  }, transaction);
  return { moved: true };
}

async function transitionOrder(command) {
  const input = validator.transitionOrder(command);
  return db.runInTransaction(command.transaction, async transaction => {
    const order = await paymentOrder.findOrderForPayment({orderId:input.orderId,lock:true}, transaction);
    if (!order) throw new AppError(404, 'ORDER_NOT_FOUND', 'Không tìm thấy đơn hàng.');
    if (order.cancel_reason) throw new AppError(409, 'ORDER_CANCEL_REQUESTED', 'Đơn đang có yêu cầu hủy.');
    // Chỉ cho chuyển từ đúng bước liền trước khi đơn đã thanh toán, không có yêu cầu hủy đang chờ.
    const previous = {in_production:'approved',handed_over:'in_production',completed:'handed_over'}[input.toStatus];
    if (order.order_status !== previous) throw new AppError(409, 'ORDER_TRANSITION_INVALID', 'Trạng thái đơn không phù hợp.');
    if (order.payment_method !== 'VNPAY' || order.payment_status !== 'paid') throw new AppError(409, 'ORDER_NOT_PAID', 'Đơn chưa được xác nhận thanh toán.');
    // Bắt đầu sản xuất cần đúng bản thiết kế hoặc thành phẩm của từng dòng. Bàn giao và hoàn tất dựa vào trạng thái vận chuyển.
    if (input.toStatus === 'in_production') {
      const items = await itemModel.findItemsOfOrder({orderId:input.orderId}, transaction);
      const components = await itemModel.findComponentsOfOrder({orderId:input.orderId}, transaction);
      if (!items.length) throw new AppError(409, 'ORDER_ITEMS_MISSING', 'Đơn chưa có sản phẩm.');
      for (const item of items) {
        if (item.product_id === 7) {
          if (item.print_file_status !== 'ready') {
            throw new AppError(409, 'DESIGN_QR_PRINT_NOT_READY', 'Bản in đã ghép QR của sản phẩm trong đơn chưa sẵn sàng hoặc không hợp lệ.');
          }
          continue;
        }
        if (item.product_id === 8) {
          await lineCheck.requireComboComponents({userId:order.user_id, productId:item.product_id, comboGroupId:item.combo_group_id, components:components.filter(c => c.order_item_id === item.order_item_id).map(c => ({componentNo:c.component_no,designId:c.design_id,versionId:c.version_id}))}, transaction);
        } else {
          await lineCheck.requireReadyDesign({userId:order.user_id, productId:item.product_id, designId:item.design_id, versionId:item.version_id, comboGroupId:item.combo_group_id}, transaction);
        }
      }
    } else {
      const shipment = await shipmentModel.findShipment({orderId:input.orderId,lock:true}, transaction);
      const acceptable = input.toStatus === 'handed_over' ? ['shipping','delivered'] : ['delivered'];
      if (!shipment || !acceptable.includes(shipment.status)) throw new AppError(409, 'SHIPMENT_NOT_READY', 'Trạng thái vận chuyển chưa phù hợp.');
    }
    const moved = await orderModel.updateOrderStatus({orderId:input.orderId,fromStatus:previous,toStatus:input.toStatus}, transaction);
    if (!moved) throw new AppError(409, 'ORDER_CHANGED', 'Đơn đã thay đổi, vui lòng tải lại.');
    await historyModel.insertOrderStateEvent({orderId:input.orderId,fromStatus:previous,toStatus:input.toStatus,actorType:'admin',actorUserId:input.actorUserId}, transaction);
    return {order_id:input.orderId,order_status:input.toStatus};
  });
}

module.exports = { transitionOrder, moveOrderAfterPaymentSuccess, ORDER_STATUS_LABELS };
