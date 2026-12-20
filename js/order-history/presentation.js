export const stages = [
  ['awaiting_payment', 'Chờ thanh toán'],
  ['approved', 'Chờ sản xuất'],
  ['in_production', 'Đang in và đóng gói'],
  ['handed_over', 'Đang giao'],
  ['completed', 'Hoàn thành'],
];
const labels = new Map([...stages, ['cancelled', 'Đã hủy']]);
const shippingLabels = { not_ready: 'Chưa sẵn sàng giao', ready_to_ship: 'Chờ bàn giao', shipping: 'Đang giao', delivered: 'Đã giao', delivery_failed: 'Giao thất bại' };
const paymentLabels = { unpaid: 'Chưa thanh toán', paid: 'Đã thanh toán', needs_review: 'Đang đối soát', refund_requested: 'Đang yêu cầu hoàn tiền', refunded: 'Đã hoàn tiền' };
export function orderStage(order, shipment) {
  let key = order.order_status;
  if (['pending_review', 'needs_revision'].includes(key)) key = 'approved';
  // Thông tin đang giao không được ghi đè trạng thái đã hủy hoặc hoàn thành.
  if (!['cancelled', 'completed'].includes(key) && shipment?.status === 'shipping') key = 'handed_over';
  return { key, label: labels.get(key) || 'Đang cập nhật' };
}
export const shippingLabel = shipment => shippingLabels[shipment?.status] || 'Chưa có thông tin vận chuyển';
export const paymentLabel = order => paymentLabels[order.payment_status] || 'Chưa có thông tin thanh toán';
export function dateLabel(value) {
  const date = value ? new Date(value) : null;
  return date && Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' }).format(date) : '';
}
export const moneyLabel = value => value != null && Number.isFinite(Number(value))
  ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(value)) : '—';
export const hasReview = item => item.has_review === true || (Number.isSafeInteger(item.review_id) && item.review_id > 0);
// Chỉ cần một dòng có đánh giá để đơn hoàn thành thuộc nhóm đã đánh giá.
export const orderHasReview = order => order.order_status === 'completed' && !order.reviewUnavailable && Array.isArray(order.items) && order.items.some(hasReview);
