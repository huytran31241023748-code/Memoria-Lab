const { test } = require("node:test");
const assert = require("node:assert/strict");
const { JSDOM } = require("jsdom");
const { pathToFileURL } = require("node:url");
const path = require("node:path");

const projectRoot = path.resolve(__dirname, "../..");
const emptyDay = {
  revenueVnd: "0", orderCount: 0, paidOrderCount: 0, averageOrderValueVnd: null,
  newCustomers: 0, soldProductsQuantity: 0, unpaidOrders: 0,
};
const fixture = `
  <section class="admin-panel" data-admin-panel="dashboard">
    <h1 id="admin-dashboard-heading">Dashboard</h1>
    <div id="admin-dashboard-content"></div>
  </section>`;
const emptyData = {
  filter: { from: "2026-12-10", to: "2026-12-11", timeZone: "Asia/Ho_Chi_Minh" },
  units: { currency: "VND", productQuantity: "sản phẩm/đơn vị combo" },
  revenue: { grossVnd: "0", label: "Doanh thu gộp VNPay Sandbox đã xác thực, trước hoàn tiền" },
  totalOrders: 0,
  paidOrderCount: 0,
  averageOrderValueVnd: "0",
  newCustomers: 0,
  soldProductsQuantity: 0,
  unpaidOrders: 0,
  daily: [
    { ...emptyDay, date: "2026-12-10" },
    { ...emptyDay, date: "2026-12-11" },
  ],
  orderStatuses: [],
  bestSellingProducts: [],
  readyToShip: { totalQuantity: 0, label: "Số lượng hiện ở trạng thái sẵn sàng giao", products: [] },
  actionItems: [
    { key: "failedPrintFiles", label: "Dòng đơn có thành phẩm lỗi", available: true, count: 0, href: "#print" },
    { key: "paidOrdersMissingReadyFiles", label: "Đơn đã thanh toán thiếu file sẵn sàng", available: true, count: 0, href: "#print" },
    { key: "paymentsNeedingReconciliation", label: "Thanh toán cần đối soát", available: true, count: 0, href: "#payments" },
    { key: "newContactRequests", label: "Yêu cầu liên hệ mới", available: false, count: null, href: "#contacts" },
  ],
};

async function setup(t, respond, { now = "2026-12-11T05:00:00Z" } = {}) {
  // Dữ liệu mẫu nằm ở 10/12/2026; cố định Date để khoảng 7 ngày không trôi theo ngày CI.
  // Chỉ giả lập Date, giữ timer thật; t.mock tự khôi phục đồng hồ sau mỗi ca kiểm thử.
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse(now) });
  const dom = new JSDOM(fixture, { url: "https://memoria.test/admin.html#dashboard" });
  t.after(() => dom.window.close());
  dom.window.matchMedia = () => ({ matches: true });
  const { loadAdminDashboard } = await import(
    pathToFileURL(path.join(projectRoot, "js/admin/dashboard.js")).href
  );
  const requests = [];
  t.mock.method(globalThis, "fetch", (url, options) => {
    if (String(url).startsWith("/api/admin/orders?")) return Promise.resolve({ok:true,json:async()=>({success:true,data:{orders:[]}})});
    requests.push({ url: String(url), options });
    return respond({ url: String(url), options, index: requests.length - 1 });
  });
  loadAdminDashboard(dom.window.document);
  return {
    document: dom.window.document,
    panel: dom.window.document.querySelector('[data-admin-panel="dashboard"]'),
    requests,
  };
}

function ok(data = emptyData, url) {
  const search = new URL(url, "https://memoria.test").searchParams;
  const from = search.get("from");
  const to = search.get("to");
  const days = Math.floor((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`))
    / (24 * 60 * 60 * 1000)) + 1;
  const existingDays = new Map(data.daily.map(day => [day.date, day]));
  const daily = Array.from({ length: days }, (_, index) => {
    const date = new Date(Date.parse(`${from}T00:00:00Z`) + index * 24 * 60 * 60 * 1000)
      .toISOString().slice(0, 10);
    return existingDays.get(date) || { ...emptyDay, date };
  });
  return Response.json({ success: true, data: {
    ...data,
    productSales: data.productSales || data.bestSellingProducts.map(row => ({ ...row, valueVnd: "10000" })),
    productSalesTotalVnd: data.productSalesTotalVnd || String(data.bestSellingProducts.length * 10000),
    filter: { ...data.filter, from, to },
    daily,
  } });
}

function tick() {
  return new Promise(resolve => setImmediate(resolve));
}

// Mốc UTC có Z kiểm tra ngày Việt Nam độc lập múi giờ máy, kể cả ranh giới ngày/năm và năm nhuận.
for (const { now, from, to } of [
  { now: "2026-12-10T16:59:59Z", from: "2026-12-04", to: "2026-12-10" },
  { now: "2026-12-10T17:00:00Z", from: "2026-12-05", to: "2026-12-11" },
  { now: "2026-12-18T05:00:00Z", from: "2026-12-12", to: "2026-12-18" },
  { now: "2026-12-31T17:00:00Z", from: "2026-12-26", to: "2027-01-01" },
  { now: "2028-02-29T17:00:00Z", from: "2028-02-24", to: "2028-03-01" },
]) {
  test(`Dashboard mặc định đúng 7 ngày Việt Nam tại ${now}`, async t => {
    const view = await setup(t, async ({ url }) => ok(emptyData, url), { now });
    await tick();
    assert.equal(view.requests.length, 1);
    const query = new URL(view.requests[0].url, "https://memoria.test").searchParams;
    const form = view.document.querySelector(".admin-dashboard-filter");
    assert.equal(query.get("from"), from);
    assert.equal(query.get("to"), to);
    assert.equal(form.elements.from.value, from);
    assert.equal(form.elements.to.value, to);
  });
}

test("Dashboard hiển thị dữ liệu 0 hợp lệ và không tải lại khi quay lại panel", async t => {
  const view = await setup(t, async ({ url }) => ok(emptyData, url));
  await tick();
  const root = view.document.querySelector("#admin-dashboard-content");
  assert.equal(view.requests.length, 1);
  assert.equal(root.querySelector("[data-dashboard-results]").hidden, false);
  assert.match(root.querySelector("[data-dashboard-state]").textContent, /số 0 là kết quả hợp lệ/);
  assert.match(root.querySelector(".admin-dashboard-kpis").textContent, /Doanh thu/);
  assert.equal(root.querySelectorAll(".admin-dashboard-card").length, 8);
  assert.match(root.querySelector(".admin-dashboard-action[data-action-key='newContactRequests']").textContent,
    /Chưa kết nối dữ liệu/);
  assert.doesNotMatch(root.querySelector(".admin-dashboard-action[data-action-key='newContactRequests']").textContent, /\b0\b/);

  for (let index = 0; index < 3; index += 1) {
    view.panel.dispatchEvent(new view.panel.ownerDocument.defaultView.CustomEvent("admin:pagechange", {
      detail: { page: "dashboard" },
    }));
  }
  await tick();
  assert.equal(view.requests.length, 1);
});

test("Dashboard chọn cả tám KPI, giữ lựa chọn qua lọc ngày và không gọi API khi đổi biểu đồ", async t => {
  const data = {
    ...emptyData,
    revenue: { ...emptyData.revenue, grossVnd: "1321000" },
    paidOrderCount: 5,
    averageOrderValueVnd: "264200",
    totalOrders: 4,
    daily: [{ ...emptyDay, date: "2026-12-10", revenueVnd: "1000", paidOrderCount: 1, averageOrderValueVnd: "1000", newCustomers: 2 }],
    newCustomers: 2,
    soldProductsQuantity: 10,
    unpaidOrders: 2,
    readyToShip: { ...emptyData.readyToShip, totalQuantity: 3, products: [
      { productId: 8, productName: "Combo", quantity: 3 },
    ] },
    orderStatuses: [
      { status: "awaiting_payment", label: "Chờ thanh toán", count: 1 },
      { status: "in_production", label: "Đang sản xuất", count: 3 },
    ],
    bestSellingProducts: [{
      productId: 1,
      productName: "Photostrip 1×3 – Hàn Quốc",
      imagePath: "images/products/gallery/photostrip-overview.webp",
      quantity: 2,
    }],
    actionItems: emptyData.actionItems.map(item => item.key === "newContactRequests"
      ? { ...item, available: true, count: 4 } : item),
  };
  const view = await setup(t, async ({ url }) => ok(data, url));
  await tick();
  const root = view.document.querySelector("#admin-dashboard-content");
  assert.equal(root.querySelectorAll(".admin-dashboard-order-status").length, 2);
  assert.equal(root.querySelector("[data-status-total]").textContent, "4");
  assert.equal(root.querySelector(".admin-dashboard-product-image").getAttribute("src"),
    "/images/products/gallery/photostrip-overview.webp");
  assert.match(root.querySelector(".admin-dashboard-action[data-action-key='newContactRequests']").textContent, /4/);

  const modes = [...root.querySelectorAll("button[data-dashboard-kpi]")];
  assert.equal(modes.length, 8);
  assert.equal(modes[0].getAttribute("aria-pressed"), "true");
  for (const mode of modes) {
    mode.focus();
    mode.click();
    assert.equal(view.document.activeElement, mode);
    assert.equal(mode.getAttribute("aria-pressed"), "true");
    assert.equal(root.querySelectorAll('button[data-dashboard-kpi][aria-pressed="true"]').length, 1);
    assert.match(root.querySelector(".admin-dashboard-chart-title").textContent,
      new RegExp(mode.dataset.dashboardKpi === "revenue" ? "Doanh thu" : mode.querySelector(".admin-dashboard-card-label").textContent));
  }
  assert.equal(view.requests.length, 1);
  modes[0].click();
  assert.ok(root.querySelector(".admin-dashboard-line"));
  modes[4].click();
  assert.equal(root.querySelector("[data-dashboard-chart] .admin-dashboard-line"), null);
  assert.ok(root.querySelector("[data-dashboard-chart] rect"));
  modes[5].click();
  assert.equal(root.querySelectorAll("[data-dashboard-chart] progress").length, 1);
  assert.match(root.querySelector("[data-dashboard-chart]").textContent, /Photostrip/);
  const sorting = root.querySelector("[data-sales-sort]");
  sorting.value = "value";
  sorting.dispatchEvent(new view.document.defaultView.Event("change", { bubbles: true }));
  assert.match(root.querySelector("[data-sales-list]").textContent, /10.000 ₫/);
  assert.equal(view.requests.length, 1);
  modes[6].click();
  assert.match(root.querySelector("[data-dashboard-chart]").textContent, /Combo/);
  const form = root.querySelector("form");
  form.elements.from.value = "2026-12-10";
  form.elements.to.value = "2026-12-11";
  form.requestSubmit();
  await tick();
  assert.equal(view.requests.length, 2);
  assert.equal(root.querySelector('[data-dashboard-kpi="waiting"]').getAttribute("aria-pressed"), "true");
  assert.match(root.querySelector("[data-dashboard-chart]").textContent, /Combo/);
});

test("Dashboard chuyển từ khoảng có doanh thu sang khoảng rỗng thì bỏ đường biểu đồ và hiển thị số 0", async t => {
  const populated = {
    ...emptyData,
    revenue: { ...emptyData.revenue, grossVnd: "1000" },
    totalOrders: 1, paidOrderCount: 1, averageOrderValueVnd: "1000",
    orderStatuses: [{ status: "approved", label: "Chờ sản xuất", count: 1 }],
    daily: [{ ...emptyDay, date: "2026-12-10", revenueVnd: "1000", orderCount: 1,
      paidOrderCount: 1, averageOrderValueVnd: "1000" }],
  };
  const view = await setup(t, async ({ url }) => {
    const query = new URL(url, "https://memoria.test").searchParams;
    const includesFixture = query.get("from") <= "2026-12-10" && query.get("to") >= "2026-12-10";
    return ok(includesFixture ? populated : emptyData, url);
  });
  await tick();
  const root = view.document.querySelector("#admin-dashboard-content");
  assert.ok(root.querySelector("[data-dashboard-chart] .admin-dashboard-line"));
  assert.match(root.querySelector(".admin-dashboard-card--revenue").textContent, /1.000 ₫/);

  const form = root.querySelector("form");
  form.elements.from.value = "2026-12-12";
  form.elements.to.value = "2026-12-18";
  form.requestSubmit();
  await tick();
  assert.equal(view.requests.length, 2);
  assert.equal(root.querySelector("[data-dashboard-results]").hidden, false);
  assert.equal(root.querySelector("[data-dashboard-chart] .admin-dashboard-line"), null);
  assert.match(root.querySelector("[data-dashboard-chart] .admin-dashboard-empty").textContent, /Không có dữ liệu/);
  assert.match(root.querySelector(".admin-dashboard-card--revenue").textContent, /0 ₫/);
  assert.match(root.querySelector("[data-dashboard-state]").textContent, /số 0 là kết quả hợp lệ/);
  assert.match(root.querySelector("[data-dashboard-range]").textContent, /12\/12\/2026.*18\/12\/2026/);
});

test("Kết quả request cũ không ghi đè bộ lọc đã chọn sau", async t => {
  const pending = [];
  const view = await setup(t, ({ url }) => new Promise(resolve => pending.push({ resolve, url })));
  const root = view.document.querySelector("#admin-dashboard-content");
  const form = root.querySelector("form");
  await tick();
  const from = form.elements.from;
  const to = form.elements.to;
  from.value = "2026-12-10";
  to.value = "2026-12-11";
  form.dispatchEvent(new view.panel.ownerDocument.defaultView.Event("submit", { bubbles: true, cancelable: true }));
  from.value = "2026-12-12";
  to.value = "2026-12-13";
  form.dispatchEvent(new view.panel.ownerDocument.defaultView.Event("submit", { bubbles: true, cancelable: true }));
  assert.equal(pending.length, 3);

  const latest = {
    ...emptyData,
    revenue: { ...emptyData.revenue, grossVnd: "20" },
    filter: { from: "2026-12-12", to: "2026-12-13", timeZone: "Asia/Ho_Chi_Minh" },
  };
  pending[2].resolve(ok(latest, pending[2].url));
  await tick();
  pending[0].resolve(ok({ ...emptyData, revenue: { ...emptyData.revenue, grossVnd: "10" } }, pending[0].url));
  pending[1].resolve(ok({ ...emptyData, revenue: { ...emptyData.revenue, grossVnd: "15" } }, pending[1].url));
  await tick();
  assert.match(root.querySelector(".admin-dashboard-card--revenue").textContent, /20 ₫/);
  assert.match(root.querySelector("[data-dashboard-range]").textContent, /12\/12\/2026.*13\/12\/2026/);
  assert.equal(root.querySelector("[data-dashboard-state]").hidden, true);
});

test("Top 4 dùng tổng tất cả sản phẩm, đổi xếp hạng tại chỗ và ổn định khi đồng hạng", async t => {
  const productSales = Array.from({ length: 6 }, (_, i) => ({
    productId: i + 1, productName: "Hàng " + (i + 1), imagePath: null,
    quantity: 2, valueVnd: String((i + 1) * 10000),
  }));
  const view = await setup(t, async ({ url }) => ok({
    ...emptyData, productSales, productSalesTotalVnd: "210000",
  }, url));
  await tick();
  const root = view.document;
  assert.equal(root.querySelectorAll(".admin-dashboard-sales li").length, 4);
  assert.match(root.querySelector(".admin-dashboard-sale-name").textContent, /Hàng 1/);
  assert.match(root.querySelector(".admin-dashboard-sale-value small").textContent, /4,76%/);
  assert.ok([...root.querySelectorAll("[data-sales-bar]")].every(x=>x.value===100));
  const sort = root.querySelector("[data-sales-sort]");
  sort.value = "value";
  sort.dispatchEvent(new root.defaultView.Event("change", { bubbles: true }));
  assert.match(root.querySelector(".admin-dashboard-sale-name").textContent, /Hàng 6/);
  assert.match(root.querySelector(".admin-dashboard-sale-value strong").textContent, /60.000 ₫/);
  assert.match(root.querySelector(".admin-dashboard-sale-value small").textContent, /28,57%/);
  assert.equal(view.requests.length, 1);
});

test("Bảng chi tiết dùng KPI đang chọn và đóng khi đổi khoảng ngày", async t => {
  const view = await setup(t, async ({ url }) => ok(emptyData, url));
  await tick();
  const dialog = view.document.querySelector(".admin-dashboard-dialog");
  // jsdom exposes the dialog element but has no native modal API.
  dialog.showModal = () => { dialog.open = true; };
  dialog.close = () => { dialog.open = false; };
  view.document.querySelector('[data-dashboard-kpi="average"]').click();
  view.document.querySelector("[data-dashboard-open-table]").click();
  assert.equal(dialog.open, true);
  assert.equal(view.document.activeElement, dialog.querySelector("[autofocus]"));
  assert.match(dialog.querySelector("h2").textContent, /Giá trị đơn trung bình/);
  assert.match(dialog.querySelector("tbody").textContent, /Không phát sinh đơn/);
  dialog.querySelector("[autofocus]").dispatchEvent(new view.document.defaultView.KeyboardEvent(
    "keydown", { key: "Escape", bubbles: true, cancelable: true },
  ));
  assert.equal(dialog.open, false);
  view.document.querySelector("[data-dashboard-open-table]").click();
  assert.equal(dialog.open, true);

  const form = view.document.querySelector(".admin-dashboard-filter");
  form.elements.from.value = "2026-12-10";
  form.elements.to.value = "2026-12-11";
  form.requestSubmit();
  assert.equal(dialog.open, false);
  await tick();
  view.document.querySelector("[data-dashboard-open-table]").click();
  assert.match(dialog.querySelector("[data-dashboard-table-range]").textContent, /10\/12\/2026 – 11\/12\/2026/);
  assert.equal(dialog.querySelectorAll("tbody tr").length, 2);
});

test("Lỗi API không thành số 0; retry có thể tải lại", async t => {
  let calls = 0;
  const view = await setup(t, async ({ url }) => {
    calls += 1;
    return calls === 1
      ? Response.json({ success: false, error: { message: "Tạm thời lỗi" } }, { status: 503 })
      : ok({ ...emptyData, totalOrders: 1 }, url);
  });
  await tick();
  const root = view.document.querySelector("#admin-dashboard-content");
  assert.equal(root.querySelector("[data-dashboard-results]").hidden, true);
  assert.equal(root.querySelector("[data-dashboard-state]").getAttribute("role"), "alert");
  root.querySelector("[data-dashboard-retry]").click();
  await tick();
  assert.equal(root.querySelector("[data-dashboard-results]").hidden, false);
  assert.equal(root.querySelector("[data-dashboard-state]").hidden, true);
});

test("Ngày sai thứ tự không gửi request; hết phiên và thiếu quyền có trạng thái riêng", async t => {
  let status = 401;
  const view = await setup(t, async () => Response.json({ success: false }, { status }));
  const root = view.document.querySelector("#admin-dashboard-content");
  await tick();
  assert.match(root.querySelector("[data-dashboard-state]").textContent, /Phiên đăng nhập/);

  const form = root.querySelector("form");
  form.elements.from.value = "2025-12-10";
  form.elements.to.value = "2026-12-11";
  form.dispatchEvent(new view.panel.ownerDocument.defaultView.Event("submit", { bubbles: true, cancelable: true }));
  assert.equal(view.requests.length, 1);
  assert.match(root.querySelector("[data-dashboard-state]").textContent, /không được vượt quá 366 ngày/);

  form.elements.from.value = "2026-12-12";
  form.elements.to.value = "2026-12-10";
  form.dispatchEvent(new view.panel.ownerDocument.defaultView.Event("submit", { bubbles: true, cancelable: true }));
  assert.equal(view.requests.length, 1);
  assert.match(root.querySelector("[data-dashboard-state]").textContent, /phải trước hoặc bằng/);

  status = 403;
  root.querySelector("[data-dashboard-retry]")?.click();
  form.elements.from.value = "2026-12-10";
  form.elements.to.value = "2026-12-11";
  form.dispatchEvent(new view.panel.ownerDocument.defaultView.Event("submit", { bubbles: true, cancelable: true }));
  await tick();
  assert.match(root.querySelector("[data-dashboard-state]").textContent, /không có quyền/);
});

test('Dashboard switches grouped orders, daily columns and horizontal product series without extra requests', async t => {
  const data = { ...emptyData, totalOrders: 4, paidOrderCount: 2, newCustomers: 2,
    revenue: { ...emptyData.revenue, grossVnd: '3000' }, averageOrderValueVnd: '1500',
    daily: [
      { ...emptyDay, date: '2026-12-10', revenueVnd: '1000', orderCount: 2, paidOrderCount: 1, averageOrderValueVnd: '1000' },
      { ...emptyDay, date: '2026-12-11', newCustomers: 2 },
      { ...emptyDay, date: '2026-12-12', revenueVnd: '2000', orderCount: 2, paidOrderCount: 1, averageOrderValueVnd: '2000' },
    ], productSales: [{ productId: 8, productName: 'Combo QA', imagePath: null, quantity: 3, valueVnd: '30000' }],
    productSalesTotalVnd: '30000', soldProductsQuantity: 3,
    readyToShip: { ...emptyData.readyToShip, totalQuantity: 2, products: [{productId:8,productName:'Combo QA',quantity:2}] },
    orderStatuses: [{status:'awaiting_payment',label:'Chờ thanh toán',count:1},{status:'in_production',label:'Đang sản xuất',count:3}],
    actionItems: emptyData.actionItems.map(a=>a.key==='paidOrdersMissingReadyFiles'?{...a,count:2}:a),
  };
  const view = await setup(t, async ({url})=>ok(data,url));await tick();
  const doc=view.document, form=doc.querySelector('.admin-dashboard-filter');
  form.elements.from.value='2026-12-10';form.elements.to.value='2026-12-12';form.requestSubmit();await tick();
  const before=view.requests.length, chart=()=>doc.querySelector('[data-dashboard-chart]');
  for(const key of ['orders','paid']){
    doc.querySelector('[data-dashboard-kpi="'+key+'"]').click();
    assert.equal(chart().querySelectorAll('[data-series="orders"] rect').length,3);
    assert.equal(chart().querySelectorAll('[data-series="paid"] rect').length,3);
    assert.match(doc.querySelector('[data-dashboard-series-legend]').textContent,/ngày tạo/);
    assert.match(doc.querySelector('[data-dashboard-series-legend]').textContent,/ngày thanh toán/);
  }
  doc.querySelector('[data-dashboard-kpi="customers"]').click();
  assert.equal(chart().querySelectorAll('rect').length,3);assert.equal(chart().querySelector('.admin-dashboard-line'),null);
  doc.querySelector('[data-dashboard-kpi="average"]').click();
  assert.equal(chart().querySelectorAll('circle').length,2);
  assert.equal((chart().querySelector('.admin-dashboard-line').getAttribute('d').match(/M/g)||[]).length,2,'AOV line must not bridge a no-payment day');
  for(const key of ['sold','waiting']){doc.querySelector('[data-dashboard-kpi="'+key+'"]').click();assert.equal(chart().querySelectorAll('progress').length,1);assert.match(chart().textContent,/combo/);}
  const modal=doc.querySelector(".admin-dashboard-dialog");modal.showModal=()=>{modal.open=true;};modal.close=()=>{modal.open=false;};doc.querySelector('[data-dashboard-kpi="orders"]').click();doc.querySelector("[data-dashboard-open-table]").click();assert.equal(modal.querySelectorAll("thead th").length,3);assert.deepEqual([...modal.querySelectorAll("tbody tr:first-child td")].map(x=>x.textContent),["2","1"]);modal.close();assert.equal(view.requests.length,before);
  assert.equal(doc.querySelector('[data-status-total]').textContent,'4');
  const segments=doc.querySelectorAll('[data-status-ring] circle[data-status]');assert.equal(segments.length,2);
  assert.equal(Number(segments[0].getAttribute('stroke-dasharray').split(' ')[0]),25);
  assert.equal(Number(segments[1].getAttribute('stroke-dasharray').split(' ')[0]),75);
  assert.match(doc.querySelector('.admin-dashboard-status-list').textContent,/25%/);
  assert.equal(doc.querySelector('.admin-dashboard-action').dataset.actionKey,'paidOrdersMissingReadyFiles');
  assert.equal(doc.querySelector('[data-sales-bar]').value,100);
});

test('Dashboard date filter refreshes donut and sales while retaining selected KPI; zero series stays empty', async t=>{
  let filtered=false;
  const populated={...emptyData,totalOrders:2,orderStatuses:[{status:'completed',label:'Hoàn thành',count:2}],
    productSales:[{productId:1,productName:'QA period product',imagePath:null,quantity:1,valueVnd:'10000'}],productSalesTotalVnd:'10000'};
  const view=await setup(t,async({url})=>ok(filtered?populated:emptyData,url));await tick();
  assert.ok(view.document.querySelector('[data-dashboard-chart] .admin-dashboard-empty'));
  assert.equal(view.document.querySelector('[data-status-ring]'),null);
  view.document.querySelector('[data-dashboard-kpi="customers"]').click();
  filtered=true;const form=view.document.querySelector('.admin-dashboard-filter');form.elements.from.value='2026-12-10';form.elements.to.value='2026-12-11';form.requestSubmit();await tick();
  assert.equal(view.document.querySelector('[data-status-total]').textContent,'2');
  assert.match(view.document.querySelector('[data-sales-list]').textContent,/QA period product/);
  assert.equal(view.document.querySelector('[data-dashboard-kpi="customers"]').getAttribute('aria-pressed'),'true');
  assert.ok(view.document.querySelector('[data-dashboard-chart] .admin-dashboard-empty'));
});
test('Dashboard pairs chart/status and sales/actions in two independent row containers', async t => {
  const view=await setup(t,async({url})=>ok(emptyData,url));await tick();
  const doc=view.document,chart=doc.querySelector('#admin-dashboard-chart-panel'),status=doc.querySelector('.admin-dashboard-status'),sales=doc.querySelector('.admin-dashboard-best'),actions=doc.querySelector('.admin-dashboard-actions');
  assert.equal(chart.parentElement,status.parentElement);
  assert.equal(sales.parentElement,actions.parentElement);
  assert.notEqual(chart.parentElement,sales.parentElement);
  assert.equal(chart.parentElement.querySelectorAll(':scope > section').length,2);
  assert.equal(sales.parentElement.querySelectorAll(':scope > section').length,2);
});

test("Nhãn trạng thái mới/cũ thống nhất trên giao diện và mô tả trợ năng", async t => {
  const orderStatuses = [
    { status: "approved", label: "Chờ sản xuất", count: 1 },
    { status: "pending_review", label: "Chờ duyệt (trạng thái cũ)", count: 1 },
    { status: "needs_revision", label: "Cần chỉnh sửa (trạng thái cũ)", count: 1 },
  ];
  const view = await setup(t, async ({ url }) => ok({ ...emptyData, totalOrders: 3, orderStatuses }, url));
  await tick();
  for (const row of orderStatuses) {
    const item = view.document.querySelector('.admin-dashboard-order-status[data-status="' + row.status + '"]');
    assert.ok(item);
    assert.match(item.textContent, new RegExp(row.label.replace(/[()]/g, "\\$&")));
    assert.equal(view.document.querySelector('circle[data-status="' + row.status + '"] title').textContent, row.label + ": 1 đơn");
  }
  const action = view.document.querySelector('[data-action-key="failedPrintFiles"]');
  assert.match(action.textContent, /Dòng đơn có thành phẩm lỗi/);
  assert.equal(action.getAttribute("href"), "#print");
});

test("refresh failure retains data and last success, while comparison is fetched only on demand",async t=>{
  let fail=false;
  const view=await setup(t,({url})=> fail ? Response.json({success:false},{status:503}) : ok(emptyData,url));
  await tick();
  const root=view.document.querySelector("#admin-dashboard-content");
  const time=root.querySelector("time").dateTime;
  const toggle=root.querySelector("[name=compare]");
  toggle.checked=true;toggle.dispatchEvent(new view.document.defaultView.Event("change",{bubbles:true}));
  await tick();
  assert.equal(view.requests.length,2);
  assert.match(root.querySelector("[data-compare-range]").textContent,/Kỳ trước/);
  fail=true;
  root.querySelector("[data-refresh]").click();await tick();
  assert.equal(root.querySelector("[data-dashboard-results]").hidden,false);
  assert.equal(root.querySelector("time").dateTime,time);
  assert.equal(root.querySelector("[data-dashboard-state]").getAttribute("role"),"alert");
});

test("overview legend, expanded chart and data table reuse the current response",async t=>{
  const view=await setup(t,({url})=>ok(emptyData,url));await tick();
  const win=view.document.defaultView;
  win.HTMLDialogElement.prototype.showModal=function(){this.setAttribute("open","");};
  win.HTMLDialogElement.prototype.close=function(){this.removeAttribute("open");this.dispatchEvent(new win.Event("close"));};
  const root=view.document.querySelector("#admin-dashboard-content");
  const mode=root.querySelector("[data-chart-mode]");
  mode.value="overview";mode.dispatchEvent(new win.Event("change",{bubbles:true}));
  const chart=root.querySelector("#admin-dashboard-chart-panel");
  assert.equal(chart.querySelectorAll("[data-series-toggle]").length,2);
  chart.querySelector('[data-series-toggle="orders"]').click();
  chart.querySelector("[data-expand]").click();
  assert.ok(root.querySelector("[data-zoom-dialog][open]").contains(chart));
  chart.querySelector("[data-dashboard-open-table]").click();
  const table=root.querySelector("[data-dashboard-table]");
  assert.match(table.textContent,/Doanh thu/);
  assert.doesNotMatch(table.textContent,/Đơn đã tạo/);
  table.closest("dialog").close();
  chart.querySelector("[data-expand]").click();
  assert.ok(root.querySelector(".admin-dashboard-row--primary").contains(chart));
  assert.equal(view.requests.length,1);
});

test("legend focus updates only its donut segment and restores total on blur",async t=>{
  const view=await setup(t,({url})=>ok({...emptyData,totalOrders:4,orderStatuses:[
    {status:"approved",label:"Chờ sản xuất",count:1},{status:"completed",label:"Hoàn thành",count:3}]},url));
  await tick();
  const doc=view.document, legend=doc.querySelector('li[data-status="approved"]');
  legend.focus();
  assert.equal(doc.querySelector("[data-status-total]").textContent,"1");
  assert.equal(doc.querySelectorAll("circle.is-inspected").length,1);
  assert.match(doc.querySelector(".admin-dashboard-tooltip").textContent,/25%/);
  legend.blur();
  assert.equal(doc.querySelector("[data-status-total]").textContent,"4");
  assert.equal(doc.querySelectorAll(".dash-spark").length,0);
});

test("comparison badges use actual periods, handle zero and leave snapshot KPIs alone",async t=>{
  const view=await setup(t,({url,index})=>ok({...emptyData,newCustomers:index===0?3:0,paidOrderCount:index===0?6:5},url));
  await tick();
  const doc=view.document;
  const badge=key=>doc.querySelector('[data-dashboard-kpi="'+key+'"] [data-change]');
  assert.equal(badge("paid").textContent,"");
  const toggle=doc.querySelector("[name=compare]");
  toggle.checked=true;toggle.dispatchEvent(new doc.defaultView.Event("change",{bubbles:true}));
  await tick();
  assert.equal(badge("customers").textContent,"Mới phát sinh");
  assert.equal(badge("paid").textContent,"20%");
  assert.equal(badge("waiting").textContent,"Hiện tại");
  assert.equal(badge("orders").textContent,"Bằng kỳ trước");
  badge("paid").click();
  assert.equal(doc.querySelector('[data-dashboard-kpi="revenue"]').getAttribute("aria-pressed"),"true");
});
