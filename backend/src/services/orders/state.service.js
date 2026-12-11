const { notImplemented } = require("../../utils/app-error");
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

// Chuyển trạng thái do Admin (sản xuất/giao/hủy) — làm cùng màn đơn Admin, chưa thực hiện.
async function transitionOrder(command) {
  throw notImplemented("kiểm tra quyền/điều kiện chuyển trạng thái đơn");
}

module.exports = { transitionOrder, moveOrderAfterPaymentSuccess, ORDER_STATUS_LABELS };
