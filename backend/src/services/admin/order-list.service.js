const orderModel = require("../../models/orders/order.model");
const validator = require("../../validators/admin/order-list.validator");
const { ORDER_STATUS_LABELS } = require("../orders/state.service");

async function listAdminOrders(command) {
  const input = validator.listAdminOrders(command);
  // Dùng số trang và kích thước trang đã kiểm tra để xác định số dòng cần bỏ qua.
  const rows = await orderModel.findOrdersForAdmin({
    start: input.start, end: input.end, payment: input.payment,
    status: input.status,
    cancelRequested: input.cancelRequested,
    keyword: input.keyword,
    limit: input.pageSize,
    offset: (input.page - 1) * input.pageSize,
  }, command?.transaction);
  return {
    page: input.page,
    page_size: input.pageSize,
    total: rows[0]?.total_count ?? 0,
    orders: rows.map((row) => ({
      order_id: row.order_id,
      order_code: row.order_code,
      user_id: row.user_id,
      recipient_name: row.recipient_name,
      recipient_phone: row.recipient_phone,
      province: row.province,
      order_status: row.order_status,
      order_status_label: ORDER_STATUS_LABELS[row.order_status] || row.order_status,
      payment_status: row.payment_status,
      grand_total: Number(row.grand_total),
      item_count: row.item_count ?? 0,
      total_quantity: row.total_quantity ?? 0,
      first_product_id: row.product_id ?? null,
      first_product_name: row.product_name_snapshot ?? null,
      // Chỉ đánh dấu yêu cầu hủy đang chờ khi đơn có lý do hủy và chưa chuyển sang trạng thái đã hủy.
      cancel_requested: Boolean(row.cancel_reason) && row.order_status !== "cancelled",
      customer_cancelled_at: row.order_status === 'cancelled' ? (row.customer_cancelled_at ?? null) : null,
      created_at: row.created_at,
    })),
  };
}

module.exports = { listAdminOrders };
