// Kiểm thử màn Admin Thanh toán/Vận chuyển (Vũ Huy). Model được thay bằng mock, KHÔNG kết nối SQL Server.
const { test, beforeEach, afterEach, mock } = require("node:test");
const assert = require("node:assert/strict");
const { installFakeStore } = require("./helpers/payment-fakes");
const adminPaymentModel = require("../src/models/payments/admin-payment.model");
const adminShipmentModel = require("../src/models/shipping/admin-shipment.model");
const { listAdminPayments, getAdminPaymentDetail } = require("../src/services/payments/admin-payment.service");
const { listAdminShipments, updateShipmentByAdmin } = require("../src/services/shipping/admin-shipment.service");
const { createShipment } = require("../src/services/shipping/tracking.service");
const paymentsRouter = require("../src/routes/payments.routes");

const ADMIN = { id: 1, role: "admin" };
const CUSTOMER = { id: 25, role: "customer" };
const ORDERS = [
  { order_id: 1301, order_code: "ML20261210-0001", user_id: 25, order_status: "in_production", payment_method: "VNPAY", payment_status: "paid", grand_total: 249000 },
  { order_id: 1302, order_code: "ML20261210-0002", user_id: 25, order_status: "cancelled", payment_method: "VNPAY", payment_status: "unpaid", grand_total: 100000 },
  { order_id: 1303, order_code: "ML20261210-0003", user_id: 25, order_status: "awaiting_payment", payment_method: "VNPAY", payment_status: "unpaid", grand_total: 120000 },
  { order_id: 1304, order_code: "ML20261210-0004", user_id: 25, order_status: "awaiting_payment", payment_method: "VNPAY", payment_status: "needs_review", grand_total: 120000 },
  { order_id: 1305, order_code: "ML20261210-0005", user_id: 25, order_status: "approved", payment_method: "VNPAY", payment_status: "paid", grand_total: 120000 },
  { order_id: 1306, order_code: "ML20261210-0006", user_id: 25, order_status: "handed_over", payment_method: "VNPAY", payment_status: "paid", grand_total: 120000 },
];
let store;
beforeEach(() => { store = installFakeStore({ orders: ORDERS }); });
afterEach(() => mock.restoreAll());

// ---------- Thanh toán ----------
test("Admin Thanh toán: chỉ Admin xem được", async () => {
  await assert.rejects(listAdminPayments({ query: {} }), { status: 401 });
  await assert.rejects(listAdminPayments({ user: CUSTOMER, query: {} }), { status: 403 });
  await assert.rejects(getAdminPaymentDetail({ user: CUSTOMER, params: { orderId: "1301" } }), { status: 403 });
});

test("Admin Thanh toán: lọc, tìm kiếm, phân trang được kiểm tra trước khi truy vấn", async () => {
  const calls = [];
  mock.method(adminPaymentModel, "listPaymentOrders", async (filters) => { calls.push(filters); return { total: 41, items: [{ order_id: 1301 }] }; });
  const page = await listAdminPayments({ user: ADMIN, query: { payment_status: "needs_review", attempt_status: "pending", search: " ML1301T2 ", page: "2" } });
  assert.deepEqual(calls[0], { paymentStatus: "needs_review", attemptStatus: "pending", search: "ML1301T2", page: 2, pageSize: 20 });
  assert.equal(page.total_pages, 3);
  for (const query of [{ payment_status: "succeeded" }, { attempt_status: "paid" }, { search: "a' OR 1=1 --" }, { page: "0" }, { page: "abc" }, { search: "x".repeat(65) }]) {
    await assert.rejects(listAdminPayments({ user: ADMIN, query }), { status: 400, code: "ADMIN_PAYMENT_FILTER_INVALID" }, JSON.stringify(query));
  }
  assert.equal(calls.length, 1, "bộ lọc sai không chạm cơ sở dữ liệu");
});

test("Admin Thanh toán: chi tiết gồm đơn, các lần thử và nhật ký; không trả dữ liệu thô của cổng", async () => {
  mock.method(adminPaymentModel, "findPaymentOrder", async ({ orderId }) => (orderId === 1301 ? { order_id: 1301, payment_method: "VNPAY" } : null));
  mock.method(adminPaymentModel, "listOrderAttempts", async () => [{ attempt_no: 1, txn_ref: "ML1301T1", status: "succeeded" }]);
  mock.method(adminPaymentModel, "listOrderEvents", async () => [{ txn_ref: "ML1301T1", source: "ipn", processing_result: "applied" }]);
  const detail = await getAdminPaymentDetail({ user: ADMIN, params: { orderId: "1301" } });
  assert.equal(detail.attempts.length, 1);
  assert.equal(detail.events[0].source, "ipn");
  assert.doesNotMatch(JSON.stringify(detail), /raw_params|SecureHash/);
  await assert.rejects(getAdminPaymentDetail({ user: ADMIN, params: { orderId: "9999" } }), { status: 404 });
  await assert.rejects(getAdminPaymentDetail({ user: ADMIN, params: { orderId: "1x" } }), { status: 400 });
});

test("Admin không có đường dẫn nào ghi trạng thái thanh toán", () => {
  const adminRoutes = paymentsRouter.stack
    .filter((layer) => layer.route && layer.route.path.startsWith("/admin"))
    .map((layer) => Object.keys(layer.route.methods));
  assert.ok(adminRoutes.length >= 2);
  for (const methods of adminRoutes) assert.deepEqual(methods, ["get"]);
});

// ---------- Vận chuyển ----------
test("Admin Vận chuyển: danh sách kèm trạng thái được phép chuyển tiếp", async () => {
  mock.method(adminShipmentModel, "listShipments", async () => ({ total: 2, items: [{ order_id: 1301, status: "shipping" }, { order_id: 1302, status: "delivered" }] }));
  const page = await listAdminShipments({ user: ADMIN, query: { status: "shipping", search: "GHN123" } });
  assert.deepEqual(page.items[0].allowed_next_statuses, ["delivered", "delivery_failed"]);
  assert.deepEqual(page.items[1].allowed_next_statuses, []);
  await assert.rejects(listAdminShipments({ user: ADMIN, query: { status: "lost" } }), { status: 400 });
  await assert.rejects(listAdminShipments({ user: CUSTOMER, query: {} }), { status: 403 });
});

test("Admin Vận chuyển: cập nhật theo mã đơn trên đường dẫn, nhập mã vận đơn, có lịch sử", async () => {
  await createShipment({ tx: 1 }, { orderId: 1301 });
  await updateShipmentByAdmin({ user: ADMIN, params: { orderId: "1301" }, body: { to_status: "ready_to_ship" } });
  const saved = await updateShipmentByAdmin({ user: ADMIN, params: { orderId: "1301" }, body: { to_status: "shipping", tracking_code: "GHN123456", carrier: "GHN" } });
  assert.equal(saved.status, "shipping");
  assert.equal(saved.tracking_code, "GHN123456");
  assert.deepEqual(store.state.history.map((h) => h.to_status), ["not_ready", "ready_to_ship", "shipping"]);
  assert.equal(store.state.orders.find((o) => o.order_id === 1301).payment_status, "paid", "vận chuyển không đổi thanh toán");
});

test("Admin Vận chuyển: từ chối mã đơn không khớp, bước nhảy sai, đơn đã hủy, người không phải Admin", async () => {
  await createShipment({ tx: 1 }, { orderId: 1301 });
  await createShipment({ tx: 1 }, { orderId: 1302 });
  await assert.rejects(updateShipmentByAdmin({ user: ADMIN, params: { orderId: "1301" }, body: { order_id: 1302, to_status: "ready_to_ship" } }), { code: "ORDER_ID_INVALID" });
  await assert.rejects(updateShipmentByAdmin({ user: ADMIN, params: { orderId: "1301" }, body: { to_status: "delivered" } }), { code: "SHIPMENT_TRANSITION_INVALID" });
  await assert.rejects(updateShipmentByAdmin({ user: ADMIN, params: { orderId: "1302" }, body: { to_status: "ready_to_ship" } }), { code: "ORDER_CANCELLED" });
  await assert.rejects(updateShipmentByAdmin({ user: CUSTOMER, params: { orderId: "1301" }, body: { to_status: "ready_to_ship" } }), { status: 403 });
  await assert.rejects(updateShipmentByAdmin({ user: ADMIN, params: { orderId: "1301" }, body: null }), { status: 400 });
  assert.equal(store.state.shipments.find((s) => s.order_id === 1301).status, "not_ready");
});

// ---------- Leader 11/12: đơn VNPay phải paid (và đã vào sản xuất) trước ready_to_ship ----------
test("ready_to_ship: đơn VNPay chưa thanh toán bị từ chối, không đổi lô, không ghi lịch sử", async () => {
  await createShipment({ tx: 1 }, { orderId: 1303 });
  await assert.rejects(
    updateShipmentByAdmin({ user: ADMIN, params: { orderId: "1303" }, body: { to_status: "ready_to_ship" } }),
    { status: 409, code: "ORDER_NOT_PAID" },
  );
  assert.equal(store.state.shipments.find((s) => s.order_id === 1303).status, "not_ready");
  assert.deepEqual(store.state.history.map((h) => h.to_status), ["not_ready"]);
});

test("ready_to_ship: đơn đang cần đối soát bị từ chối", async () => {
  await createShipment({ tx: 1 }, { orderId: 1304 });
  await assert.rejects(
    updateShipmentByAdmin({ user: ADMIN, params: { orderId: "1304" }, body: { to_status: "ready_to_ship" } }),
    { status: 409, code: "PAYMENT_UNDER_REVIEW" },
  );
});

test("ready_to_ship: đơn đã thanh toán nhưng chưa vào sản xuất bị từ chối", async () => {
  await createShipment({ tx: 1 }, { orderId: 1305 });
  await assert.rejects(
    updateShipmentByAdmin({ user: ADMIN, params: { orderId: "1305" }, body: { to_status: "ready_to_ship" } }),
    { status: 409, code: "ORDER_NOT_IN_PRODUCTION" },
  );
  assert.equal(store.state.orders.find((o) => o.order_id === 1305).order_status, "approved", "không tự đổi trạng thái đơn");
});

test("ready_to_ship: đơn paid và đang sản xuất/đã bàn giao được phép; không đổi trạng thái thanh toán/đơn", async () => {
  for (const orderId of [1301, 1306]) {
    await createShipment({ tx: 1 }, { orderId });
    const saved = await updateShipmentByAdmin({ user: ADMIN, params: { orderId: String(orderId) }, body: { to_status: "ready_to_ship" } });
    assert.equal(saved.status, "ready_to_ship");
  }
  assert.deepEqual(store.state.orders.filter((o) => [1301, 1306].includes(o.order_id)).map((o) => [o.payment_status, o.order_status]),
    [["paid", "in_production"], ["paid", "handed_over"]]);
});

test("ready_to_ship: người không phải Admin và chuyển sai thứ tự vẫn bị từ chối trước điều kiện thanh toán", async () => {
  await createShipment({ tx: 1 }, { orderId: 1303 });
  await assert.rejects(updateShipmentByAdmin({ user: CUSTOMER, params: { orderId: "1303" }, body: { to_status: "ready_to_ship" } }), { status: 403 });
  await assert.rejects(updateShipmentByAdmin({ user: ADMIN, params: { orderId: "1303" }, body: { to_status: "shipping" } }), { code: "SHIPMENT_TRANSITION_INVALID" });
});

test("ready_to_ship: đơn khóa trước lô vận chuyển trong cùng giao dịch", async () => {
  const orderModel = require("../src/models/payments/order-payment.model");
  const shipmentModel = require("../src/models/shipping/shipment.model");
  await createShipment({ tx: 1 }, { orderId: 1301 });
  const calls = [];
  const findOrder = orderModel.findOrderForPayment;
  const findShipment = shipmentModel.findShipment;
  mock.method(orderModel, "findOrderForPayment", async (args, tx) => { calls.push(["order", args.lock === true, Boolean(tx)]); return findOrder(args, tx); });
  mock.method(shipmentModel, "findShipment", async (args, tx) => { calls.push(["shipment", args.lock === true, Boolean(tx)]); return findShipment(args, tx); });
  await updateShipmentByAdmin({ user: ADMIN, params: { orderId: "1301" }, body: { to_status: "ready_to_ship" } });
  assert.deepEqual(calls.slice(0, 2), [["order", true, true], ["shipment", true, true]]);
});
