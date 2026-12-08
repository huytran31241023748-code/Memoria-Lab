// Kiểm thử độc lập dữ liệu vận chuyển (Vũ Huy). Dữ liệu giả lập trong bộ nhớ, KHÔNG kết nối SQL Server.
const { test, beforeEach, afterEach, mock } = require("node:test");
const assert = require("node:assert/strict");
const { installFakeStore } = require("./helpers/payment-fakes");
const { createShipment, getShipment, updateShipment } = require("../src/services/shipping/tracking.service");
const { registerCod } = require("../src/services/payments/cod.service");

const ADMIN = { id: 1, role: "admin" };
const CUSTOMER = { id: 25, role: "customer" };
const ORDERS = [
  { order_id: 1204, order_code: "ML20261208-0001", user_id: 25, order_status: "pending_review", payment_method: "COD", payment_status: "unpaid", grand_total: 249000 },
  { order_id: 1207, order_code: "ML20261208-0004", user_id: 25, order_status: "cancelled", payment_method: "COD", payment_status: "unpaid", grand_total: 100000 },
];
const TX = { name: "tx-quyen" };
let store;

beforeEach(() => { store = installFakeStore({ orders: ORDERS }); });
afterEach(() => mock.restoreAll());

const update = (body, user = ADMIN) => updateShipment({ user, body: { order_id: 1204, ...body } });

test("tạo lô vận chuyển not_ready trong transaction của Quyên, không tạo trùng, có lịch sử đầu", async () => {
  const first = await createShipment(TX, { orderId: 1204, actorUserId: 25 });
  const again = await createShipment(TX, { orderId: 1204 });
  assert.equal(first.status, "not_ready");
  assert.equal(first.carrier, null);
  assert.equal(first.tracking_code, null, "không tạo mã vận đơn giả");
  assert.equal(again.created, false);
  assert.equal(store.state.shipments.length, 1);
  assert.deepEqual(store.state.history.map((h) => [h.from_status, h.to_status]), [[null, "not_ready"]]);
  await assert.rejects(createShipment(undefined, { orderId: 1204 }), { code: "TRANSACTION_REQUIRED" });
});

test("đi đúng thứ tự not_ready → ready_to_ship → shipping → delivered, mỗi bước có lịch sử", async () => {
  await createShipment(TX, { orderId: 1204 });
  await update({ to_status: "ready_to_ship" });
  const shipping = await update({ to_status: "shipping", tracking_code: "GHN123456", carrier: "manual" });
  assert.ok(shipping.shipped_at instanceof Date);
  assert.equal(shipping.tracking_code, "GHN123456");
  const delivered = await update({ to_status: "delivered" });
  assert.equal(delivered.status, "delivered");
  assert.equal(delivered.attempt_count, 1);
  assert.deepEqual(store.state.history.map((h) => h.to_status), ["not_ready", "ready_to_ship", "shipping", "delivered"]);
  assert.ok(store.state.history.slice(1).every((h) => h.actor_user_id === 1));
});

test("không nhảy bước, không lặp trạng thái, không dùng trạng thái ngoài hợp đồng", async () => {
  await createShipment(TX, { orderId: 1204 });
  await assert.rejects(update({ to_status: "delivered" }), { status: 409, code: "SHIPMENT_TRANSITION_INVALID" });
  await assert.rejects(update({ to_status: "not_ready" }), { status: 409, code: "SHIPMENT_STATUS_UNCHANGED" });
  await assert.rejects(update({ to_status: "returned" }), { status: 400, code: "SHIPMENT_STATUS_INVALID" });
  assert.equal(store.state.history.length, 1);
});

test("giao thất bại bắt buộc lý do và hướng xử lý; ghi delivery_attempts; giao lại được", async () => {
  await createShipment(TX, { orderId: 1204 });
  await update({ to_status: "ready_to_ship" });
  await update({ to_status: "shipping" });
  await assert.rejects(update({ to_status: "delivery_failed", failure_reason: "Không liên lạc được" }), { code: "DELIVERY_FAILURE_DETAILS_REQUIRED" });
  const failed = await update({ to_status: "delivery_failed", failure_reason: "Không liên lạc được", next_action: "Giao lại" });
  assert.equal(failed.attempt_count, 1);
  assert.equal(store.state.deliveryAttempts[0].failure_reason, "Không liên lạc được");
  assert.equal(store.state.deliveryAttempts[0].next_action, "Giao lại");
  assert.equal((await update({ to_status: "shipping" })).status, "shipping");
  assert.equal((await update({ to_status: "delivered" })).attempt_count, 2);
});

test("đổi trạng thái giao hàng không đổi thanh toán/COD", async () => {
  await registerCod({ user: CUSTOMER, body: { order_id: 1204 } });
  await createShipment(TX, { orderId: 1204 });
  for (const to_status of ["ready_to_ship", "shipping", "delivered"]) await update({ to_status });
  assert.equal(store.state.orders[0].payment_status, "unpaid");
  assert.equal(store.state.orders[0].order_status, "pending_review");
  assert.equal(store.state.cod[0].collection_status, "not_collected");
});

test("chỉ Admin cập nhật; đơn đã hủy không cập nhật; đơn không tồn tại 404", async () => {
  await createShipment(TX, { orderId: 1204 });
  await assert.rejects(update({ to_status: "ready_to_ship" }, CUSTOMER), { status: 403 });
  await assert.rejects(updateShipment({ body: { order_id: 1204, to_status: "ready_to_ship" } }), { status: 401 });
  await createShipment(TX, { orderId: 1207 });
  await assert.rejects(updateShipment({ user: ADMIN, body: { order_id: 1207, to_status: "ready_to_ship" } }), { code: "ORDER_CANCELLED" });
  await assert.rejects(updateShipment({ user: ADMIN, body: { order_id: 9999, to_status: "ready_to_ship" } }), { status: 404 });
});

test("chỉ nhập mã vận đơn thực tế: không đổi trạng thái, không ghi lịch sử; mã sai định dạng bị từ chối", async () => {
  await createShipment(TX, { orderId: 1204 });
  const saved = await update({ tracking_code: "SPX0001" });
  assert.equal(saved.status, "not_ready");
  assert.equal(saved.tracking_code, "SPX0001");
  assert.equal(store.state.history.length, 1);
  await assert.rejects(update({ tracking_code: "<script>" }), { status: 400 });
});

test("xem vận chuyển: chủ đơn/Admin xem được kèm lịch sử; người khác 403; mã đơn sai 400", async () => {
  await createShipment(TX, { orderId: 1204 });
  await update({ to_status: "ready_to_ship" });
  const data = await getShipment({ user: CUSTOMER, params: { orderId: "1204" } });
  assert.equal(data.status, "ready_to_ship");
  assert.deepEqual(data.allowed_next_statuses, ["shipping"]);
  assert.equal(data.history.length, 2);
  assert.equal((await getShipment({ user: ADMIN, params: { orderId: "1204" } })).order_code, "ML20261208-0001");
  await assert.rejects(getShipment({ user: { id: 99, role: "customer" }, params: { orderId: "1204" } }), { status: 403 });
  await assert.rejects(getShipment({ user: CUSTOMER, params: { orderId: "abc" } }), { status: 400 });
  await assert.rejects(getShipment({ user: CUSTOMER, params: { orderId: "9999" } }), { status: 404 });
});

// ---------- B3: không lộ ID nhân viên cho khách ----------
async function shipmentWithFailedAttempt() {
  await createShipment(TX, { orderId: 1204 });
  await update({ to_status: "ready_to_ship" });
  await update({ to_status: "shipping" });
  await update({ to_status: "delivery_failed", failure_reason: "Không liên lạc được", next_action: "Giao lại" });
}

test("B3: khách xem đơn của mình không thấy recorded_by/updated_by; DB vẫn giữ người ghi nhận", async () => {
  await shipmentWithFailedAttempt();
  const data = await getShipment({ user: CUSTOMER, params: { orderId: "1204" } });
  assert.equal(data.delivery_attempts.length, 1);
  assert.equal(data.delivery_attempts[0].failure_reason, "Không liên lạc được");
  assert.equal("recorded_by" in data.delivery_attempts[0], false);
  assert.equal("updated_by" in data, false);
  assert.equal(store.state.deliveryAttempts[0].recorded_by, ADMIN.id, "không làm mất dữ liệu gốc");
});

test("B3: Admin đã xác thực xem được recorded_by/updated_by", async () => {
  await shipmentWithFailedAttempt();
  const data = await getShipment({ user: ADMIN, params: { orderId: "1204" } });
  assert.equal(data.delivery_attempts[0].recorded_by, ADMIN.id);
  assert.equal(data.updated_by, ADMIN.id);
});

test("B3: vai trò không xác định: chủ đơn không thấy ID nội bộ, người khác bị 403", async () => {
  await shipmentWithFailedAttempt();
  for (const user of [{ id: 25 }, { id: 25, role: "Admin" }, { id: 25, role: null }]) {
    const data = await getShipment({ user, params: { orderId: "1204" } });
    assert.equal("recorded_by" in data.delivery_attempts[0], false);
    assert.equal("updated_by" in data, false);
  }
  await assert.rejects(getShipment({ user: { id: 99 }, params: { orderId: "1204" } }), { status: 403 });
  await assert.rejects(getShipment({ params: { orderId: "1204" } }), { status: 403 });
});
