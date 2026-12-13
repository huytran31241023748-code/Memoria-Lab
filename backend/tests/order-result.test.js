// Giao diện xác nhận đơn. Các yêu cầu mạng đều được thay bằng phản hồi kiểm thử.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const { JSDOM } = require("jsdom");

const html = readFileSync(resolve(__dirname, "../../order-result.html"), "utf8");
const order = {
  order_id: 7, order_code: "ML-007", order_status: "awaiting_payment", payment_status: "unpaid",
  payment_method: "VNPAY", payment_due_at: "2099-02-03T10:05:00Z", can_pay: true,
  subtotal: 200000, shipping_fee: 20000, discount_total: 10000, grand_total: 210000,
  items: [{ product_id: 4, product_name: "Thiệp <b>riêng</b>", quantity: 2, line_total: 200000,
    design_id: 32, version_id: 40, preview_file_id: 85, options: [{ option_label: "Phong bì", value_label: "Giấy kraft" }] }],
};
const ok = (data) => Response.json({ success: true, data });
const error = (status, code) => Response.json({ success: false, error: { code } }, { status });
const tick = () => new Promise((resolve) => setImmediate(resolve));

async function openPage(t, changes = {}, query = "order=7", options = {}) {
  const dom = new JSDOM(html, { url: `https://memoria.test/order-result.html?${query}` });
  t.after(() => dom.window.close());
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, init = {}) => {
    const path = new URL(url, dom.window.location.href).pathname;
    calls.push({ path, method: init.method || "GET", body: init.body });
    if (path === "/account.html") return new Response(options.account || "");
    if (path === "/api/orders/7") {
      if (options.read) return options.read();
      return ok({ ...order, ...changes });
    }
    if (path === "/api/payments/vnpay/return") return options.verify?.() || error(400, "VNPAY_SIGNATURE_INVALID");
    if (path === "/api/payments/vnpay/create") return error(503, "VNPAY_NOT_CONFIGURED");
    if (path === "/api/products") return ok([{ id: 4, image: "images/item.jpg", price: 1 }]);
    return error(404, "ORDER_NOT_FOUND");
  });
  const { mountOrderResult } = await import("../../js/checkout/result.js");
  const doc = dom.window.document;
  options.setup?.(dom.window);
  await mountOrderResult(doc);
  await tick();
  return { doc, box: doc.querySelector("#order-result"), calls };
}

test("Xác nhận đơn dùng tiêu đề giỏ, giá và lựa chọn lúc đặt, ảnh đúng phiên bản và hạn giờ Việt Nam", async (t) => {
  const { doc, box, calls } = await openPage(t, {}, "order=7&payment_status=paid");
  assert.equal(doc.querySelector(".order-result-lead .cart-heading h1")?.textContent, "Xác nhận đơn hàng");
  assert.ok(doc.querySelector(".order-result-lead > #payment-result"));
  assert.equal(doc.querySelector(".checkout-steps"), null);
  assert.match(box.textContent, /ML-007/);
  assert.match(box.textContent, /Đặt hàng thành công/);
  assert.doesNotMatch(box.textContent, /Thanh toán thành công|Chờ sản xuất/);
  assert.match(box.textContent, /17:05/);
  assert.match(box.textContent, /03\/02\/2099/);
  assert.match(box.textContent, /Phong bì.*Giấy kraft/);
  assert.match(box.textContent, /210\.000/);
  assert.equal(box.querySelector("li b"), null);
  assert.ok(box.querySelector('a[href="order-detail.html?order=7"]'));
  assert.ok(box.querySelector("[data-pay-now]"));
  assert.ok(calls.every(c => c.method === "GET"));
  const img = box.querySelector("li img");
  assert.match(img.src, /\/api\/designs\/32\/assets\/40\/preview$/);
  img.dispatchEvent(new doc.defaultView.Event("error"));
  await tick();
  assert.match(img.src, /images\/item.jpg$/);
  assert.match(box.textContent, /200\.000/);
});

test("Thử lại khi không mở được VNPay chỉ gửi ID đơn cũ, khóa bấm lặp và mở lại khi thất bại", async (t) => {
  const { box, calls } = await openPage(t, {}, "order=7&pay=retry");
  assert.match(box.textContent, /Chưa mở được/);
  const button = box.querySelector("[data-pay-now]");
  button.click();
  assert.equal(button.disabled, true);
  button.click();
  await tick();
  assert.equal(box.querySelector("[data-pay-now]").disabled, false);
  assert.deepEqual(calls.filter(c => c.method !== "GET"), [
    { path: "/api/payments/vnpay/create", method: "POST", body: '{"order_id":7}' },
  ]);
});

for (const [name, changes, label] of [
  ["dữ liệu lệch", { order_status: "approved" }, "Cần kiểm tra"],
  ["đã hủy", { order_status: "cancelled" }, "Đã hủy"],
  ["hủy sau thanh toán", { order_status: "cancelled", payment_status: "paid" }, "Đã hủy"],
  ["hết hạn", { payment_due_at: "2001-05-01T00:00:00Z" }, "hết hạn"],
  ["chờ hủy", { cancel_request: { status: "pending" } }, "yêu cầu hủy"],
  ["không có quyền trả tiền", { can_pay: false }, "Chưa thanh toán"],
  ["đối soát", { payment_status: "needs_review" }, "Đang đối soát"],
  ["hoàn tiền", { payment_status: "refund_requested", order_status: "cancelled" }, "Đang yêu cầu hoàn tiền"],
  ["hoàn xong", { payment_status: "refunded", order_status: "cancelled" }, "Đã hoàn tiền"],
]) {
  test(`Đơn ${name} không báo thành công hoặc mời thanh toán`, async (t) => {
    const { box } = await openPage(t, changes, "order=7&pay=retry");
    assert.ok(box.textContent.includes(label));
    assert.doesNotMatch(box.textContent, /thành công|Chờ sản xuất|Email xác nhận|Chưa mở được|✓/i);
    assert.equal(box.querySelector("[data-pay-now]"), null);
  });
}

test("Đã thanh toán, chờ sản xuất và đi đúng trang tài khoản khi đã tích hợp PR 55", async (t) => {
  const { box } = await openPage(t, { order_status: "approved", payment_status: "paid" }, "order=7", {
    account: '<section id="orders"><div data-orders-detail hidden></div></section>',
  });
  assert.match(box.textContent, /Thanh toán thành công/);
  assert.match(box.textContent, /Chờ sản xuất/);
  assert.ok(box.querySelector('a[href="account.html#orders/7"]'));
  assert.equal(box.querySelector("[data-pay-now]"), null);
});

test("Return không hợp lệ không dùng order trên URL để tải đơn", async (t) => {
  const { calls, doc } = await openPage(t, {}, "order=7&vnp_TxnRef=bad&vnp_ResponseCode=00");
  assert.match(doc.body.textContent, /Không xác minh được/);
  assert.ok(!calls.some(c => c.path.startsWith("/api/orders")));
});

test("Hủy giao dịch không hủy đơn, chỉ khối của Vũ Huy cho thử lại đúng đơn được xác minh", async (t) => {
  const { calls, doc } = await openPage(t, {}, "order=99&vnp_TxnRef=test", {
    verify: () => ok({ order_id: 7, display_status: "cancelled" }),
  });
  assert.match(doc.body.textContent, /ML-007/);
  assert.match(doc.body.textContent, /hủy giao dịch/);
  assert.equal(doc.querySelectorAll("[data-payment-retry], [data-pay-now]").length, 1);
  assert.ok(!calls.some(c => c.path === "/api/orders/99" || c.method !== "GET"));
});

test("Lỗi kết nối có hướng dẫn tiếng Việt và thử tải lại", async (t) => {
  const { box } = await openPage(t, {}, "order=7", { read: () => { throw new TypeError("Failed to fetch"); } });
  assert.doesNotMatch(box.textContent, /Failed to fetch/);
  assert.match(box.textContent, /Thử lại/);
});

test("Khi đơn thay đổi trong tab cũ, kiểm tra lại quyền thanh toán trước khi mở cổng", async (t) => {
  let current = order;
  const { box, calls } = await openPage(t, {}, "order=7", { read: () => ok(current) });
  current = { ...order, can_pay: false, payment_status: "paid", order_status: "approved" };
  box.querySelector("[data-pay-now]").click();
  await tick();
  assert.ok(calls.every(c => c.method === "GET"));
  assert.match(box.textContent, /Chờ sản xuất/);
  assert.equal(box.querySelector("[data-pay-now]"), null);
});

test("Khi có yêu cầu hủy, kể cả thử lại từ khối VNPay cũng không gửi lệnh thanh toán", async (t) => {
  const { doc, calls } = await openPage(t, { can_pay: false, cancel_request: { status: "pending" } }, "vnp_TxnRef=test", {
    verify: () => ok({ order_id: 7, display_status: "failed" }),
  });
  doc.querySelector("[data-payment-retry]")?.click();
  await tick();
  assert.ok(calls.every(c => c.method === "GET"));
  assert.equal(doc.querySelector("[data-pay-now]"), null);
});

test("Xác minh thành công dùng chung dữ liệu đơn và không lặp tiêu đề thanh toán", async (t) => {
  const { doc, calls } = await openPage(t, {
    order_status: "in_production", payment_status: "paid", can_pay: false, items: [],
  }, "vnp_TxnRef=test", {
    verify: () => ok({ order_id: 7, display_status: "paid_verified", order_code: order.order_code, order_total: order.grand_total }),
  });
  assert.equal(calls.filter(c => c.path === "/api/orders/7").length, 1);
  assert.equal(doc.body.textContent.match(/Thanh toán thành công/g)?.length, 1);
  assert.ok(doc.querySelector(".order-result__icon--check svg"));
  assert.match(doc.body.textContent, /Đang in và đóng gói/);
  assert.equal(doc.querySelector("[data-pay-now], [data-payment-retry]"), null);
});

test("Quay lại từ VNPay nhưng đơn không thuộc phiên hiện tại thì không hiển thị dữ liệu của đơn", async (t) => {
  const { doc, calls } = await openPage(t, {}, "order=99&vnp_TxnRef=test", {
    verify: () => ok({ order_id: 7, display_status: "paid_verified", order_code: "ML-007", order_total: 210000 }),
    read: () => error(404, "ORDER_NOT_FOUND"),
  });
  assert.equal(calls.filter(c => c.path === "/api/orders/7").length, 1);
  assert.doesNotMatch(doc.body.textContent, /ML-007|210\.000/);
  assert.equal(doc.querySelector("[data-detail], [data-pay-now], [data-payment-retry]"), null);
});

test("Đơn hết phiên khi thử lại từ VNPay phải xóa thông tin đã tải", async (t) => {
  let expired = false;
  const { doc, calls } = await openPage(t, {}, "vnp_TxnRef=test", {
    verify: () => ok({ order_id: 7, display_status: "failed" }),
    read: () => expired ? error(401, "AUTH_REQUIRED") : ok(order),
  });
  assert.match(doc.body.textContent, /ML-007/);
  expired = true;
  doc.querySelector("[data-payment-retry]").click();
  await tick();
  assert.doesNotMatch(doc.body.textContent, /ML-007/);
  assert.ok(doc.querySelector('#order-result a[href^="login.html"]'));
  assert.ok(calls.every(c => c.method === "GET"));
});

test("Chưa đăng nhập không lộ thông tin nhận hàng hoặc chuyển về giỏ", async (t) => {
  const { box, doc } = await openPage(t, {}, "order=7", { read: () => error(401, "AUTH_REQUIRED") });
  assert.ok(box.querySelector('a[href^="login.html"]'));
  assert.equal(doc.location.pathname, "/order-result.html");
  assert.doesNotMatch(box.textContent, /ML-007/);
});

for (const [status, payment, stage, retry] of [
  ["awaiting_verification", "unpaid", "awaiting_payment", false],
  ["under_review", "needs_review", "awaiting_payment", false],
  ["refund_requested", "refund_requested", "cancelled", false],
  ["refunded", "refunded", "cancelled", false],
  ["failed", "unpaid", "awaiting_payment", true],
  ["expired", "unpaid", "awaiting_payment", true],
]) {
  test(`VNPay ${status} chỉ tải một lần đúng đơn được xác minh`, async (t) => {
    const { doc, box, calls } = await openPage(t, {
      payment_status: payment, order_status: stage, can_pay: payment === "unpaid",
    }, "order=99&vnp_TxnRef=test", {
      verify: () => ok({ order_id: 7, display_status: status }),
    });
    assert.deepEqual(calls.filter(c => c.path.startsWith("/api/orders")).map(c => c.path), ["/api/orders/7"]);
    assert.match(box.textContent, /ML-007/);
    assert.doesNotMatch(box.textContent, /Chưa tải được|thành công/i);
    assert.equal(doc.querySelectorAll("[data-pay-now], [data-payment-retry]").length, retry ? 1 : 0);
    assert.ok(calls.every(c => c.method === "GET"));
  });
}

for (const stage of ["in_production", "handed_over", "completed"]) {
  test(`Đơn ${stage} chưa thanh toán phải được cảnh báo như đơn chờ sản xuất`, async (t) => {
    const { box } = await openPage(t, { order_status: stage });
    assert.match(box.textContent, /Cần kiểm tra trạng thái đơn/);
    assert.match(box.textContent, /Chưa thanh toán/);
    assert.doesNotMatch(box.textContent, /Đang in và đóng gói|Đang giao|Hoàn thành/);
    assert.ok(box.querySelector('a[href="contact.html"]'));
    assert.equal(box.querySelector("[data-pay-now], .order-result__icon--check"), null);
  });
}

test("Hủy đơn đã trả tiền thông báo hoàn thủ công, không khẳng định đã hoàn", async (t) => {
  const { box } = await openPage(t, { order_status: "cancelled", payment_status: "paid", refund_manual: true });
  assert.match(box.textContent, /hoàn tiền thủ công/i);
  assert.doesNotMatch(box.textContent, /Đã hoàn tiền/);
  assert.ok(box.querySelector('a[href="contact.html"]'));
  assert.equal(box.querySelector("[data-pay-now], .order-result__icon--check"), null);
});

test("Khi đang đối soát giao dịch, không dùng dấu tích dù đơn đã được trả bằng lần khác", async (t) => {
  const { box, doc } = await openPage(t, { order_status: "approved", payment_status: "paid" }, "vnp_TxnRef=test", {
    verify: () => ok({ order_id: 7, display_status: "under_review" }),
  });
  assert.match(box.textContent, /ML-007/);
  assert.match(box.textContent, /Đã thanh toán/);
  assert.equal(doc.querySelector(".order-result__icon--check, [data-pay-now], [data-payment-retry]"), null);
});

test("Khi mất xác minh xóa đơn cũ, chỉ hiện lại sau khi đã xác minh lại", async (t) => {
  let status = "awaiting_verification";
  const { box, doc } = await openPage(t, {}, "vnp_TxnRef=test", {
    verify: () => status === "invalid" ? error(400, "VNPAY_SIGNATURE_INVALID") : ok({ order_id: 7, display_status: status }),
    read: () => ok(status === "paid_verified"
      ? { ...order, items: [], order_status: "approved", payment_status: "paid", can_pay: false } : order),
  });
  assert.match(box.textContent, /Chưa thanh toán/);
  status = "invalid";
  doc.querySelector("[data-payment-recheck]").click();
  await tick();
  assert.doesNotMatch(doc.body.textContent, /ML-007/);
  status = "paid_verified";
  doc.querySelector("[data-payment-recheck]").click();
  await tick();
  assert.match(box.textContent, /Chờ sản xuất/);
  assert.equal(doc.querySelector("[data-pay-now], [data-payment-retry]"), null);
});

test("Kiểm tra lại vẫn đang đối soát nhưng đã hết phiên phải ẩn đơn cũ", async (t) => {
  let expired = false;
  const { doc, box } = await openPage(t, {}, "vnp_TxnRef=test", {
    verify: () => ok({ order_id: 7, display_status: "under_review" }),
    read: () => expired ? error(401, "AUTH_REQUIRED") : ok({ ...order, payment_status: "needs_review" }),
  });
  assert.match(box.textContent, /ML-007/);
  expired = true;
  doc.querySelector("[data-payment-recheck]").click();
  await tick();
  assert.doesNotMatch(box.textContent, /ML-007/);
  assert.match(box.textContent, /Vui lòng đăng nhập/);
});

test("Hết hạn khi tab đang mở phải đọc lại đơn vì khách có thể đã thanh toán ở tab khác", async (t) => {
  const now = Date.parse("2026-12-11T00:00:00Z");
  const clock = t.mock.method(Date, "now", () => now);
  let current = { ...order, payment_due_at: new Date(now + 60000).toISOString() };
  let expire;
  const { box, calls } = await openPage(t, {}, "order=7", {
    read: () => ok(current),
    setup(win) { t.mock.method(win, "setTimeout", fn => { expire = fn; }); },
  });
  assert.ok(box.querySelector("[data-pay-now]"));
  current = { ...current, order_status: "approved", payment_status: "paid", can_pay: false };
  clock.mock.mockImplementation(() => now + 60000);
  expire();
  assert.equal(box.querySelector("[data-pay-now]"), null);
  await tick();
  assert.match(box.textContent, /Chờ sản xuất/);
  assert.ok(calls.every(c => c.method === "GET"));
});
