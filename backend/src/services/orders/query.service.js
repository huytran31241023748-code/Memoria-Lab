const { AppError } = require("../../utils/app-error");
const orderModel = require("../../models/orders/order.model");
const orderItemModel = require("../../models/orders/order-item.model");
const historyModel = require("../../models/orders/state-history.model");
const validator = require("../../validators/orders/query.validator");
const { ORDER_STATUS_LABELS } = require("./state.service");
const { ORDER_PAYMENT_WINDOW_HOURS } = require("../payments/vnpay-config.service");
// Quyên: đọc đơn và lịch sử theo quyền. Khách chỉ đọc đơn của mình; Admin đọc được mọi đơn.
// Đơn trả về đúng bản chụp lúc đặt (giá, địa chỉ, lựa chọn, phiên bản thiết kế), không đọc lại giá hiện hành.

const notFound = () => new AppError(404, "ORDER_NOT_FOUND", "Không tìm thấy đơn hàng.");
const money = (value) => (value === null || value === undefined ? null : Number(value));

function parseJson(value, fallback) {
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

// Tên hiển thị trạng thái thanh toán (cột của Vũ Huy) — hiển thị riêng với trạng thái xử lý đơn (QUY TẮC 12.1).
const PAYMENT_STATUS_LABELS = {
  unpaid: "Chưa thanh toán",
  paid: "Đã thanh toán",
  needs_review: "Đang kiểm tra thanh toán",
  refund_requested: "Đang hoàn tiền",
  refunded: "Đã hoàn tiền",
};

// Các cờ giao diện dùng để bật/tắt nút: tiếp tục thanh toán, gửi yêu cầu hủy, yêu cầu hủy đang chờ, cần hoàn tiền.
function orderFlags(order) {
  const cancelPending = Boolean(order.cancel_reason) && order.order_status !== "cancelled";
  // Khớp hạn đơn của API VNPay. Đơn cũ có thể chỉ có thời điểm tạo.
  const deadline = order.payment_due_at
    ? new Date(order.payment_due_at).getTime()
    : new Date(order.created_at).getTime() + ORDER_PAYMENT_WINDOW_HOURS * 3600_000;
  return {
    order_status_label: ORDER_STATUS_LABELS[order.order_status] || order.order_status,
    payment_status_label: PAYMENT_STATUS_LABELS[order.payment_status] || order.payment_status,
    can_pay: order.payment_method === "VNPAY" && order.order_status === "awaiting_payment"
      && order.payment_status === "unpaid" && !cancelPending && Date.now() < deadline,
    can_request_cancel: order.payment_method === "VNPAY" && !order.cancel_reason
      && ((order.order_status === "awaiting_payment" && order.payment_status === "unpaid")
        || (order.order_status === "approved" && order.payment_status === "paid")),
    cancel_request: order.cancel_reason
      ? { status: order.order_status === "cancelled" ? "accepted" : "pending", reason: order.cancel_reason }
      : null,
    // Hủy đơn đã thanh toán không tự hoàn tiền: giao diện ghi rõ hoàn tiền thủ công (QUY TẮC 12.3).
    refund_manual: order.order_status === "cancelled" && order.payment_status === "paid",
  };
}

// Ghép đơn + dòng + thành phần combo + lịch sử thành dữ liệu trả về. Dùng cho chi tiết đơn và kết quả đặt hàng.
async function buildOrderView(orderId, transaction) {
  const order = await orderModel.findOrderById({ orderId }, transaction);
  if (!order) return null;
  const items = await orderItemModel.findItemsOfOrder({ orderId }, transaction);
  const components = await orderItemModel.findComponentsOfOrder({ orderId }, transaction);
  const history = await historyModel.findOrderHistory({ orderId }, transaction);
  const flags = orderFlags(order);
  const cancelRequest = history.findLast(event => event.to_status === 'cancel_requested');
  const latestCancelEvent = history.findLast(event => ['cancel_requested', 'cancel_rejected'].includes(event.to_status));
  if (flags.cancel_request && latestCancelEvent?.to_status === 'cancel_requested') {
    flags.cancel_request.request_id = cancelRequest.history_id;
  } else if (!flags.cancel_request && latestCancelEvent?.to_status === 'cancel_rejected') {
    flags.cancel_request = {
      status: 'rejected',
      request_id: cancelRequest?.history_id ?? null,
      reason: cancelRequest?.reason ?? null,
      decision_reason: latestCancelEvent.reason,
    };
  }
  return {
    order_id: order.order_id,
    order_code: order.order_code,
    user_id: order.user_id,
    order_status: order.order_status,
    payment_method: order.payment_method,
    payment_status: order.payment_status,
    payment_due_at: order.payment_due_at,
    recipient_name: order.recipient_name,
    recipient_phone: order.recipient_phone,
    province_code: order.province_code,
    province: order.province,
    district: order.district,
    ward: order.ward,
    ward_code: order.ward_code ?? null,
    address_detail: order.address_detail,
    delivery_note: order.delivery_note,
    customer_note: order.customer_note,
    subtotal: money(order.subtotal),
    voucher_code: order.voucher_code,
    discount_total: money(order.discount_total),
    shipping_zone: order.shipping_zone,
    rate_version: order.rate_version,
    shipping_fee: money(order.shipping_fee),
    grand_total: money(order.grand_total),
    cancel_reason: order.cancel_reason,
    created_at: order.created_at,
    updated_at: order.updated_at,
    ...flags,
    items: items.map((item) => ({
      order_item_id: item.order_item_id,
      product_id: item.product_id,
      product_name: item.product_name_snapshot,
      specs: parseJson(item.spec_snapshot, {}),
      options: parseJson(item.options_snapshot, []),
      unit_price: money(item.unit_price),
      ...(item.additional_copy_unit_price == null ? {} : { additional_copy_unit_price: money(item.additional_copy_unit_price) }),
      surcharge_per_unit: money(item.surcharge_per_unit),
      quantity: item.quantity,
      line_total: money(item.line_total),
      design_id: item.design_id,
      version_id: item.version_id,
      combo_group_id: item.combo_group_id,
      memory_id: item.memory_id,
      personal_note: item.personal_note,
      design_status: item.design_status,
      admin_feedback: item.admin_feedback,
      preview_file_id: item.preview_file_id,
      print_file_status: item.product_id === 7 ? item.print_file_status : null,
      components: components
        .filter((component) => component.order_item_id === item.order_item_id)
        .map((component) => ({
          component_no: component.component_no,
          design_id: component.design_id,
          version_id: component.version_id,
          design_status: component.design_status,
          admin_feedback: component.admin_feedback,
          preview_file_id: component.preview_file_id,
        })),
    })),
    history: history.map((row) => ({
      order_item_id: row.order_item_id,
      from_status: row.from_status,
      to_status: row.to_status,
      actor_type: row.actor_type,
      reason: row.reason,
      created_at: row.created_at,
    })),
  };
}

// GET /api/orders — đơn của chính khách, mới nhất trước.
async function listOrders(command) {
  const { userId } = validator.listOrders(command);
  const rows = await orderModel.findOwnedOrders({ userId }, command?.transaction);
  return {
    orders: rows.map((row) => ({
      order_id: row.order_id,
      order_code: row.order_code,
      order_status: row.order_status,
      payment_method: row.payment_method,
      payment_status: row.payment_status,
      payment_due_at: row.payment_due_at ?? null,
      grand_total: money(row.grand_total),
      ...orderFlags(row),
      item_count: row.item_count ?? 0,
      total_quantity: row.total_quantity ?? 0,
      first_product_name: row.product_name_snapshot ?? null,
      created_at: row.created_at,
    })),
  };
}

// GET /api/orders/:orderId — chủ đơn hoặc Admin. Đơn của người khác báo "không tìm thấy" để không lộ mã đơn.
async function getOrder(command) {
  const { userId, role, orderId } = validator.getOrder(command);
  const view = await buildOrderView(orderId, command?.transaction);
  if (!view || (role !== "admin" && view.user_id !== userId)) throw notFound();
  return view;
}

module.exports = { listOrders, getOrder, buildOrderView, orderFlags, PAYMENT_STATUS_LABELS };
