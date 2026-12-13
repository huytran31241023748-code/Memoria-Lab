// Kiểm thử hợp đồng luồng VNPay ↔ trang đặt hàng ↔ Dashboard (Vũ Huy, phản hồi leader 13/12/2026).
// Dữ liệu giả lập trong bộ nhớ (MOCK); KHÔNG kết nối SQL Server, KHÔNG gọi cổng VNPay, KHÔNG giao dịch thật.
// Giá trị cấu hình là giá trị giả cho test, không phải khóa Sandbox thật.
const { test, beforeEach, afterEach, mock } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { installFakeStore } = require("./helpers/payment-fakes");
const db = require("../src/models/payments/db-session.model");
const signature = require("../src/services/payments/signature.service");
const { createVnpayPayment } = require("../src/services/payments/vnpay-request.service");
const { processVnpayIpn } = require("../src/services/payments/vnpay-ipn.service");
const { readVnpayReturn } = require("../src/services/payments/vnpay-return.service");

const ROOT = path.resolve(__dirname, "../..");
// Cùng dạng cấu hình production đã ghi trong docs/api/payments-shipping-gd3-handoff.md (mục 3), khóa giả.
const FAKE_ENV = {
  VNPAY_TMN_CODE: "TESTCODE",
  VNPAY_HASH_SECRET: "test-secret-khong-phai-khoa-that",
  VNPAY_PAYMENT_URL: "https://sandbox.vnpaytest.vn/paymentv2/vpcpay.html",
  VNPAY_RETURN_URL: "https://memorialab.vercel.app/order-result.html",
};
const CUSTOMER = { id: 25, role: "customer" };
const ORDERS = () => [
  { order_id: 1301, order_code: "ML20261213-001301", user_id: 25, order_status: "awaiting_payment", payment_method: "VNPAY",
    payment_status: "unpaid", grand_total: 309000, payment_due_at: new Date(Date.now() + 23 * 3600_000) },
];
let store;
const saved = {};
beforeEach(() => {
  for (const [k, v] of Object.entries(FAKE_ENV)) { saved[k] = process.env[k]; process.env[k] = v; }
  store = installFakeStore({ orders: ORDERS() });
  mock.method(console, "error", () => {});
});
afterEach(() => {
  mock.restoreAll();
  for (const k of Object.keys(FAKE_ENV)) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; }
});

const create = () => createVnpayPayment({ user: CUSTOMER, body: { order_id: 1301 }, clientIp: "203.0.113.7" });
function callback(attempt, overrides = {}) {
  const params = {
    vnp_Amount: String(Number(attempt.amount) * 100), vnp_BankCode: "NCB", vnp_CardType: "ATM",
    vnp_OrderInfo: "Thanh toan don hang ML20261213001301", vnp_PayDate: "20261213170112", vnp_ResponseCode: "00",
    vnp_TmnCode: FAKE_ENV.VNPAY_TMN_CODE, vnp_TransactionNo: "14226112", vnp_TransactionStatus: "00",
    vnp_TxnRef: attempt.txn_ref, ...overrides,
  };
  params.vnp_SecureHash = signature.signVnpayParams(params, FAKE_ENV.VNPAY_HASH_SECRET);
  return params;
}
const attemptOf = (txnRef) => store.state.attempts.find((a) => a.txn_ref === txnRef);

/* ---------- A. URL thanh toán (mã QR do trang VNPay tự hiển thị từ chính URL này) ---------- */

test("URL thanh toán: đúng cổng Sandbox vpcpay, Return về order-result.html, không lẫn IPN, đúng đơn và số tiền", async () => {
  const data = await create();
  const url = new URL(data.payment_url);
  assert.equal(url.protocol, "https:");
  assert.equal(url.origin + url.pathname, FAKE_ENV.VNPAY_PAYMENT_URL, "chỉ mở cổng Sandbox đã cấu hình");
  const p = Object.fromEntries(url.searchParams);
  assert.equal(p.vnp_Version, "2.1.0");
  assert.equal(p.vnp_Command, "pay");
  assert.equal(p.vnp_TmnCode, FAKE_ENV.VNPAY_TMN_CODE);
  assert.equal(p.vnp_CurrCode, "VND");
  assert.equal(p.vnp_Amount, String(309000 * 100), "số tiền = grand_total × 100");
  assert.match(p.vnp_TxnRef, /^ML1301T1R[0-9A-HJ-NP-Z]{8}$/, "mã giao dịch gắn với order_id 1301, có phần ngẫu nhiên");
  assert.equal(p.vnp_TxnRef, data.txn_ref);
  assert.match(p.vnp_OrderInfo, /ML20261213001301$/, "nội dung có mã đơn, không dấu, không ký tự đặc biệt");
  assert.equal(p.vnp_ReturnUrl, FAKE_ENV.VNPAY_RETURN_URL, "Return về trang kết quả, không phải API");
  assert.doesNotMatch(p.vnp_ReturnUrl, /\/api\/|ipn/i, "Return URL không trỏ vào IPN");
  assert.ok(Object.keys(p).every((k) => !/ipn/i.test(k)), "IPN không gửi trong yêu cầu (đăng ký trên cổng merchant)");
  assert.equal(p.vnp_BankCode, undefined, "không ép phương thức: khách chọn được thẻ test trên trang VNPay");
  assert.equal(signature.verifyVnpaySignature({ params: p, hashSecret: FAKE_ENV.VNPAY_HASH_SECRET }), true);
  // Đổi số tiền trên URL thì chữ ký không còn hợp lệ.
  assert.equal(signature.verifyVnpaySignature({ params: { ...p, vnp_Amount: "100" }, hashSecret: FAKE_ENV.VNPAY_HASH_SECRET }), false);
});

test("trang đặt hàng chuyển thẳng tới đúng payment_url backend trả về; từ chối link không phải https", async () => {
  const { requestVnpayUrl } = await import(pathToFileURL(path.join(ROOT, "js/checkout/payment.js")).href);
  const data = await create();
  const calls = [];
  globalThis.fetch = async (input, init) => {
    calls.push({ input: String(input), init });
    return new Response(JSON.stringify({ success: true, data }), { status: 200, headers: { "content-type": "application/json" } });
  };
  try {
    assert.equal(await requestVnpayUrl(1301), data.payment_url);
    assert.match(calls[0].input, /payments\/vnpay\/create$/);
    assert.deepEqual(JSON.parse(calls[0].init.body), { order_id: 1301 }, "trình duyệt chỉ gửi order_id, không gửi số tiền");
    globalThis.fetch = async () => new Response(JSON.stringify({ success: true, data: { payment_url: FAKE_ENV.VNPAY_RETURN_URL.replace("https", "http") } }),
      { status: 200, headers: { "content-type": "application/json" } });
    await assert.rejects(requestVnpayUrl(1301), /Chưa lấy được đường dẫn thanh toán VNPay/);
  } finally {
    delete globalThis.fetch;
  }
});

test("website không tự sinh mã QR thanh toán; QR SP7 (trang kỷ niệm) tách biệt với luồng VNPay", () => {
  const paymentFiles = [
    "js/checkout/page.js", "js/checkout/payment.js", "js/checkout/result.js",
    "js/payment-result/index.js", "js/payment-result/result.js",
    "backend/src/services/payments/vnpay-request.service.js", "backend/src/services/payments/vnpay-return.service.js",
    "backend/src/services/payments/vnpay-ipn.service.js",
  ];
  for (const file of paymentFiles) {
    const text = fs.readFileSync(path.join(ROOT, file), "utf8");
    const imports = [...text.matchAll(/(?:import[^"']*|require\()\s*["']([^"']+)["']/g)].map((m) => m[1]);
    assert.ok(imports.every((m) => !/qr/i.test(m) || m.includes("payment-result")), `${file} không dùng thư viện/mô-đun QR`);
    assert.doesNotMatch(text, /toDataURL|QRCode|qrcode/i, `${file} không vẽ mã QR`);
  }
  // Mô-đun QR của SP7 không tham gia thanh toán.
  for (const file of ["backend/src/services/orders/qr-link.service.js", "backend/src/services/memories/qr-code.service.js"]) {
    const text = fs.readFileSync(path.join(ROOT, file), "utf8");
    assert.doesNotMatch(text, /vnpay|payment_url|vpcpay/i, `${file} không chứa URL thanh toán`);
  }
});

/* ---------- B. IPN là nguồn xác nhận duy nhất; Return chỉ đọc ---------- */

test("chưa có IPN: Return báo thành công trên URL vẫn chỉ là 'đang xác minh'; đơn giữ unpaid", async () => {
  const { txn_ref } = await create();
  const view = await readVnpayReturn({ query: callback(attemptOf(txn_ref)) });
  assert.equal(view.display_status, "awaiting_verification");
  assert.equal(store.state.orders[0].payment_status, "unpaid");
  assert.equal(attemptOf(txn_ref).status, "pending");
});

test("IPN hợp lệ ghi paid một lần; IPN lặp trả 02; đơn đã paid không tạo được yêu cầu thanh toán mới", async () => {
  const { txn_ref } = await create();
  assert.deepEqual(await processVnpayIpn({ query: callback(attemptOf(txn_ref)) }), { RspCode: "00", Message: "Confirm Success" });
  assert.deepEqual(await processVnpayIpn({ query: callback(attemptOf(txn_ref)) }), { RspCode: "02", Message: "Order already confirmed" });
  assert.equal(store.state.orders[0].payment_status, "paid");
  assert.equal(store.state.attempts.filter((a) => a.status === "succeeded").length, 1);
  await assert.rejects(create(), { status: 409, code: "ORDER_ALREADY_PAID" });
  const view = await readVnpayReturn({ query: callback(attemptOf(txn_ref)) });
  assert.equal(view.display_status, "paid_verified");
});

/* ---------- C. Dữ liệu IPN ghi ra khớp điều kiện doanh thu của Dashboard (Cường) ---------- */

// Đọc các điều kiện của bảng tạm @verifiedSandboxPayments trong truy vấn Dashboard (chỉ đọc tệp SQL).
function dashboardRevenueRule() {
  const sql = fs.readFileSync(path.join(ROOT, "backend/database/queries/admin-dashboard.sql"), "utf8");
  const block = sql.slice(sql.indexOf("INSERT INTO @verifiedSandboxPayments"), sql.indexOf("GROUP BY o.order_id"));
  assert.ok(block.length > 50, "tìm thấy khối doanh thu đã xác minh");
  const where = block.slice(block.indexOf("WHERE"));
  const preds = [...where.matchAll(/(?:WHERE|AND)\s+([ao])\.(\w+)\s*(=\s*(?:'([^']*)'|(\d+)|[ao]\.(\w+))|IS NOT NULL)/g)].map((m) => ({
    table: m[1], column: m[2], text: m[3].trim(),
    test: (row) => m[3].trim() === "IS NOT NULL" ? row[m[1]][m[2]] != null
      : m[4] !== undefined ? row[m[1]][m[2]] === m[4]
        : m[5] !== undefined ? Number(row[m[1]][m[2]]) === Number(m[5])
          : Number(row[m[1]][m[2]]) === Number(row[m[1] === "a" ? "o" : "a"][m[6]]),
  }));
  return preds;
}
// Quy đổi dòng giả lập sang giá trị như SQL Server trả về (BIT true → 1).
const asSql = (row) => Object.fromEntries(Object.entries(row).map(([k, v]) => [k, v === true ? 1 : v === false ? 0 : v]));
const counted = (rule, attempt, order) => rule.every((p) => p.test({ a: asSql(attempt), o: asSql(order) }));

test("Dashboard: điều kiện doanh thu chỉ dùng cột mà IPN thật sự ghi", () => {
  const rule = dashboardRevenueRule();
  const columns = rule.filter((p) => p.table === "a").map((p) => p.column).sort();
  assert.deepEqual(columns, ["amount", "amount_matched", "currency", "environment", "provider", "responded_at",
    "response_code", "signature_valid", "status", "transaction_status"].sort(), "danh sách điều kiện Dashboard đã đổi: rà lại hợp đồng");
});

test("Dashboard: IPN thành công được tính doanh thu; thất bại, khách hủy, sai số tiền, sai chữ ký thì không", async () => {
  const rule = dashboardRevenueRule();
  const { txn_ref } = await create();
  // Thất bại/hủy/sai số tiền dùng các lần thử khác nhau trên cùng kho giả lập.
  await processVnpayIpn({ query: callback(attemptOf(txn_ref), { vnp_ResponseCode: "24", vnp_TransactionStatus: "02" }) });
  assert.equal(counted(rule, attemptOf(txn_ref), store.state.orders[0]), false, "khách hủy (24) không tính");

  // Lần thử mới (lần cũ đã cancelled) → IPN sai chữ ký: bị từ chối, không ghi kết quả.
  const second = await create();
  const forged = { ...callback(attemptOf(second.txn_ref)), vnp_SecureHash: "0".repeat(128) };
  assert.equal((await processVnpayIpn({ query: forged })).RspCode, "97");
  assert.equal(counted(rule, attemptOf(second.txn_ref), store.state.orders[0]), false, "sai chữ ký không tính");

  // IPN hợp lệ → tính đúng một đơn với đúng grand_total.
  await processVnpayIpn({ query: callback(attemptOf(second.txn_ref)) });
  const paid = store.state.attempts.filter((a) => counted(rule, a, store.state.orders.find((o) => o.order_id === a.order_id)));
  assert.equal(paid.length, 1);
  assert.equal(Number(paid[0].amount), 309000);
  assert.equal(store.state.orders[0].payment_status, "paid");
});

test("Dashboard: IPN báo sai số tiền → đối soát, không tính doanh thu", async () => {
  const rule = dashboardRevenueRule();
  const { txn_ref } = await create();
  const result = await processVnpayIpn({ query: callback(attemptOf(txn_ref), { vnp_Amount: "100" }) });
  assert.equal(result.RspCode, "04");
  assert.equal(attemptOf(txn_ref).status, "needs_review");
  assert.equal(counted(rule, attemptOf(txn_ref), store.state.orders[0]), false);
});

test("model thật ghi đúng hằng số mà Dashboard lọc (provider VNPAY, VND, signature_valid = 1, responded_at)", async () => {
  mock.restoreAll(); // dùng model thật, chỉ thay request SQL bằng request giả (không kết nối DB)
  const attemptModel = require("../src/models/payments/attempt.model");
  const seen = [];
  mock.method(db, "createRequest", async () => ({
    input() {},
    async query(text) { seen.push(text.replace(/\s+/g, " ")); return { recordset: [{}], rowsAffected: [1] }; },
  }));
  await attemptModel.insertPaymentAttempt({ orderId: 1, attemptNo: 1, environment: "sandbox", txnRef: "ML1T1", amount: 1, createdAt: new Date(), expiresAt: new Date() });
  assert.match(seen[0], /VALUES \(@orderId, @attemptNo, 'VNPAY', @environment, @txnRef, @amount, 'VND', 'pending'/);
  await attemptModel.applyAttemptResult({ attemptId: 1, toStatus: "succeeded", fromStatuses: ["pending"], amountMatched: true, reconciliationStatus: "not_required" });
  assert.match(seen[1], /responded_at = ISNULL\(responded_at, SYSUTCDATETIME\(\)\)/);
  assert.match(seen[1], /response_code = @responseCode, transaction_status = @transactionStatus/);
  assert.match(seen[1], /signature_valid = 1, amount_matched = @amountMatched/);
  const { readVnpayConfig } = require("../src/services/payments/vnpay-config.service");
  assert.equal(readVnpayConfig(FAKE_ENV).environment, "sandbox", "lần thử ghi environment = 'sandbox'");
});

/* ---------- D. R1: mã giao dịch không trùng giữa các môi trường dùng chung TMN Code ---------- */

test("buildTxnRef: ML{order_id}T{attempt_no}R{8 ký tự}, chỉ chữ/số, khác nhau giữa các lần sinh", () => {
  const { buildTxnRef } = require("../src/services/payments/vnpay-request.service");
  assert.equal(buildTxnRef(1203, 2, "7KQ2M9XA"), "ML1203T2R7KQ2M9XA");
  const refs = new Set(Array.from({ length: 2000 }, () => buildTxnRef(5, 1)));
  assert.equal(refs.size, 2000, "2000 lần sinh cho cùng đơn/lần thử không trùng");
  for (const ref of refs) assert.match(ref, /^ML5T1R[0-9A-HJ-NP-Z]{8}$/);
  assert.ok(buildTxnRef(9_999_999_999, 999).length <= 64, "vừa ô tìm kiếm Admin (≤ 64) và vnp_TxnRef (≤ 100)");
});

test("R1: hai môi trường cùng order_id 1301 sinh mã khác nhau; IPN của môi trường kia không chạm đơn production", async () => {
  // Môi trường khác (DB thử/local) dùng chung TMN Code + Hash Secret, cũng có đơn 1301.
  const other = await create();
  const otherAttempt = { ...attemptOf(other.txn_ref) };
  // Production: kho dữ liệu riêng, cùng order_id 1301, cùng số tiền.
  mock.restoreAll();
  store = installFakeStore({ orders: ORDERS() });
  mock.method(console, "error", () => {});
  const prod = await create();
  assert.notEqual(prod.txn_ref, other.txn_ref, "cùng ML1301T1 nhưng phần ngẫu nhiên khác");
  // VNPay gửi IPN của giao dịch môi trường kia về URL đã đăng ký (production): chữ ký hợp lệ, số tiền trùng.
  const result = await processVnpayIpn({ query: callback(otherAttempt) });
  assert.equal(result.RspCode, "01", "không tìm thấy lần thử → không ghi nhận");
  assert.equal(store.state.orders[0].payment_status, "unpaid", "đơn production không bị ghi paid nhầm");
  assert.equal(attemptOf(prod.txn_ref).status, "pending");
});

test("mã cũ dạng ML{order_id}T{attempt_no} (đã có trong DB trước khi đổi) vẫn nhận IPN bình thường", async () => {
  mock.restoreAll();
  store = installFakeStore({ orders: ORDERS() });
  mock.method(console, "error", () => {});
  // Lần thử cũ được tạo trước bản sửa: chèn thẳng vào kho giả lập với mã không có hậu tố.
  const attemptModel = require("../src/models/payments/attempt.model");
  const legacy = await attemptModel.insertPaymentAttempt({ orderId: 1301, attemptNo: 1, environment: "sandbox", txnRef: "ML1301T1",
    amount: 309000, createdAt: new Date(), expiresAt: new Date(Date.now() + 15 * 60_000) });
  const result = await processVnpayIpn({ query: callback({ ...legacy, txn_ref: "ML1301T1", amount: 309000 }) });
  assert.deepEqual(result, { RspCode: "00", Message: "Confirm Success" });
  assert.equal(store.state.orders[0].payment_status, "paid");
});
