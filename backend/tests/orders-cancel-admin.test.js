// Kiểm thử trạng thái và thời hạn thanh toán của đơn bằng dữ liệu trong bộ nhớ.
const { test, beforeEach, afterEach, mock } = require("node:test");
const assert = require("node:assert/strict");
const orderModel = require("../src/models/orders/order.model");
const orderItemModel = require("../src/models/orders/order-item.model");
const historyModel = require("../src/models/orders/state-history.model");
const { listOrders, getOrder } = require("../src/services/orders/query.service");

const TX = { name: "tx" };
const A = { id: 25, role: "customer" };
let db;

function order(id, extra = {}) {
  return {
    order_id: id, order_code: `ML20261211-${String(id).padStart(6, "0")}`, user_id: 25, order_status: "approved",
    payment_method: "VNPAY", payment_status: "paid", grand_total: 109000, cancel_reason: null,
    recipient_name: "Khách Thử A", recipient_phone: "0901234567", province: "TP. Hồ Chí Minh",
    created_at: new Date("2026-12-11T01:00:00Z"), updated_at: new Date("2026-12-11T01:00:00Z"), ...extra,
  };
}

beforeEach(() => {
  db = { orders: [order(1), order(2, { order_status: "awaiting_payment", payment_status: "unpaid" }), order(3, { order_status: "in_production" })], history: [], released: [] };
  const find = (id) => db.orders.find((o) => o.order_id === id) || null;
  mock.method(orderModel, "findOrderById", async ({ orderId }) => find(orderId));
  mock.method(orderModel, "findOwnedOrders", async ({ userId }) => db.orders.filter((o) => o.user_id === userId));
  mock.method(orderItemModel, "findItemsOfOrder", async () => []);
  mock.method(orderItemModel, "findComponentsOfOrder", async () => []);
  mock.method(historyModel, "findOrderHistory", async () => []);
});
afterEach(() => mock.restoreAll());

test("danh sách đơn của khách có nhãn trạng thái xử lý và thanh toán riêng, cờ tiếp tục thanh toán", async () => {
  mock.method(Date, "now", () => db.orders[1].created_at.getTime() + 1000);
  const { orders } = await listOrders({ user: A });
  const unpaid = orders.find((o) => o.order_id === 2);
  assert.equal(unpaid.order_status_label, "Chờ thanh toán");
  assert.equal(unpaid.payment_status_label, "Chưa thanh toán");
  assert.equal(unpaid.can_pay, true);
  const paid = orders.find((o) => o.order_id === 1);
  assert.equal(paid.order_status_label, "Chờ sản xuất");
  assert.equal(paid.payment_status_label, "Đã thanh toán");
  assert.equal(paid.can_pay, false);
});

test("danh sách và chi tiết cùng tắt thanh toán tại đúng hạn của đơn VNPay", async () => {
  const row = db.orders.find(item => item.order_id === 2);
  const created = row.created_at.getTime();
  let now = created;
  mock.method(Date, "now", () => now);
  const check = async (expected) => {
    const { orders } = await listOrders({ user: A });
    const detail = await getOrder({ user: A, params: { orderId: "2" }, transaction: TX });
    assert.equal(orders.find(item => item.order_id === 2).can_pay, expected);
    assert.equal(detail.can_pay, expected);
    assert.equal(detail.payment_status, "unpaid");
    assert.equal(detail.order_status, "awaiting_payment");
  };
  row.payment_due_at = new Date(created + 7200000);
  now = row.payment_due_at.getTime() - 1;
  await check(true);
  now++;
  await check(false);
  row.payment_due_at = null;
  await check(true);
  now = created + 24 * 3600000;
  await check(false);
  now = created;
  row.cancel_reason = "Đã yêu cầu hủy";
  await check(false);
  row.cancel_reason = null;
  row.payment_method = "COD";
  await check(false);
});
