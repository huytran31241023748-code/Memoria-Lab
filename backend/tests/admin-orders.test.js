const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const { JSDOM } = require("jsdom");
const model = require("../src/models/orders/order.model");
const { listAdminOrders } = require("../src/services/admin/order-list.service");

const row = {
  order_id: 8, order_code: "ML-0008", recipient_name: "<b>An</b>", recipient_phone: "0900000000",
  first_product_name: "Thiệp", total_quantity: 2, item_count: 1, grand_total: 178000,
  order_status: "approved", payment_status: "unpaid", created_at: "2026-12-11T20:00:00Z",
};
const user = { id: 1, role: "admin" };

// Chặn yêu cầu sai quyền hoặc sai bộ lọc trước khi gọi lớp dữ liệu.
test("Danh sách chỉ dành cho Admin, kiểm tra bộ lọc và phân trang trước khi truy vấn", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-12-11T17:01:00Z") });
  const find = t.mock.method(model, "findOrdersForAdmin", async () => [
    { ...row, product_name_snapshot: "Thiệp", total_count: 23, cancel_reason: "Đặt nhầm", customer_cancelled_at: '2026-12-12T10:00:00Z' },
  ]);
  await assert.rejects(listAdminOrders({}), { status: 401 });
  await assert.rejects(listAdminOrders({ user: { id: 2, role: "customer" } }), { status: 403 });
  for (const query of [{ status: "draft" }, { page: "0" }, { page: "1e9" }, { q: ["a"] }, { from: "2026-12-13" }, { to: "2026-12-17" }, { from: "2026-02-30" }, { payment: "x" }, { from: "2026-12-10", to: "2026-12-09" }]) {
    await assert.rejects(listAdminOrders({ user, query }), { status: 400 });
  }
  assert.equal(find.mock.callCount(), 0);
  const data = await listAdminOrders({ user, query: { status: "approved", page: "2", payment: "unpaid", from: "2026-12-12", to: "2026-12-12", q: " An ", cancel_requested: "1" } });
  assert.deepEqual(find.mock.calls[0].arguments[0], {
    start: new Date("2026-12-11T17:00:00Z"), end: new Date("2026-12-12T17:00:00Z"), payment: "unpaid",
    status: "approved", offset: 20, limit: 20, keyword: "An", cancelRequested: true,
  });
  assert.equal(data.total, 23);
  assert.equal(data.orders[0].cancel_requested, true);
  assert.equal(data.orders[0].customer_cancelled_at, null);
  assert.equal(data.orders[0].first_product_name, "Thiệp");
});

test('API Admin nhận thời điểm khách đã hủy đơn',async t=>{
  t.mock.method(model,'findOrdersForAdmin',async()=>[{...row,order_status:'cancelled',customer_cancelled_at:'2026-12-12T10:00:00Z',total_count:1}]);
  const data=await listAdminOrders({user,query:{}});
  assert.equal(data.orders[0].customer_cancelled_at,'2026-12-12T10:00:00Z');
  assert.equal(data.orders[0].cancel_requested,false);
});

const tick = () => new Promise(resolve => setImmediate(resolve));
const ok = data => Response.json({ success: true, data });
const list = { orders: [row], page: 1, page_size: 20, total: 1 };

// Dựng giao diện Admin với phản hồi giả lập để kiểm tra thao tác trên bảng đơn hàng.
async function setup(t, reply) {
  const { mountAdminOrders } = await import("../../js/admin/orders.js");
  const dom = new JSDOM(readFileSync(resolve(__dirname, "../../admin.html"), "utf8"), { url: "https://memoria.test/admin.html" });
  t.after(() => dom.window.close());
  const { document, Event } = dom.window;
  const panel = document.querySelector('[data-admin-panel="orders"]');
  const root = document.querySelector("#admin-orders-content");
  const urls = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    urls.push([url, options.method || "GET"]);
    return reply(url);
  });
  mountAdminOrders(document);
  assert.equal(urls.length, 0);
  panel.hidden = false;
  panel.dispatchEvent(new Event("admin:pagechange", { bubbles: true }));
  await tick();
  return { root, urls, document, Event };
}

test("Chỉ tải khi mở mục Đơn hàng, thoát HTML và đọc đúng đơn bằng nút Xem chi tiết", async t => {
  const { root, urls, document } = await setup(t, url => url.startsWith("/api/admin/orders?")
    ? ok(list) : ok({ ...row, items: [{ product_name: "Thiệp", quantity: 2, line_total: 178000,
      options: [{ value_label: "Giấy ảnh" }] }], history: [], subtotal: 178000, shipping_fee: 0 }));
  const { mountAdminOrders } = await import("../../js/admin/orders.js");
  mountAdminOrders(document);
  assert.equal(urls.length, 1);
  assert.match(root.textContent, /ML-0008/);
  assert.ok(root.textContent.includes("<b>An</b>"));
  assert.equal(root.querySelector("td b"), null);
  assert.match(root.textContent, /Cần kiểm tra/);
  const button = root.querySelector('[data-open-order="8"]');
  assert.equal(button.textContent.trim(), "Xem chi tiết");
  button.click();
  await tick();
  assert.deepEqual(urls[1], ["/api/admin/orders/8", "GET"]);
  const dialog = root.querySelector("dialog");
  assert.ok(dialog.open);
  assert.equal(root.querySelector("[data-order-list]").hidden, true);
  assert.match(dialog.textContent, /Tóm tắt đơn hàng/);
  assert.match(dialog.textContent, /Thông tin người nhận/);
  assert.match(dialog.textContent, /Giấy ảnh/);
  assert.match(dialog.textContent, /178\.000/);
  dialog.querySelector(".ao-crumb a").click();
  assert.equal(dialog.open, false);
  assert.equal(root.querySelector("[data-order-list]").hidden, false);
});

test("Bộ lọc, phân trang và kết quả rỗng", async t => {
  const { root, urls, Event } = await setup(t, url => url.includes("page=2")
    ? ok({ ...list, orders: [], total: 0 }) : ok({ ...list, total: 21 }));
  const form = root.querySelector("form");
  form.elements.q.value = "  ML-0008 ";
  form.elements.status.value = "approved";
  form.elements.cancel_requested.checked = true;
  form.dispatchEvent(new Event("submit", { cancelable: true }));
  await tick();
  root.querySelector('[data-page="next"]').click();
  await tick();
  const params = new URL(urls[2][0], "https://memoria.test").searchParams;
  assert.deepEqual(Object.fromEntries(params), { page: "2", status: "approved", q: "ML-0008", cancel_requested: "1" });
  assert.equal(root.querySelector("table").hidden, true);
  assert.match(root.textContent, /Không có đơn hàng/);
});

test("Không có quyền thì ẩn bảng và thông báo cho người dùng", async t => {
  const { root } = await setup(t, () => Response.json({}, { status: 403 }));
  assert.match(root.querySelector('[role="alert"]').textContent, /quyền/);
  assert.equal(root.querySelector("table").hidden, true);
  assert.equal(root.getAttribute("aria-busy"), "false");
});

test("Lỗi kết nối cho thử lại và đóng hộp thoại trước khi có phản hồi không hiển thị đơn cũ", async t => {
  let finish;
  let count = 0;
  const { root } = await setup(t, url => {
    if (url === "/api/admin/orders/8") return new Promise(resolve => { finish = resolve; });
    if (count++ === 0) throw new Error("offline");
    return ok(list);
  });
  root.querySelector("[data-retry]").click();
  await tick();
  root.querySelector("[data-open-order]").click();
  const dialog = root.querySelector("dialog");
  assert.equal(dialog.getAttribute("aria-busy"), "true");
  dialog.querySelector("[data-order-close]").click();
  finish(ok({ ...row, items: [] }));
  await tick();
  assert.equal(dialog.open, false);
  assert.equal(root.querySelector("[data-order-detail]").textContent, "");
});

test("GET /api/admin/orders trả 401, 403 hoặc danh sách đúng theo phiên", async t => {
  const { createApp } = require("../src/app");
  const sessions = require("../src/services/auth/session-manager");
  const previous = process.env.APP_BASE_URL;
  process.env.APP_BASE_URL = "https://memoria.example.test";
  const server = createApp({ serveFrontend: false }).listen(0, "127.0.0.1");
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    if (previous === undefined) delete process.env.APP_BASE_URL;
    else process.env.APP_BASE_URL = previous;
  });
  await require("node:events").once(server, "listening");
  const url = "http://127.0.0.1:" + server.address().port + "/api/admin/orders";
  const headers = { Cookie: "__Host-memoria_session=" + "A".repeat(43) };
  let role = "customer";
  t.mock.method(sessions, "resolve", async () => ({ user: { id: 6, role } }));
  const find = t.mock.method(model, "findOrdersForAdmin", async () => [{ ...row, total_count: 1 }]);
  assert.equal((await fetch(url)).status, 401);
  assert.equal((await fetch(url, { headers })).status, 403);
  assert.equal(find.mock.callCount(), 0);
  role = "admin";
  const response = await fetch(url, { headers });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).data.orders[0].order_id, 8);
});

// Cho hai lần lọc trả kết quả ngược thứ tự để phát hiện dữ liệu cũ ghi đè danh sách mới.
test("Đổi trạng thái tự lọc và bỏ qua phản hồi cũ", async t => {
  let finish;
  const { root, Event, urls } = await setup(t, url => url.includes("approved")
    ? new Promise(resolve => { finish = resolve; }) : ok(list));
  const status = root.querySelector("select");
  for (const value of ["approved", "cancelled"]) {
    status.value = value;
    status.dispatchEvent(new Event("change", { bubbles: true }));
  }
  await tick();
  assert.equal(urls.length, 3);
  assert.match(urls[2][0], /status=cancelled/);
  finish(ok({ ...list, orders: [], total: 0 }));
  await tick();
  assert.equal(root.querySelector("table").hidden, false);
});

test("Chọn trên trang, xem nhanh và xóa lựa chọn khi đổi bộ lọc", async t => {
  const { root, Event, urls } = await setup(t, () => ok(list));
  const quick = root.querySelector(".ao-quick");
  quick.showModal = () => quick.setAttribute("open", "");
  quick.close = () => quick.removeAttribute("open");
  root.querySelector("[data-all]").click();
  assert.equal(root.querySelector("[data-select]").checked, true);
  assert.equal(root.querySelector(".ao-bulk").hidden, false);
  root.querySelector("[data-quick]").click();
  assert.match(quick.textContent, /ML-0008/);
  quick.querySelector("[data-dismiss]").click();
  const form = root.querySelector("form");
  form.elements.from.value = "2026-12-12";
  form.elements.payment.value = "unpaid";
  form.elements.payment.dispatchEvent(new Event("change"));
  await tick();
  assert.match(urls[1][0], /from=2026-12-12/);
  assert.match(urls[1][0], /payment=unpaid/);
  assert.equal(root.querySelector("[data-select]").checked, false);
  assert.equal(root.querySelector(".ao-bulk").hidden, true);
});

test("Khoảng ngày sai ẩn kết quả cũ và không cho xuất", async t => {
  const { root, urls, Event } = await setup(t, () => ok(list));
  const { from, to } = root.querySelector("form").elements;
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
  assert.equal(to.max, today);
  to.value = "2099-12-17";
  to.dispatchEvent(new Event("change"));
  assert.equal(urls.length, 1);
  assert.equal(root.querySelector("table").hidden, true);
  assert.equal(root.querySelector("[data-export]").disabled, true);
  assert.match(root.querySelector("[data-date-error]").textContent, /hôm nay/);
  from.value = to.value = today;
  to.dispatchEvent(new Event("change"));
  await tick();
  assert.equal(urls.length, 2);
  assert.equal(root.querySelector("table").hidden, false);
});


test('Admin order detail has its own guarded route and preserves Customer ownership', async t => {
  const { once } = require('node:events');
  const { createApp } = require('../src/app');
  const sessions = require('../src/services/auth/session-manager');
  const itemModel = require('../src/models/orders/order-item.model');
  const historyModel = require('../src/models/orders/state-history.model');
  const previousBase = process.env.APP_BASE_URL;
  process.env.APP_BASE_URL = 'https://memoria.test';
  let currentUser = { id: 25, role: 'customer' };
  t.mock.method(sessions, 'resolve', async () => ({ user: currentUser }));
  const reads = t.mock.method(model, 'findOrderById', async ({ orderId }) => orderId === 8 ? { ...row, user_id: 25, subtotal: 178000 } : null);
  t.mock.method(itemModel, 'findItemsOfOrder', async () => []);
  t.mock.method(itemModel, 'findComponentsOfOrder', async () => []);
  t.mock.method(historyModel, 'findOrderHistory', async () => []);
  const server = createApp({ serveFrontend: false }).listen(0, '127.0.0.1');
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    if (previousBase === undefined) delete process.env.APP_BASE_URL;
    else process.env.APP_BASE_URL = previousBase;
  });
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  const headers = { Cookie: '__Host-memoria_session=' + 'A'.repeat(43) };
  assert.equal((await fetch(base + '/api/admin/orders/8')).status, 401);
  assert.equal((await fetch(base + '/api/admin/orders/8', { headers })).status, 403);
  assert.equal(reads.mock.callCount(), 0, 'Denied callers never read an order');
  const own = await fetch(base + '/api/orders/8', { headers });
  assert.equal(own.status, 200);
  const ownerBody = await own.json();
  currentUser = { id: 26, role: 'customer' };
  assert.equal((await fetch(base + '/api/orders/8', { headers })).status, 404);
  currentUser = { id: 1, role: 'admin' };
  assert.equal((await fetch(base + '/api/orders/8', { headers })).status, 403);
  const admin = await fetch(base + '/api/admin/orders/8', { headers });
  assert.equal(admin.status, 200);
  assert.deepEqual((await admin.json()).data, ownerBody.data);
  const missing = await fetch(base + '/api/admin/orders/999', { headers });
  assert.equal(missing.status, 404);
  assert.equal((await missing.json()).error.code, 'ORDER_NOT_FOUND');
});

// Kiểm tra thao tác gửi lặp và việc tải lại chi tiết đơn khi có xung đột.
test("Order status write deduplicates, retains page and reloads detail on conflict", async t => {
  let release; const pending = new Promise(resolve => { release = resolve; }); let writes = 0;
  const originalConfirm = globalThis.confirm; globalThis.confirm = () => true; t.after(() => { if (originalConfirm) globalThis.confirm = originalConfirm; else delete globalThis.confirm; });
  const detail = {...row, payment_status:"paid", items:[], history:[], subtotal:178000, shipping_fee:0};
  const {root} = await setup(t, url => url.includes("?") ? ok(list) : ok(detail));
  root.querySelector("[data-open-order]").click(); await tick();
  const fetchMock = t.mock.method(globalThis,"fetch",async (url,options={}) => {
    if(options.method === "PATCH") { writes++; assert.deepEqual(JSON.parse(options.body),{status:"in_production"}); await pending; return Response.json({error:{message:"File chưa sẵn sàng"}},{status:409}); }
    return url.includes("?") ? ok(list) : ok(detail);
  });
  const button = root.querySelector("[data-transition]"); button.click(); button.click(); await tick();
  assert.equal(writes,1); assert.equal(button.disabled,true); release();
  for(let i=0;i<5;i++) await tick();
  assert.match(root.querySelector("[data-write-message]").textContent,/File chưa sẵn sàng/);
  assert.ok(fetchMock.mock.calls.some(c=>c.arguments[0].includes("page=1")));
  assert.ok(root.querySelector("[data-transition]"));
});


for(const reject of [false,true])test('Admin cancellation '+(reject?'reject':'approve')+' sends current request id and reloads',async t=>{
  const beforeConfirm=globalThis.confirm,beforePrompt=globalThis.prompt;globalThis.confirm=()=>true;globalThis.prompt=()=> 'Đã vào kế hoạch';t.after(()=>{if(beforeConfirm)globalThis.confirm=beforeConfirm;else delete globalThis.confirm;if(beforePrompt)globalThis.prompt=beforePrompt;else delete globalThis.prompt;});
  const detail={...row,payment_status:'paid',items:[],history:[],cancel_reason:'Đặt nhầm',cancel_request:{status:'pending',request_id:42,reason:'Đặt nhầm'}};
  const {root}=await setup(t,url=>url.includes('?')?ok(list):ok(detail));root.querySelector('[data-open-order]').click();await tick();
  let writes=0;t.mock.method(globalThis,'fetch',async(url,options={})=>{if(options.method==='POST'){writes++;assert.ok(url.endsWith(reject?'/cancel/reject':'/cancel/approve'));assert.deepEqual(JSON.parse(options.body),reject?{request_id:42,reason:'Đã vào kế hoạch'}:{request_id:42});return ok(reject?{cancel_request:{status:'rejected'}}:{refund_manual:true});}return url.includes('?')?ok(list):ok(detail);});
  root.querySelector(reject?'[data-cancel-reject]':'[data-cancel-approve]').click();for(let i=0;i<5;i++)await tick();assert.equal(writes,1);assert.match(root.querySelector('[data-write-message]').textContent,reject?/từ chối/:/hoàn tiền thủ công/);
});
