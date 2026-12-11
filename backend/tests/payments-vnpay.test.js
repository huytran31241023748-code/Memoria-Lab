// Kiểm thử độc lập VNPay (Vũ Huy): chữ ký, tạo yêu cầu, Return URL, IPN P1–P10.
// Dữ liệu giả lập trong bộ nhớ; KHÔNG kết nối SQL Server, KHÔNG gọi cổng VNPay, KHÔNG giao dịch tiền thật.
// Các giá trị cấu hình dưới đây là giá trị giả cho test, không phải khóa Sandbox thật.
const { test, beforeEach, afterEach, mock } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { installFakeStore } = require("./helpers/payment-fakes");
const signature = require("../src/services/payments/signature.service");
const { createVnpayPayment, formatVnpayDate } = require("../src/services/payments/vnpay-request.service");
const { readVnpayReturn } = require("../src/services/payments/vnpay-return.service");
const { processVnpayIpn } = require("../src/services/payments/vnpay-ipn.service");

const FAKE_ENV = {
  VNPAY_TMN_CODE: "TESTCODE",
  VNPAY_HASH_SECRET: "test-secret-khong-phai-khoa-that",
  VNPAY_PAYMENT_URL: "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html",
  VNPAY_RETURN_URL: "http://localhost:3000/payment-result.html",
};
const CUSTOMER = { id: 25, role: "customer" };
const hoursFromNow = (h) => new Date(Date.now() + h * 3600_000);
const ORDERS = [
  { order_id: 1203, order_code: "ML20261208-0010", user_id: 25, order_status: "awaiting_payment", payment_method: "VNPAY", payment_status: "unpaid", grand_total: 278000, payment_due_at: hoursFromNow(23) },
  { order_id: 1204, order_code: "ML20261208-0011", user_id: 25, order_status: "pending_review", payment_method: "COD", payment_status: "unpaid", grand_total: 249000 },
];
let store;
const savedEnv = {};

beforeEach(() => {
  for (const [key, value] of Object.entries(FAKE_ENV)) { savedEnv[key] = process.env[key]; process.env[key] = value; }
  store = installFakeStore({ orders: ORDERS });
  mock.method(console, "error", () => {});
});
afterEach(() => {
  mock.restoreAll();
  for (const key of Object.keys(FAKE_ENV)) {
    if (savedEnv[key] === undefined) delete process.env[key]; else process.env[key] = savedEnv[key];
  }
});

const create = (orderId = 1203, user = CUSTOMER, extra = {}) =>
  createVnpayPayment({ user, body: { order_id: orderId, ...extra }, clientIp: "::ffff:127.0.0.1" });

// Tạo tham số callback có chữ ký như VNPay gửi về (giả lập).
function callback(attempt, overrides = {}) {
  const params = {
    vnp_Amount: String(Number(attempt.amount) * 100),
    vnp_BankCode: "NCB",
    vnp_BankTranNo: "VNP14226112",
    vnp_CardType: "ATM",
    vnp_OrderInfo: "Thanh toan don hang ML202612080010",
    vnp_PayDate: "20261208170112",
    vnp_ResponseCode: "00",
    vnp_TmnCode: FAKE_ENV.VNPAY_TMN_CODE,
    vnp_TransactionNo: "14226112",
    vnp_TransactionStatus: "00",
    vnp_TxnRef: attempt.txn_ref,
    ...overrides,
  };
  params.vnp_SecureHash = signature.signVnpayParams(params, FAKE_ENV.VNPAY_HASH_SECRET);
  return params;
}
const ipn = (query) => processVnpayIpn({ query });
const order = (id) => store.state.orders.find((o) => o.order_id === id);
const attemptOf = (txnRef) => store.state.attempts.find((a) => a.txn_ref === txnRef);

// ---------- Chữ ký ----------
test("chuỗi ký khớp ví dụ URL trong tài liệu VNPay (sắp xếp tham số + urlencode kiểu PHP)", () => {
  const params = {
    vnp_Version: "2.1.0", vnp_TxnRef: "5", vnp_TmnCode: "DEMOV210", vnp_ReturnUrl: "https://domainmerchant.vn/ReturnUrl",
    vnp_OrderType: "other", vnp_OrderInfo: "Thanh toan don hang :5", vnp_Locale: "vn", vnp_IpAddr: "127.0.0.1",
    vnp_CurrCode: "VND", vnp_CreateDate: "20210801153333", vnp_Command: "pay", vnp_Amount: "1806000",
  };
  assert.equal(
    signature.buildVnpaySignData(params),
    "vnp_Amount=1806000&vnp_Command=pay&vnp_CreateDate=20210801153333&vnp_CurrCode=VND&vnp_IpAddr=127.0.0.1&vnp_Locale=vn" +
      "&vnp_OrderInfo=Thanh+toan+don+hang+%3A5&vnp_OrderType=other&vnp_ReturnUrl=https%3A%2F%2Fdomainmerchant.vn%2FReturnUrl" +
      "&vnp_TmnCode=DEMOV210&vnp_TxnRef=5&vnp_Version=2.1.0",
  );
});

test("ký HMAC-SHA512 hex; xác minh đúng, bỏ qua vnp_SecureHash/vnp_SecureHashType", () => {
  const params = { vnp_TxnRef: "ML1T1", vnp_Amount: "100", vnp_ResponseCode: "00" };
  const expected = crypto.createHmac("sha512", "k").update("vnp_Amount=100&vnp_ResponseCode=00&vnp_TxnRef=ML1T1").digest("hex");
  assert.equal(signature.signVnpayParams(params, "k"), expected);
  assert.equal(signature.verifyVnpaySignature({ params: { ...params, vnp_SecureHash: expected.toUpperCase(), vnp_SecureHashType: "HmacSHA512" }, hashSecret: "k" }), true);
});

test("chữ ký sai, thiếu, sai khóa hoặc dữ liệu bị sửa đều bị từ chối", () => {
  const params = { vnp_TxnRef: "ML1T1", vnp_Amount: "100" };
  const good = signature.signVnpayParams(params, "k");
  assert.equal(signature.verifyVnpaySignature({ params: { ...params, vnp_SecureHash: good }, hashSecret: "khac" }), false);
  assert.equal(signature.verifyVnpaySignature({ params: { ...params, vnp_Amount: "999", vnp_SecureHash: good }, hashSecret: "k" }), false);
  assert.equal(signature.verifyVnpaySignature({ params, hashSecret: "k" }), false);
  assert.equal(signature.verifyVnpaySignature({ params: { ...params, vnp_SecureHash: "abc" }, hashSecret: "k" }), false);
});

test("ngày VNPay định dạng yyyyMMddHHmmss theo GMT+7", () => {
  assert.equal(formatVnpayDate(new Date("2026-12-08T17:30:05Z")), "20261209003005");
});

// ---------- Tạo yêu cầu ----------
test("tạo yêu cầu: số tiền từ grand_total ×100, txn_ref riêng, hết hạn 15 phút, URL có chữ ký hợp lệ", async () => {
  const data = await create(1203, CUSTOMER, { amount: 1000 });
  assert.equal(data.amount, 278000);
  assert.equal(data.txn_ref, "ML1203T1");
  assert.equal(data.reused, false);
  const ttl = new Date(data.expires_at) - new Date(store.state.attempts[0].created_at);
  assert.equal(ttl, 15 * 60_000);
  const url = new URL(data.payment_url);
  assert.equal(url.origin + url.pathname, FAKE_ENV.VNPAY_PAYMENT_URL);
  const params = Object.fromEntries(url.searchParams);
  assert.equal(params.vnp_Amount, "27800000");
  assert.equal(params.vnp_IpAddr, "127.0.0.1");
  assert.equal(params.vnp_TxnRef, "ML1203T1");
  assert.equal(signature.verifyVnpaySignature({ params, hashSecret: FAKE_ENV.VNPAY_HASH_SECRET }), true);
  assert.equal(order(1203).order_status, "awaiting_payment", "không đổi order_status");
});

test("tạo lại khi URL cũ còn hạn: dùng lại lần thử cũ, không tạo txn_ref mới", async () => {
  const first = await create();
  const second = await create();
  assert.equal(second.reused, true);
  assert.equal(second.txn_ref, first.txn_ref);
  assert.equal(store.state.attempts.length, 1);
});

test("URL cũ hết hạn: lần thử cũ expired, tạo lần thử mới với txn_ref mới", async () => {
  const first = await create();
  attemptOf(first.txn_ref).expires_at = new Date(Date.now() - 1000);
  const second = await create();
  assert.equal(attemptOf(first.txn_ref).status, "expired");
  assert.equal(second.txn_ref, "ML1203T2");
});

test("không tạo yêu cầu cho đơn đã paid, đơn COD, đơn của người khác, đơn quá hạn 24 giờ", async () => {
  order(1203).payment_status = "paid";
  await assert.rejects(create(), { status: 409, code: "ORDER_ALREADY_PAID" });
  order(1203).payment_status = "unpaid";
  await assert.rejects(create(1204), { status: 400, code: "PAYMENT_METHOD_MISMATCH" });
  await assert.rejects(create(1203, { id: 99, role: "customer" }), { status: 403 });
  await assert.rejects(create(9999), { status: 404 });
  order(1203).payment_due_at = new Date(Date.now() - 1000);
  await assert.rejects(create(), { status: 409, code: "PAYMENT_WINDOW_EXPIRED" });
  assert.equal(store.state.attempts.length, 0);
});

test("thiếu cấu hình hoặc cổng không phải Sandbox: 503, không lộ secret", async () => {
  process.env.VNPAY_PAYMENT_URL = "https://pay.vnpay.vn/vpcpay.html";
  await assert.rejects(create(), (error) => error.status === 503 && !error.message.includes(FAKE_ENV.VNPAY_HASH_SECRET));
  delete process.env.VNPAY_HASH_SECRET;
  await assert.rejects(create(), { status: 503, code: "VNPAY_NOT_CONFIGURED" });
});

// ---------- IPN P1–P10 ----------
test("P1 thành công: lần thử succeeded, đơn paid đúng một lần, đơn chuyển Chờ sản xuất (phần của Quyên)", async () => {
  const { txn_ref } = await create();
  const result = await ipn(callback(attemptOf(txn_ref)));
  assert.deepEqual(result, { RspCode: "00", Message: "Confirm Success" });
  assert.equal(attemptOf(txn_ref).status, "succeeded");
  assert.equal(attemptOf(txn_ref).gateway_txn_no, "14226112");
  assert.equal(order(1203).payment_status, "paid");
  // QUY TẮC THIẾT KẾ 10/12: bỏ duyệt thiết kế; Quyên chuyển đơn awaiting_payment → approved ("Chờ sản xuất"),
  // trừ lượt voucher và ghi lịch sử trong cùng transaction IPN.
  assert.equal(order(1203).order_status, "approved");
  assert.deepEqual(store.state.consumedVouchers, [1203]);
  assert.equal(store.state.orderHistory.at(-1).actorType, "system");
  assert.equal(store.state.events.at(-1).processingResult, "applied");
  assert.equal(store.state.events.at(-1).rawParams.vnp_SecureHash, undefined, "không lưu chữ ký");
});

test("P2 thất bại: lần thử failed, đơn giữ unpaid", async () => {
  const { txn_ref } = await create();
  const result = await ipn(callback(attemptOf(txn_ref), { vnp_ResponseCode: "51", vnp_TransactionStatus: "02" }));
  assert.equal(result.RspCode, "00");
  assert.equal(attemptOf(txn_ref).status, "failed");
  assert.equal(order(1203).payment_status, "unpaid");
});

test("P3 khách hủy (mã 24): lần thử cancelled, đơn giữ unpaid, có thể thử lại", async () => {
  const { txn_ref } = await create();
  await ipn(callback(attemptOf(txn_ref), { vnp_ResponseCode: "24", vnp_TransactionStatus: "02" }));
  assert.equal(attemptOf(txn_ref).status, "cancelled");
  assert.equal(order(1203).payment_status, "unpaid");
  const retry = await create();
  assert.equal(retry.txn_ref, "ML1203T2");
});

test("P4 phản hồi chậm: Return URL báo thành công nhưng chưa có IPN thì chỉ hiển thị chờ xác minh", async () => {
  const { txn_ref } = await create();
  const data = await readVnpayReturn({ query: callback(attemptOf(txn_ref)) });
  assert.equal(data.display_status, "awaiting_verification");
  assert.equal(data.gateway_reported_success, true);
  assert.equal(attemptOf(txn_ref).status, "pending");
  assert.equal(order(1203).payment_status, "unpaid");
  await ipn(callback(attemptOf(txn_ref)));
  const after = await readVnpayReturn({ query: callback(attemptOf(txn_ref)) });
  assert.equal(after.display_status, "paid_verified");
});

test("Return URL sai chữ ký: 400, không đổi dữ liệu", async () => {
  const { txn_ref } = await create();
  const query = { ...callback(attemptOf(txn_ref)), vnp_Amount: "1" };
  await assert.rejects(readVnpayReturn({ query }), { status: 400, code: "VNPAY_SIGNATURE_INVALID" });
});

test("P5 IPN lặp: không ghi lại, trả 02, ghi event duplicate", async () => {
  const { txn_ref } = await create();
  const params = callback(attemptOf(txn_ref));
  await ipn(params);
  const again = await ipn(params);
  assert.deepEqual(again, { RspCode: "02", Message: "Order already confirmed" });
  assert.equal(order(1203).payment_status, "paid");
  assert.equal(store.state.events.at(-1).processingResult, "duplicate");
});

test("P5 hai IPN đến đồng thời: chỉ một lần được ghi nhận", async () => {
  const { txn_ref } = await create();
  const params = callback(attemptOf(txn_ref));
  const results = await Promise.all([ipn(params), ipn(params)]);
  assert.deepEqual(results.map((r) => r.RspCode).sort(), ["00", "02"]);
  assert.equal(store.state.events.filter((e) => e.processingResult === "applied").length, 1);
});

test("P6 sai chữ ký: 97, không đổi trạng thái, ghi event rejected", async () => {
  const { txn_ref } = await create();
  const params = { ...callback(attemptOf(txn_ref)), vnp_ResponseCode: "00", vnp_SecureHash: "0".repeat(128) };
  const result = await ipn(params);
  assert.deepEqual(result, { RspCode: "97", Message: "Invalid signature" });
  assert.equal(attemptOf(txn_ref).status, "pending");
  assert.equal(order(1203).payment_status, "unpaid");
  assert.equal(store.state.events.at(-1).signatureValid, false);
});

test("P7 sai mã đơn (txn_ref không tồn tại): 01, ghi event rejected", async () => {
  await create();
  const result = await ipn(callback({ txn_ref: "ML9999T1", amount: 278000 }));
  assert.equal(result.RspCode, "01");
  assert.equal(store.state.events.at(-1).processingResult, "rejected");
  assert.equal(order(1203).payment_status, "unpaid");
});

test("P8 sai số tiền: 04, lần thử và đơn needs_review, không sửa grand_total", async () => {
  const { txn_ref } = await create();
  const result = await ipn(callback(attemptOf(txn_ref), { vnp_Amount: "100000" }));
  assert.equal(result.RspCode, "04");
  assert.equal(attemptOf(txn_ref).status, "needs_review");
  assert.equal(attemptOf(txn_ref).amount_matched, false);
  assert.equal(attemptOf(txn_ref).reconciliation_status, "pending");
  assert.equal(order(1203).payment_status, "needs_review");
  assert.equal(order(1203).grand_total, 278000);
});

test("P9 thành công sau khi đơn đã hủy: đối soát, giữ trạng thái hủy, không khôi phục đơn", async () => {
  const { txn_ref } = await create();
  order(1203).order_status = "cancelled";
  const result = await ipn(callback(attemptOf(txn_ref)));
  assert.equal(result.RspCode, "00");
  assert.equal(attemptOf(txn_ref).status, "needs_review");
  assert.equal(attemptOf(txn_ref).reconciliation_status, "pending");
  assert.match(attemptOf(txn_ref).reconciliation_note, /đã hủy/);
  assert.equal(order(1203).order_status, "cancelled");
  assert.notEqual(order(1203).payment_status, "paid");
});

test("P10 hai lần thử cùng thành công: lần đầu succeeded, lần sau needs_review, đơn paid một lần", async () => {
  const first = await create();
  attemptOf(first.txn_ref).expires_at = new Date(Date.now() - 1000);
  const second = await create(); // lần đầu bị đánh dấu expired khi tạo lần mới
  const firstAttempt = attemptOf(first.txn_ref);
  firstAttempt.status = "pending"; // giả lập khách mở hai tab trước khi lần đầu hết hạn
  assert.equal((await ipn(callback(firstAttempt))).RspCode, "00");
  assert.equal((await ipn(callback(attemptOf(second.txn_ref)))).RspCode, "00");
  assert.equal(attemptOf(first.txn_ref).status, "succeeded");
  assert.equal(attemptOf(second.txn_ref).status, "needs_review");
  assert.match(attemptOf(second.txn_ref).reconciliation_note, /trùng/);
  assert.equal(order(1203).payment_status, "paid");
  assert.equal(store.state.attempts.filter((a) => a.order_id === 1203 && a.status === "succeeded").length, 1);
});

// ---------- B2: thứ tự khóa (đơn trước, lần thử sau) ----------
// Mock chỉ kiểm tra thứ tự gọi trong mã; không chứng minh SQL Server thực tế không deadlock.
const orderModel = require("../src/models/payments/order-payment.model");
const attemptModel = require("../src/models/payments/attempt.model");

// Ghi lại thứ tự các thao tác đọc/khóa; `beforeOrderLock` chạy một lần ngay trước khi khóa đơn
// để giả lập dữ liệu bị đổi giữa bước tra cứu không khóa và bước khóa.
function traceLocks(beforeOrderLock) {
  const calls = [];
  const findOrder = orderModel.findOrderForPayment;
  const findAttempt = attemptModel.findPaymentAttempt;
  mock.method(orderModel, "findOrderForPayment", async (args, tx) => {
    if (args.lock) {
      calls.push("lock:order");
      if (beforeOrderLock) { const hook = beforeOrderLock; beforeOrderLock = null; await hook(); }
    }
    return findOrder(args, tx);
  });
  mock.method(attemptModel, "findPaymentAttempt", async (args, tx) => {
    calls.push(args.lock ? "lock:attempt" : (tx ? "read:attempt-in-tx" : "read:attempt"));
    return findAttempt(args, tx);
  });
  for (const name of ["expireStalePendingAttempts", "findReusablePendingAttempt", "getNextAttemptNo", "insertPaymentAttempt"]) {
    const original = attemptModel[name];
    mock.method(attemptModel, name, async (...args) => { calls.push(`attempt:${name}`); return original(...args); });
  }
  return calls;
}

test("B2: tạo yêu cầu VNPay khóa đơn trước mọi thao tác trên payment_attempts", async () => {
  const calls = traceLocks();
  await create();
  assert.equal(calls[0], "lock:order");
  assert.ok(calls.slice(1).every((c) => c.startsWith("attempt:")), calls.join(","));
});

test("B2: IPN đọc lần thử không khóa, rồi trong transaction khóa đơn trước, lần thử sau", async () => {
  const { txn_ref } = await create();
  const calls = traceLocks();
  const result = await ipn(callback(attemptOf(txn_ref)));
  assert.equal(result.RspCode, "00");
  assert.deepEqual(calls, ["read:attempt", "lock:order", "lock:attempt"]);
  assert.equal(order(1203).payment_status, "paid");
});

test("B2: callback khác ghi nhận xong giữa bước tra cứu và bước khóa: trả 02, không ghi lặp", async () => {
  const { txn_ref } = await create();
  const params = callback(attemptOf(txn_ref));
  traceLocks(async () => {
    attemptOf(txn_ref).status = "succeeded";
    order(1203).payment_status = "paid";
  });
  const result = await ipn(params);
  assert.deepEqual(result, { RspCode: "02", Message: "Order already confirmed" });
  assert.equal(store.state.events.at(-1).processingResult, "duplicate");
  assert.equal(store.state.events.filter((e) => e.processingResult === "applied").length, 0);
  assert.equal(store.state.attempts.filter((a) => a.order_id === 1203 && a.status === "succeeded").length, 1);
});

test("B2: đơn bị hủy giữa bước tra cứu và bước khóa: đối soát, không ghi paid, giữ trạng thái hủy", async () => {
  const { txn_ref } = await create();
  const params = callback(attemptOf(txn_ref));
  traceLocks(async () => { order(1203).order_status = "cancelled"; });
  const result = await ipn(params);
  assert.equal(result.RspCode, "00");
  assert.equal(attemptOf(txn_ref).status, "needs_review");
  assert.equal(order(1203).order_status, "cancelled");
  assert.notEqual(order(1203).payment_status, "paid");
});

test("B2: lần thử biến mất sau bước tra cứu: 01, không đổi đơn", async () => {
  const { txn_ref } = await create();
  const params = callback(attemptOf(txn_ref));
  traceLocks(async () => { store.state.attempts = store.state.attempts.filter((a) => a.txn_ref !== txn_ref); });
  const result = await ipn(params);
  assert.equal(result.RspCode, "01");
  assert.equal(order(1203).payment_status, "unpaid");
  assert.equal(store.state.events.at(-1).processingResult, "rejected");
});

test("B2: quan hệ txn_ref ↔ order_id đổi sau bước tra cứu: 99 để VNPay gọi lại, không ghi nhận", async () => {
  const { txn_ref } = await create();
  const params = callback(attemptOf(txn_ref));
  traceLocks(async () => { attemptOf(txn_ref).order_id = 1204; });
  const result = await ipn(params);
  assert.equal(result.RspCode, "99");
  assert.equal(attemptOf(txn_ref).status, "pending");
  assert.equal(order(1203).payment_status, "unpaid");
  assert.equal(order(1204).payment_status, "unpaid");
  assert.match(store.state.events.at(-1).note, /tra cứu và bước khóa/);
});

test("IPN thiếu tham số: 99; thiếu cấu hình: 503 qua error middleware", async () => {
  assert.deepEqual(await ipn({ vnp_ResponseCode: "00" }), { RspCode: "99", Message: "Input data required" });
  delete process.env.VNPAY_HASH_SECRET;
  await assert.rejects(ipn({ vnp_ResponseCode: "00" }), { status: 503 });
});

test("IPN lỗi bất ngờ khi ghi dữ liệu: trả 99 để VNPay gọi lại, không ghi nhận dở dang", async () => {
  const { txn_ref } = await create();
  const idempotency = require("../src/services/payments/idempotency.service");
  mock.method(idempotency, "markOrderPaidOnce", async () => { throw new Error("db down"); });
  const result = await ipn(callback(attemptOf(txn_ref)));
  assert.equal(result.RspCode, "99");
  assert.equal(attemptOf(txn_ref).status, "pending", "rollback lần thử");
  assert.equal(order(1203).payment_status, "unpaid");
});
