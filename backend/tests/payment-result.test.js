// Kiểm thử khối kết quả thanh toán (Vũ Huy) theo quy định 10/10.1/10.2 bằng jsdom và API giả (MOCK).
// Không gọi backend thật, không gọi VNPay, không tải file thật.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { JSDOM } = require("jsdom");

const modulePath = pathToFileURL(path.resolve(__dirname, "../../js/payment-result/index.js")).href;
const RETURN_URL = "https://shop.example/order-result.html?vnp_Amount=24900000&vnp_ResponseCode=00&vnp_TransactionStatus=00" +
  "&vnp_TxnRef=ML1203T1&vnp_TmnCode=ABCDEFGH&vnp_SecureHash=abc&order=999";
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

function setup(url = RETURN_URL) {
  const dom = new JSDOM('<section id="payment-result-box"></section><section id="order-result"></section>', { url });
  return { dom, box: dom.window.document.querySelector("#payment-result-box"), location: dom.window.location };
}

const view = (display_status, extra = {}) => ({ order_id: 1203, order_code: "ML20261208-0010", amount: 249000, display_status, ...extra });
const order = (extra = {}) => ({
  order_id: 1203, order_code: "ML20261208-0010", payment_method: "VNPAY", payment_status: "paid", order_status: "approved",
  payment_due_at: new Date(Date.now() + 3600_000).toISOString(), items: [], ...extra,
});
const item = (extra) => ({ order_item_id: 1, product_id: 2, product_name: "Khung ảnh", design_id: 11, version_id: 21, memory_id: null, components: [], ...extra });
const apiError = (code, status) => Object.assign(new Error("lỗi"), { code, status });

// API giả: Return trả lần lượt theo danh sách; orders/:id trả đơn cho đúng 1203, đơn khác 403.
function fakeApi({ returns, orderData = order() }) {
  const calls = [];
  const request = async (resource, options = {}) => {
    calls.push([options.method || "GET", resource]);
    if (resource.startsWith("payments/vnpay/return")) {
      const next = returns.length > 1 ? returns.shift() : returns[0];
      if (next instanceof Error) throw next;
      return { data: next };
    }
    if (resource === "orders/1203") {
      if (orderData instanceof Error) throw orderData;
      return { data: typeof orderData === "function" ? orderData() : orderData };
    }
    throw apiError("FORBIDDEN", 403);
  };
  return { request, calls };
}

const buttons = (box) => [...box.querySelectorAll(".payment-result__actions .btn")].map((b) => b.textContent);

test("không có tham số VNPay: không làm gì, không gọi API", async () => {
  const { mountPaymentResult, hasVnpayReturn } = await import(modulePath);
  const { box, location } = setup("https://shop.example/order-result.html?order=1203");
  const { request, calls } = fakeApi({ returns: [view("paid_verified")] });
  assert.equal(hasVnpayReturn(location), false);
  assert.equal(await mountPaymentResult(box, location, { request }), null);
  assert.equal(calls.length, 0);
});

test("chỉ gửi vnp_* lên backend; order trên URL không được dùng, đơn đọc theo order_id backend trả về", async () => {
  const { mountPaymentResult } = await import(modulePath);
  const { box, location } = setup();
  const { request, calls } = fakeApi({ returns: [view("paid_verified")] });
  const result = await mountPaymentResult(box, location, { request, probeAsset: async () => false });
  assert.doesNotMatch(calls[0][1], /(^|&|\?)order=/);
  assert.equal(result.orderId, 1203);
  assert.ok(calls.every(([, resource]) => !resource.includes("999")), "không dùng order=999 trên URL");
});

test("Return đến trước IPN (ResponseCode=00 trên URL): đang xác minh, nút Xem đơn + Kiểm tra lại, không hiện thành công", async () => {
  const { mountPaymentResult } = await import(modulePath);
  const { box, location } = setup();
  const timers = [];
  const { request, calls } = fakeApi({ returns: [view("awaiting_verification", { gateway_outcome: "success" })] });
  await mountPaymentResult(box, location, { request, setTimer: (fn) => timers.push(fn) });
  assert.match(box.textContent, /Đang xác minh thanh toán/);
  assert.doesNotMatch(box.textContent, /Thanh toán thành công|Tải thành phẩm|Tiếp tục thanh toán/);
  assert.deepEqual(buttons(box), ["Xem đơn hàng", "Kiểm tra lại trạng thái"]);
  assert.equal(timers.length, 1, "tự kiểm tra lại");
  assert.ok(!calls.some(([, r]) => r.startsWith("orders/")), "chưa xác nhận thì không mở hành động sau mua");
});

test("tự kiểm tra lại: IPN cập nhật thì chuyển sang thành công; giới hạn số lần tự kiểm tra", async () => {
  const { mountPaymentResult } = await import(modulePath);
  const { box, location } = setup();
  const timers = [];
  const changes = [];
  const { request } = fakeApi({ returns: [view("awaiting_verification"), view("paid_verified")] });
  await mountPaymentResult(box, location, { request, probeAsset: async () => false, setTimer: (fn) => timers.push(fn), onStatusChange: (v) => changes.push(v.display_status) });
  await timers.shift()();
  assert.match(box.textContent, /Thanh toán thành công/);
  assert.deepEqual(changes, ["awaiting_verification", "paid_verified"]);
  assert.equal(timers.length, 0);

  const second = setup();
  const capped = [];
  const api = fakeApi({ returns: [view("awaiting_verification")] });
  await mountPaymentResult(second.box, second.location, { request: api.request, maxAutoChecks: 2, setTimer: (fn) => capped.push(fn) });
  while (capped.length) await capped.shift()();
  assert.equal(api.calls.length, 3);
  assert.ok(second.box.querySelector("[data-payment-recheck]"));
});

test("thành công đã xác minh: hiện mã đơn, số tiền, trạng thái từ backend; không có nút thanh toán lại", async () => {
  const { mountPaymentResult } = await import(modulePath);
  const { box, location } = setup();
  const { request } = fakeApi({ returns: [view("paid_verified")] });
  await mountPaymentResult(box, location, { request, probeAsset: async () => false });
  const facts = box.querySelector(".payment-result__facts").textContent;
  assert.match(facts, /ML20261208-0010/);
  assert.match(facts, /249\.000/);
  assert.match(facts, /Đã thanh toán/);
  assert.equal(box.querySelector("[data-payment-retry]"), null);
  assert.doesNotMatch(box.innerHTML, /vnp_|SecureHash/);
});

test("thất bại và khách hủy: Tiếp tục thanh toán + Xem đơn; hủy giao dịch không đồng nghĩa hủy đơn", async () => {
  const { mountPaymentResult } = await import(modulePath);
  for (const [status, text] of [["failed", /Chưa ghi nhận thanh toán thành công/], ["cancelled", /không hủy đơn hàng/]]) {
    const { box, location } = setup();
    const { request, calls } = fakeApi({ returns: [view(status)], orderData: order({ payment_status: "unpaid", order_status: "awaiting_payment" }) });
    await mountPaymentResult(box, location, { request });
    assert.match(box.textContent, text);
    assert.deepEqual(buttons(box), ["Tiếp tục thanh toán", "Xem đơn hàng"]);
    assert.ok(calls.every(([method]) => method === "GET"), "không tự gọi hủy đơn hay tạo yêu cầu");
  }
});

test("chưa xác định/cần kiểm tra: Kiểm tra trạng thái + Xem đơn + Liên hệ hỗ trợ", async () => {
  const { mountPaymentResult } = await import(modulePath);
  const { box, location } = setup();
  const { request } = fakeApi({ returns: [view("under_review")] });
  await mountPaymentResult(box, location, { request });
  assert.deepEqual(buttons(box), ["Kiểm tra lại trạng thái", "Xem đơn hàng", "Liên hệ hỗ trợ"]);
  for (const [error, pattern] of [
    [apiError("VNPAY_SIGNATURE_INVALID", 400), /Không xác minh được/],
    [apiError("PAYMENT_ATTEMPT_NOT_FOUND", 404), /Không tìm thấy giao dịch/],
    [apiError("HTTP_ERROR", 502), /Chưa tải được/],
  ]) {
    const page = setup();
    const api = fakeApi({ returns: [error] });
    const result = await mountPaymentResult(page.box, page.location, { request: api.request });
    assert.equal(result.orderId, null);
    assert.match(page.box.textContent, pattern);
    assert.doesNotMatch(page.box.textContent, /Thanh toán thành công/);
    assert.ok(page.box.querySelector("[data-payment-recheck]"));
    assert.ok(page.box.querySelector('a[href="contact.html"]'));
  }
});

test("Tiếp tục thanh toán: dùng chính đơn, khóa nút khi đang xử lý, không gửi trùng; đơn đã paid bị backend từ chối thì ẩn nút", async () => {
  const { mountPaymentResult } = await import(modulePath);
  const { box, location } = setup();
  const { request } = fakeApi({ returns: [view("cancelled")], orderData: order({ payment_status: "unpaid", order_status: "awaiting_payment" }) });
  const asked = [];
  let release;
  const requestPayUrl = async (orderId) => {
    asked.push(orderId);
    await new Promise((resolve) => { release = resolve; });
    throw apiError("ORDER_ALREADY_PAID", 409);
  };
  await mountPaymentResult(box, location, { request, requestPayUrl, navigate: () => assert.fail("không chuyển trang") });
  box.querySelector("[data-payment-retry]").click();
  const pay = box.querySelector("[data-payment-retry]");
  assert.equal(pay.disabled, true);
  pay.click();
  assert.deepEqual(asked, [1203], "một yêu cầu, đúng đơn hiện có");
  release();
  await tick();
  assert.equal(box.querySelector("[data-payment-retry]"), null, "đơn đã paid không còn nút thanh toán lại");
  assert.match(box.querySelector('[role="alert"]').textContent, /đã được thanh toán/);
});

test("đơn đã paid / quá hạn / không thuộc VNPay: không hiện nút thanh toán lại", async () => {
  const { canPayAgain } = await import(modulePath);
  assert.equal(canPayAgain(order({ payment_status: "unpaid", order_status: "awaiting_payment" })), true);
  assert.equal(canPayAgain(order({ payment_status: "paid" })), false);
  assert.equal(canPayAgain(order({ payment_status: "needs_review", order_status: "awaiting_payment" })), false);
  assert.equal(canPayAgain(order({ payment_status: "unpaid", order_status: "awaiting_payment", payment_due_at: new Date(Date.now() - 1000).toISOString() })), false);
  assert.equal(canPayAgain(order({ payment_status: "unpaid", order_status: "cancelled" })), false);
  assert.equal(canPayAgain(null), false);
});

test("tải lại trang / mở lại Return / kiểm tra lại: chỉ gọi GET, không tạo yêu cầu thanh toán, đơn, QR", async () => {
  const { mountPaymentResult } = await import(modulePath);
  const all = [];
  for (let i = 0; i < 3; i += 1) {
    const { box, location } = setup();
    const { request, calls } = fakeApi({ returns: [view("paid_verified")], orderData: order({ items: [item({ product_id: 7, memory_id: 501 })] }) });
    await mountPaymentResult(box, location, { request, probeAsset: async () => true, requestPayUrl: () => assert.fail("không tạo yêu cầu") });
    box.querySelector("[data-payment-recheck]")?.click();
    await tick();
    all.push(...calls);
  }
  assert.ok(all.every(([method]) => method === "GET"));
  assert.ok(all.every(([, r]) => /^payments\/vnpay\/return\?|^orders\/1203$/.test(r)));
});

test("đã thanh toán nhưng thành phẩm chưa sẵn sàng: 'Đang chuẩn bị ảnh thành phẩm', không có link tải", async () => {
  const { mountPaymentResult } = await import(modulePath);
  const { box, location } = setup();
  const { request } = fakeApi({ returns: [view("paid_verified")], orderData: order({ items: [item()] }) });
  await mountPaymentResult(box, location, { request, probeAsset: async () => false });
  assert.match(box.textContent, /Khung ảnh: Đang chuẩn bị ảnh thành phẩm/);
  assert.equal(box.querySelector("a[download]"), null);
  assert.equal(box.querySelector(".payment-result__asset img"), null);
});

test("thành phẩm sẵn sàng và có quyền: link tải đúng API thành phẩm của dòng đơn", async () => {
  const { mountPaymentResult } = await import(modulePath);
  const { box, location } = setup();
  const probed = [];
  const { request } = fakeApi({ returns: [view("paid_verified")], orderData: order({ items: [item()] }) });
  await mountPaymentResult(box, location, { request, probeAsset: async (url) => { probed.push(url); return true; } });
  const download = box.querySelector("a[download]");
  const preview = box.querySelector(".payment-result__asset img");
  assert.equal(download.getAttribute("href"), "/api/designs/11/assets/21/print");
  assert.equal(preview.getAttribute("src"), download.getAttribute("href"));
  assert.equal(preview.getAttribute("loading"), "lazy");
  assert.match(download.textContent, /Tải thành phẩm: Khung ảnh/);
  assert.deepEqual(probed, ["/api/designs/11/assets/21/print"]);
  preview.dispatchEvent(new box.ownerDocument.defaultView.Event("error"));
  assert.match(box.querySelector(".payment-result__asset-preview").textContent, /Không tải được ảnh xem trước/);
  assert.equal(box.querySelector("a[download]"), download);
});

test("SP8 có đủ hai thành phẩm theo hai thành phần", async () => {
  const { mountPaymentResult, listFinalAssets } = await import(modulePath);
  const combo = item({ product_id: 8, product_name: "Combo quà", design_id: null, version_id: null, components: [
    { component_no: 1, design_id: 31, version_id: 41 }, { component_no: 2, design_id: 32, version_id: 42 },
  ] });
  assert.deepEqual(listFinalAssets(order({ items: [combo] })).map((a) => a.url), ["/api/designs/31/assets/41/print", "/api/designs/32/assets/42/print"]);
  const { box, location } = setup();
  const { request } = fakeApi({ returns: [view("paid_verified")], orderData: order({ items: [combo] }) });
  await mountPaymentResult(box, location, { request, probeAsset: async (url) => url.includes("/31/") });
  assert.equal(box.querySelectorAll("a[download]").length, 1);
  assert.match(box.textContent, /Combo quà — thành phần 2: Đang chuẩn bị ảnh thành phẩm/);
});

test("SP7 đủ điều kiện có nút Tạo trang kỷ niệm theo order_item_id; SP1 và sản phẩm khác không có", async () => {
  const { mountPaymentResult, listMemoryLinks } = await import(modulePath);
  const items = [
    item({ order_item_id: 71, product_id: 7, product_name: "Album QR", memory_id: 501 }),
    item({ order_item_id: 72, product_id: 7, product_name: "Album QR thiếu mã", memory_id: null }),
    item({ order_item_id: 11, product_id: 1, product_name: "SP1", memory_id: 999 }),
  ];
  assert.deepEqual(listMemoryLinks(order({ items })).map((m) => m.href), ["memory-edit.html?order_item_id=71"]);
  const { box, location } = setup();
  const { request } = fakeApi({ returns: [view("paid_verified")], orderData: order({ items }) });
  await mountPaymentResult(box, location, { request, probeAsset: async () => false });
  const memoryLinks = [...box.querySelectorAll('a[href^="memory-edit.html"]')];
  assert.equal(memoryLinks.length, 1);
  assert.match(memoryLinks[0].textContent, /Album QR/);
  assert.ok(memoryLinks[0].matches(".payment-result__memory .btn--primary"));
  const sections = [...box.children].map((section) => section.className);
  assert.ok(sections.indexOf("payment-result__memory") < sections.indexOf("payment-result__after"));

  const unpaid = setup();
  const api = fakeApi({ returns: [view("awaiting_verification")], orderData: order({ items, payment_status: "unpaid" }) });
  await mountPaymentResult(unpaid.box, unpaid.location, { request: api.request, maxAutoChecks: 0 });
  assert.equal(unpaid.box.querySelector('a[href^="memory-edit.html"]'), null, "chưa xác nhận paid thì không mở trang kỷ niệm");
});

test("đơn thuộc tài khoản khác: API đơn từ chối thì không có link tải hay trang kỷ niệm", async () => {
  const { mountPaymentResult } = await import(modulePath);
  const { box, location } = setup();
  const { request } = fakeApi({ returns: [view("paid_verified")], orderData: apiError("FORBIDDEN", 403) });
  const probed = [];
  await mountPaymentResult(box, location, { request, probeAsset: async (url) => { probed.push(url); return true; } });
  assert.match(box.textContent, /Thanh toán thành công/);
  assert.equal(box.querySelector("a[download]"), null);
  assert.equal(box.querySelector('a[href^="memory-edit.html"]'), null);
  assert.deepEqual(probed, []);
});

test("thành phẩm: phản hồi 403/404/409 của API tải được hiểu là chưa sẵn sàng (không dẫn tới link lỗi)", async () => {
  const { mountPaymentResult } = await import(modulePath);
  const { dom, box, location } = setup();
  const statuses = { "/api/designs/11/assets/21/print": 409 };
  const originalFetch = global.fetch;
  global.fetch = async (url, options) => {
    assert.equal(options.method, "HEAD");
    return { ok: statuses[url] === 200, status: statuses[url] };
  };
  try {
    const { request } = fakeApi({ returns: [view("paid_verified")], orderData: order({ items: [item()] }) });
    await mountPaymentResult(box, location, { request });
    assert.equal(box.querySelector("a[download]"), null);
    assert.match(box.textContent, /Đang chuẩn bị ảnh thành phẩm/);
  } finally {
    global.fetch = originalFetch;
    dom.window.close();
  }
});

// ---------- Review cuối 11/12 ----------
test("đơn đã paid bởi lần thử khác: báo đúng, không mời thanh toán lại dù lần thử này thất bại", async () => {
  const { mountPaymentResult } = await import(modulePath);
  const { box, location } = setup();
  const { request } = fakeApi({ returns: [view("paid_verified", { paid_by_other_attempt: true, attempt_status: "failed", order_total: 300000 })], orderData: order({ items: [item()] }) });
  await mountPaymentResult(box, location, { request, probeAsset: async () => false });
  assert.match(box.textContent, /Đơn đã được thanh toán/);
  assert.match(box.textContent, /giao dịch khác/);
  assert.match(box.querySelector(".payment-result__facts").textContent, /300\.000/);
  assert.equal(box.querySelector("[data-payment-retry]"), null);
  assert.ok(box.querySelector('a[href="contact.html"]'));

  const page = setup();
  const api = fakeApi({ returns: [view("failed")], orderData: order({ payment_status: "paid", order_status: "approved" }) });
  await mountPaymentResult(page.box, page.location, { request: api.request });
  assert.equal(page.box.querySelector("[data-payment-retry]"), null, "đơn đọc được là paid thì không có nút thanh toán lại");
});

test("đơn đã hoàn tiền / đang hoàn tiền: không hiện thành công, không mở tải thành phẩm hay trang kỷ niệm", async () => {
  const { mountPaymentResult } = await import(modulePath);
  for (const status of ["refund_requested", "refunded"]) {
    const { box, location } = setup();
    const { request, calls } = fakeApi({ returns: [view(status)] });
    await mountPaymentResult(box, location, { request, setTimer: () => assert.fail("trạng thái cuối, không tự kiểm tra lại") });
    assert.match(box.textContent, /hoàn tiền/);
    assert.doesNotMatch(box.textContent, /Thanh toán thành công/);
    assert.deepEqual(buttons(box), ["Xem đơn hàng", "Liên hệ hỗ trợ"]);
    assert.ok(!calls.some(([, r]) => r.startsWith("orders/")));
  }
});

test("API chi tiết đơn trả 401/403: không mở hành động, không hiện dữ liệu đơn, có hướng dẫn ngắn", async () => {
  const { mountPaymentResult } = await import(modulePath);
  for (const [status, pattern] of [[401, /Đăng nhập bằng tài khoản đã đặt đơn/], [403, /Không tải được chi tiết đơn/]]) {
    const { box, location } = setup();
    const { request } = fakeApi({ returns: [view("failed")], orderData: apiError(status === 401 ? "AUTH_REQUIRED" : "FORBIDDEN", status) });
    await mountPaymentResult(box, location, { request });
    assert.match(box.querySelector(".payment-result__note").textContent, pattern);
    assert.equal(box.querySelector("[data-payment-retry]"), null);
    assert.equal(box.querySelector("a[download]"), null);
    assert.doesNotMatch(box.textContent, /Khách thử|recipient|Phường/);
  }
});

test("thiếu design_id/version_id: hiện 'Đang chuẩn bị ảnh thành phẩm', không gọi kiểm tra file", async () => {
  const { mountPaymentResult, listFinalAssets } = await import(modulePath);
  const missing = item({ design_id: null, version_id: null, product_name: "Khung thiếu file" });
  assert.deepEqual(listFinalAssets(order({ items: [missing] })).map((a) => a.url), [null]);
  const { box, location } = setup();
  const probed = [];
  const { request } = fakeApi({ returns: [view("paid_verified")], orderData: order({ items: [missing] }) });
  await mountPaymentResult(box, location, { request, probeAsset: async (url) => { probed.push(url); return true; } });
  assert.match(box.textContent, /Khung thiếu file: Đang chuẩn bị ảnh thành phẩm/);
  assert.equal(box.querySelector("a[download]"), null);
  assert.deepEqual(probed, []);
});

test("SP8 thiếu một thành phần: vẫn liệt kê đủ 2 mục, mục thiếu 'Đang chuẩn bị', không báo đủ hai thành phẩm", async () => {
  const { mountPaymentResult, listFinalAssets } = await import(modulePath);
  const combo = item({ product_id: 8, product_name: "Combo quà", design_id: null, version_id: null, components: [{ component_no: 1, design_id: 31, version_id: 41 }] });
  assert.deepEqual(listFinalAssets(order({ items: [combo] })).map((a) => [a.label, a.url]), [
    ["Combo quà — thành phần 1", "/api/designs/31/assets/41/print"],
    ["Combo quà — thành phần 2", null],
  ]);
  const { box, location } = setup();
  const { request } = fakeApi({ returns: [view("paid_verified")], orderData: order({ items: [combo] }) });
  await mountPaymentResult(box, location, { request, probeAsset: async () => true });
  assert.equal(box.querySelectorAll("a[download]").length, 1);
  assert.match(box.textContent, /Combo quà — thành phần 2: Đang chuẩn bị ảnh thành phẩm/);
});

test("paid_verified nhưng API chi tiết đơn trả 401/403: không hiện mã đơn, số tiền hay link tải; chỉ hiện thông báo chung", async () => {
  const { mountPaymentResult } = await import(modulePath);
  for (const status of [401, 403]) {
    const { box, location } = setup();
    let probed = 0;
    const { request } = fakeApi({ returns: [view("paid_verified", { order_total: 289000 })], orderData: apiError(status === 401 ? "AUTH_REQUIRED" : "FORBIDDEN", status) });
    await mountPaymentResult(box, location, { request, probeAsset: async () => { probed += 1; return true; } });
    assert.match(box.textContent, /Thanh toán thành công/);
    assert.equal(box.querySelector(".payment-result__facts"), null, `HTTP ${status}: không có khối mã đơn/số tiền`);
    assert.doesNotMatch(box.textContent, /ML20261208-0010|249\.000|289\.000/);
    assert.ok(box.querySelector(".payment-result__note"));
    assert.equal(box.querySelector("a[download]"), null);
    assert.equal(box.querySelector(".payment-result__after"), null);
    assert.equal(box.querySelector("[data-payment-retry]"), null);
    assert.equal(probed, 0);
  }
});

test("kiểm tra lại bị lỗi sau một lần thành công: bỏ kết quả, chi tiết đơn, link tải và trang kỷ niệm cũ", async () => {
  const { mountPaymentResult } = await import(modulePath);
  const { box, location } = setup();
  const paidOrder = order({ items: [item({ order_item_id: 7, product_id: 7, product_name: "Album QR kỷ niệm", memory_id: 501 })] });
  const { request } = fakeApi({ returns: [view("paid_verified"), apiError("NETWORK_ERROR", 0)], orderData: paidOrder });
  await mountPaymentResult(box, location, { request, probeAsset: async () => true });
  assert.ok(box.querySelector(".payment-result__facts"));
  assert.ok(box.querySelector("a[download]"));
  assert.match(box.textContent, /Tạo trang kỷ niệm/);

  // Trạng thái paid_verified không có nút Kiểm tra lại; mô phỏng một lần kiểm tra lại (ví dụ trang tích hợp gọi lại)
  // bằng phần tử có data-payment-recheck, đi đúng nhánh click ủy quyền của khối kết quả.
  const trigger = box.ownerDocument.createElement("button");
  trigger.dataset.paymentRecheck = "";
  box.append(trigger);
  trigger.click();
  for (let i = 0; i < 5; i += 1) await tick();
  assert.match(box.textContent, /Chưa tải được kết quả thanh toán/);
  assert.doesNotMatch(box.textContent, /Thanh toán thành công|ML20261208-0010|249\.000|Tạo trang kỷ niệm|Tải thành phẩm/);
  assert.equal(box.querySelector(".payment-result__facts"), null);
  assert.equal(box.querySelector("a[download]"), null);
  assert.equal(box.querySelector(".payment-result__after"), null);
  assert.equal(box.querySelector("[data-payment-retry]"), null);
  assert.equal(box.querySelector('a[href="#order-result"]'), null);
});

test("cần kiểm tra → bấm Kiểm tra lại → lỗi kết nối: bỏ mã đơn và link Xem đơn của lần trước, vẫn cho kiểm tra lại", async () => {
  const { mountPaymentResult } = await import(modulePath);
  const { box, location } = setup();
  const { request } = fakeApi({ returns: [view("under_review"), apiError("NETWORK_ERROR", 0)] });
  await mountPaymentResult(box, location, { request });
  assert.ok(box.querySelector('a[href="#order-result"]'));
  box.querySelector("[data-payment-recheck]").click();
  for (let i = 0; i < 5; i += 1) await tick();
  assert.match(box.textContent, /Chưa tải được kết quả thanh toán/);
  assert.equal(box.querySelector('a[href="#order-result"]'), null);
  assert.ok(box.querySelector("[data-payment-recheck]"));
});
