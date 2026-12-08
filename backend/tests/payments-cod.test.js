// Kiểm thử độc lập COD (Vũ Huy). Dữ liệu giả lập trong bộ nhớ, KHÔNG kết nối SQL Server.
const { test, beforeEach, afterEach, mock } = require("node:test");
const assert = require("node:assert/strict");
const { installFakeStore } = require("./helpers/payment-fakes");
const { registerCod, createCodCollection, recordCodCollection } = require("../src/services/payments/cod.service");

const CUSTOMER = { id: 25, role: "customer" };
const ADMIN = { id: 1, role: "admin" };
const ORDERS = [
  // 1204: hàng bán sẵn, COD. 1205: hàng cá nhân hóa (SP7), COD. 1206: VNPay. 1207: COD đã hủy.
  { order_id: 1204, order_code: "ML20261208-0001", user_id: 25, order_status: "pending_review", payment_method: "COD", payment_status: "unpaid", grand_total: 249000 },
  { order_id: 1205, order_code: "ML20261208-0002", user_id: 25, order_status: "pending_review", payment_method: "COD", payment_status: "unpaid", grand_total: 244200 },
  { order_id: 1206, order_code: "ML20261208-0003", user_id: 25, order_status: "awaiting_payment", payment_method: "VNPAY", payment_status: "unpaid", grand_total: 278000 },
  { order_id: 1207, order_code: "ML20261208-0004", user_id: 25, order_status: "cancelled", payment_method: "COD", payment_status: "unpaid", grand_total: 100000 },
];
let store;

beforeEach(() => { store = installFakeStore({ orders: ORDERS }); });
afterEach(() => mock.restoreAll());

function deliver(orderId, deliveredAt = new Date(Date.now() - 60 * 60 * 1000)) {
  store.state.shipments.push({ shipment_id: 7000 + orderId, order_id: orderId, status: "delivered", carrier: null,
    tracking_code: null, shipped_at: new Date(deliveredAt.getTime() - 3600_000), delivered_at: deliveredAt, attempt_count: 1 });
}
const confirm = (body, user = ADMIN) => recordCodCollection({ user, body });
const ago = (minutes) => new Date(Date.now() - minutes * 60_000).toISOString();

test("COD đơn bán sẵn: tạo bản ghi not_collected, payment_status giữ unpaid, số phải thu = grand_total", async () => {
  const data = await registerCod({ user: CUSTOMER, body: { order_id: 1204, amount: 1 } });
  assert.equal(data.collection_status, "not_collected");
  assert.equal(data.payment_status, "unpaid");
  assert.equal(data.amount_due, 249000);
  assert.equal(data.created, true);
  assert.equal(store.state.orders[0].payment_status, "unpaid");
});

test("COD đơn cá nhân hóa không bị chặn, dùng transaction tạo đơn của Quyên", async () => {
  const tx = { name: "tx-quyen" };
  const data = await createCodCollection(tx, { orderId: 1205 });
  assert.equal(data.collection_status, "not_collected");
  assert.equal(store.transactions.length, 0, "không mở transaction riêng khi đã có transaction của Quyên");
});

test("createCodCollection bắt buộc có transaction", async () => {
  await assert.rejects(createCodCollection(undefined, { orderId: 1205 }), { code: "TRANSACTION_REQUIRED" });
});

test("đăng ký lặp không tạo bản ghi COD thứ hai", async () => {
  await registerCod({ user: CUSTOMER, body: { order_id: 1204 } });
  const again = await registerCod({ user: CUSTOMER, body: { order_id: 1204 } });
  assert.equal(again.created, false);
  assert.equal(store.state.cod.length, 1);
});

test("đơn không tồn tại: 404; đơn không dùng COD: 400; đơn của người khác: 403; đơn đã hủy: 409", async () => {
  await assert.rejects(registerCod({ user: CUSTOMER, body: { order_id: 9999 } }), { status: 404, code: "ORDER_NOT_FOUND" });
  await assert.rejects(registerCod({ user: CUSTOMER, body: { order_id: 1206 } }), { status: 400, code: "PAYMENT_METHOD_MISMATCH" });
  await assert.rejects(registerCod({ user: { id: 99, role: "customer" }, body: { order_id: 1204 } }), { status: 403 });
  await assert.rejects(registerCod({ user: CUSTOMER, body: { order_id: 1207 } }), { status: 409, code: "ORDER_NOT_ACTIVE" });
  await assert.rejects(registerCod({ user: CUSTOMER, body: { order_id: "abc" } }), { status: 400, code: "ORDER_ID_INVALID" });
  assert.equal(store.state.cod.length, 0);
});

test("đơn mới chưa giao: không xác nhận thu được", async () => {
  await registerCod({ user: CUSTOMER, body: { order_id: 1204 } });
  store.state.shipments.push({ shipment_id: 1, order_id: 1204, status: "shipping", delivered_at: null });
  await assert.rejects(confirm({ order_id: 1204, collected_amount: 249000, collected_at: ago(1), evidence_ref: "BB-0012" }),
    { status: 409, code: "SHIPMENT_NOT_DELIVERED" });
  assert.equal(store.state.cod[0].collection_status, "not_collected");
  assert.equal(store.state.orders[0].payment_status, "unpaid");
});

test("giao hàng thành công nhưng chưa xác nhận thu: vẫn not_collected / unpaid", async () => {
  await registerCod({ user: CUSTOMER, body: { order_id: 1204 } });
  deliver(1204);
  assert.equal(store.state.cod[0].collection_status, "not_collected");
  assert.equal(store.state.orders[0].payment_status, "unpaid");
});

test("giao thất bại: không xác nhận thu được", async () => {
  await registerCod({ user: CUSTOMER, body: { order_id: 1204 } });
  store.state.shipments.push({ shipment_id: 1, order_id: 1204, status: "delivery_failed", delivered_at: null });
  await assert.rejects(confirm({ order_id: 1204, collected_amount: 249000, collected_at: ago(1), evidence_ref: "BB-1" }),
    { code: "SHIPMENT_NOT_DELIVERED" });
});

test("không có căn cứ thu tiền: 400, không ghi nhận", async () => {
  await registerCod({ user: CUSTOMER, body: { order_id: 1204 } });
  deliver(1204);
  for (const evidence_ref of [undefined, "", "   "]) {
    await assert.rejects(confirm({ order_id: 1204, collected_amount: 249000, collected_at: ago(1), evidence_ref }),
      { status: 400, code: "COD_EVIDENCE_REQUIRED" });
  }
  assert.equal(store.state.cod[0].collection_status, "not_collected");
});

test("chỉ Admin xác nhận thu; khách bị 403, chưa đăng nhập 401", async () => {
  await registerCod({ user: CUSTOMER, body: { order_id: 1204 } });
  deliver(1204);
  const body = { order_id: 1204, collected_amount: 249000, collected_at: ago(1), evidence_ref: "BB-1" };
  await assert.rejects(confirm(body, CUSTOMER), { status: 403 });
  await assert.rejects(recordCodCollection({ body }), { status: 401 });
});

test("thu đủ: collected + paid, lưu số thực thu, người và thời điểm xác nhận", async () => {
  await registerCod({ user: CUSTOMER, body: { order_id: 1204 } });
  deliver(1204);
  const data = await confirm({ order_id: 1204, collected_amount: 249000, collected_at: ago(5), evidence_ref: "BB-0012" });
  assert.equal(data.collection_status, "collected");
  assert.equal(data.payment_status, "paid");
  assert.equal(data.confirmed_by, 1);
  assert.ok(data.confirmed_at instanceof Date);
  assert.equal(store.state.orders[0].payment_status, "paid");
  assert.equal(store.state.orders[0].grand_total, 249000);
});

test("thu thiếu: mismatch + needs_review, bắt buộc ghi nguyên nhân, không sửa grand_total", async () => {
  await registerCod({ user: CUSTOMER, body: { order_id: 1204 } });
  deliver(1204);
  await assert.rejects(confirm({ order_id: 1204, collected_amount: 239000, collected_at: ago(5), evidence_ref: "BB-13" }),
    { status: 400, code: "COD_NOTE_REQUIRED" });
  const data = await confirm({ order_id: 1204, collected_amount: 239000, collected_at: ago(5), evidence_ref: "BB-13", note: "Khách trả thiếu 10.000đ" });
  assert.equal(data.collection_status, "mismatch");
  assert.equal(data.payment_status, "needs_review");
  assert.equal(store.state.orders[0].grand_total, 249000);
});

test("xác nhận lặp bị từ chối, giữ kết quả lần đầu", async () => {
  await registerCod({ user: CUSTOMER, body: { order_id: 1204 } });
  deliver(1204);
  await confirm({ order_id: 1204, collected_amount: 249000, collected_at: ago(5), evidence_ref: "BB-1" });
  await assert.rejects(confirm({ order_id: 1204, collected_amount: 1000, collected_at: ago(1), evidence_ref: "BB-2", note: "x" }),
    { status: 409, code: "COD_ALREADY_CONFIRMED" });
  assert.equal(store.state.cod[0].collected_amount, 249000);
});

test("thời điểm thu ở tương lai bị từ chối; số tiền sai kiểu bị từ chối", async () => {
  await registerCod({ user: CUSTOMER, body: { order_id: 1204 } });
  deliver(1204, new Date(Date.now() - 10 * 60_000));
  const future = new Date(Date.now() + 3600_000).toISOString();
  await assert.rejects(confirm({ order_id: 1204, collected_amount: 249000, collected_at: future, evidence_ref: "BB" }), { code: "COD_COLLECTED_AT_INVALID" });
  await assert.rejects(confirm({ order_id: 1204, collected_amount: "249000", collected_at: ago(1), evidence_ref: "BB" }), { code: "COD_AMOUNT_INVALID" });
  assert.equal(store.state.cod[0].collection_status, "not_collected");
  assert.equal(store.state.orders[0].payment_status, "unpaid");
});

test("B1: thu tiền thực tế trước lúc Admin ghi nhận delivered vẫn xác nhận được", async () => {
  await registerCod({ user: CUSTOMER, body: { order_id: 1204 } });
  // Admin bấm "đã giao" 10 phút trước, nhưng shipper thu tiền thật từ 60 phút trước.
  deliver(1204, new Date(Date.now() - 10 * 60_000));
  const deliveredAtBefore = store.state.shipments[0].delivered_at;
  const result = await confirm({ order_id: 1204, collected_amount: 249000, collected_at: ago(60), evidence_ref: "BB-0099" });
  assert.equal(result.collection_status, "collected");
  assert.equal(result.payment_status, "paid");
  assert.equal(store.state.orders[0].grand_total, 249000, "không sửa grand_total");
  assert.equal(store.state.shipments[0].delivered_at, deliveredAtBefore, "không sửa thời điểm giao");
  assert.equal(store.state.cod[0].evidence_ref, "BB-0099");
});

test("B1: vẫn bắt buộc delivered, số thực thu và căn cứ dù bỏ điều kiện delivered_at", async () => {
  await registerCod({ user: CUSTOMER, body: { order_id: 1204 } });
  store.state.shipments.push({ shipment_id: 1, order_id: 1204, status: "shipping", delivered_at: null });
  await assert.rejects(confirm({ order_id: 1204, collected_amount: 249000, collected_at: ago(60), evidence_ref: "BB" }), { code: "SHIPMENT_NOT_DELIVERED" });
  store.state.shipments[0].status = "delivered";
  await assert.rejects(confirm({ order_id: 1204, collected_at: ago(60), evidence_ref: "BB" }), { status: 400 });
  await assert.rejects(confirm({ order_id: 1204, collected_amount: 249000, collected_at: ago(60) }), { status: 400 });
  assert.equal(store.state.cod[0].collection_status, "not_collected");
  assert.equal(store.state.orders[0].payment_status, "unpaid");
});

test("đơn không dùng COD / chưa đăng ký COD: không xác nhận thu", async () => {
  await assert.rejects(confirm({ order_id: 1206, collected_amount: 278000, collected_at: ago(1), evidence_ref: "BB" }), { code: "PAYMENT_METHOD_MISMATCH" });
  await assert.rejects(confirm({ order_id: 1204, collected_amount: 249000, collected_at: ago(1), evidence_ref: "BB" }), { code: "COD_NOT_REGISTERED" });
  await assert.rejects(confirm({ order_id: 9999, collected_amount: 1, collected_at: ago(1), evidence_ref: "BB" }), { status: 404 });
});
