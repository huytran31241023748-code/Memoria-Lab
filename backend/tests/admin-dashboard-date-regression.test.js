// Kiểm tra riêng đồng hồ Dashboard, các ngày biên và khoảng rỗng; giữ timer thật và dữ liệu cố định.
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
