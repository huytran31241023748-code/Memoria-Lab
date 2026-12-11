const { AppError } = require("../../utils/app-error");
const orderModel = require("../../models/orders/order.model");
const orderItemModel = require("../../models/orders/order-item.model");
const historyModel = require("../../models/orders/state-history.model");
const validator = require("../../validators/orders/query.validator");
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

// Ghép đơn + dòng + thành phần combo + lịch sử thành dữ liệu trả về. Dùng cho chi tiết đơn và kết quả đặt hàng.
async function buildOrderView(orderId, transaction) {
  const order = await orderModel.findOrderById({ orderId }, transaction);
  if (!order) return null;
  const items = await orderItemModel.findItemsOfOrder({ orderId }, transaction);
  const components = await orderItemModel.findComponentsOfOrder({ orderId }, transaction);
  const history = await historyModel.findOrderHistory({ orderId }, transaction);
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
    items: items.map((item) => ({
      order_item_id: item.order_item_id,
      product_id: item.product_id,
      product_name: item.product_name_snapshot,
      specs: parseJson(item.spec_snapshot, {}),
      options: parseJson(item.options_snapshot, []),
      unit_price: money(item.unit_price),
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
      grand_total: money(row.grand_total),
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

module.exports = { listOrders, getOrder, buildOrderView };
