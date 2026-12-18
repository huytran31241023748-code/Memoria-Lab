// Kiểm tra công thức Dashboard, dữ liệu thiếu/sai và quyền API bằng model, phiên được giả lập.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { createApp } = require("../src/app");
const sessions = require("../src/services/auth/session-manager");
const model = require("../src/models/admin/metrics.model");
const validator = require("../src/validators/admin/dashboard.validator");
const service = require("../src/services/admin/dashboard.service");

const filters = { from: "2026-12-10", to: "2026-12-11" };
const admin = { user: { id: 21, role: "admin" }, query: filters };
const emptyDay = {
  revenue_vnd: "0", order_count: "0", paid_order_count: "0",
  new_customers: "0", sold_products_quantity: "0", unpaid_orders: "0",
};
const emptyMetrics = {
  summary: {
    gross_revenue_vnd: "0",
    successful_payment_orders: "0",
    total_orders: "0",
    new_customers: "0",
    sold_products_quantity: "0",
    unpaid_orders: "0",
  },
  daily: [
    { ...emptyDay, local_date: "2026-12-10" },
    { ...emptyDay, local_date: "2026-12-11" },
  ],
  bestSellers: [],
  waitingSummary: { total_quantity: "0" },
  waitingProducts: [],
  orderStatuses: [],
  actionItems: [
    { action_key: "failedPrintFiles", available: true, item_count: "0" },
    { action_key: "paidOrdersMissingReadyFiles", available: true, item_count: "0" },
    { action_key: "paymentsNeedingReconciliation", available: true, item_count: "0" },
    { action_key: "newContactRequests", available: false, item_count: null },
  ],
};

test("Dashboard kiểm tra vai trò, ngày hợp lệ, thứ tự và ranh giới HCM sang UTC", () => {
  assert.throws(() => validator.calculateDashboard({ query: filters }), error => error.status === 401);
  assert.throws(() => validator.calculateDashboard({ ...admin, user: { id: 2, role: "customer" } }),
    error => error.status === 403);
  assert.throws(() => validator.calculateDashboard({ ...admin, query: { from: "2026-02-30", to: filters.to } }),
    error => error.status === 400);
  assert.throws(() => validator.calculateDashboard({ ...admin, query: { from: filters.to, to: filters.from } }),
    error => error.status === 400);
  assert.throws(() => validator.calculateDashboard({ ...admin, query: { ...filters, userId: "22" } }),
    error => error.status === 400);
  assert.throws(() => validator.calculateDashboard({ ...admin, query: { from: "2025-12-09", to: "2026-12-10" } }),
    error => error.status === 400);
  assert.equal(validator.calculateDashboard({
    ...admin,
    query: { from: "2025-12-10", to: "2026-12-10" },
  }).timeZone, "Asia/Ho_Chi_Minh");

  const parsed = validator.calculateDashboard(admin);
  assert.equal(parsed.fromUtc.toISOString(), "2026-12-09T17:00:00.000Z");
  assert.equal(parsed.toUtc.toISOString(), "2026-12-11T17:00:00.000Z");
  assert.equal(parsed.timeZone, "Asia/Ho_Chi_Minh");
});

test("Dashboard trả 0 hợp lệ với đơn vị và công thức có nghĩa rõ", async t => {
  t.mock.method(model, "readDashboardMetrics", async () => emptyMetrics);
  const result = await service.calculateDashboard(admin);
  assert.equal(result.revenue.grossVnd, "0");
  assert.match(result.revenue.label, /VNPay Sandbox.*trước hoàn tiền/);
  assert.equal(result.paidOrderCount, 0);
  assert.equal(result.averageOrderValueVnd, "0");
  assert.equal(result.totalOrders, 0);
  assert.equal(result.newCustomers, 0);
  assert.equal(result.soldProductsQuantity, 0);
  assert.equal(result.unpaidOrders, 0);
  assert.equal(result.readyToShip.totalQuantity, 0);
  assert.deepEqual(result.orderStatuses, []);
  assert.equal(result.actionItems.find(item => item.key === "newContactRequests").available, false);
  assert.equal(result.actionItems.find(item => item.key === "newContactRequests").count, null);
  assert.equal(result.actionItems.find(item => item.key === "failedPrintFiles").count, 0);
  assert.equal(result.filter.fromUtc, "2026-12-09T17:00:00.000Z");
  assert.equal(result.filter.toUtcExclusive, "2026-12-11T17:00:00.000Z");
  assert.equal(result.filter.timeZone, "Asia/Ho_Chi_Minh");
  assert.deepEqual(result.daily.map(row => row.orderCount), [0, 0]);
  assert.equal(result.daily[0].averageOrderValueVnd, null);
});

test("Chuỗi ngày giữ đúng số đếm từng nguồn và AOV cả kỳ dùng tổng có trọng số", async t => {
  t.mock.method(model, "readDashboardMetrics", async () => ({
    ...emptyMetrics,
    summary: {
      gross_revenue_vnd: "1400", successful_payment_orders: "4", total_orders: "3",
      new_customers: "2", sold_products_quantity: "6", unpaid_orders: "1",
    },
    daily: [
      { local_date: "2026-12-10", revenue_vnd: "200", order_count: "2", paid_order_count: "1",
        new_customers: "0", sold_products_quantity: "1", unpaid_orders: "1" },
      { local_date: "2026-12-11", revenue_vnd: "1200", order_count: "1", paid_order_count: "3",
        new_customers: "2", sold_products_quantity: "5", unpaid_orders: "0" },
    ],
    orderStatuses: [{ order_status: "awaiting_payment", order_count: "3" }],
  }));
  const result = await service.calculateDashboard(admin);
  assert.equal(result.averageOrderValueVnd, "350");
  assert.deepEqual(result.daily.map(day => [
    day.orderCount, day.paidOrderCount, day.averageOrderValueVnd, day.newCustomers,
    day.soldProductsQuantity, day.unpaidOrders,
  ]), [[2, 1, "200", 0, 1, 1], [1, 3, "400", 2, 5, 0]]);
});

test("Dashboard tính giá trị đơn trung bình và chỉ trả trạng thái, action được theo dõi", async t => {
  t.mock.method(model, "readDashboardMetrics", async () => ({
    ...emptyMetrics,
    summary: {
      ...emptyMetrics.summary,
      gross_revenue_vnd: "1321000",
      successful_payment_orders: "5",
      total_orders: "4",
      new_customers: "2",
      sold_products_quantity: "10",
      unpaid_orders: "2",
    },
    orderStatuses: [
      { order_status: "awaiting_payment", order_count: "1" },
      { order_status: "in_production", order_count: "3" },
    ],
    actionItems: emptyMetrics.actionItems.map(item => item.action_key === "newContactRequests"
      ? { ...item, available: true, item_count: "4" } : item),
  }));
  const result = await service.calculateDashboard(admin);
  assert.equal(result.paidOrderCount, 5);
  assert.equal(result.averageOrderValueVnd, "264200");
  assert.equal(result.soldProductsQuantity, 10);
  assert.equal(result.unpaidOrders, 2);
  assert.deepEqual(result.orderStatuses.map(item => [item.status, item.label, item.count]), [
    ["awaiting_payment", "Chờ thanh toán", 1],
    ["in_production", "Đang sản xuất", 3],
  ]);
  assert.equal(result.actionItems.find(item => item.key === "newContactRequests").count, 4);
});

test("Dashboard báo lỗi dữ liệu nguồn sai thay vì biến thành số 0", async t => {
  t.mock.method(model, "readDashboardMetrics", async () => ({
    ...emptyMetrics,
    summary: { ...emptyMetrics.summary, gross_revenue_vnd: "" },
  }));
  await assert.rejects(service.calculateDashboard(admin),
    error => error.status === 500 && error.code === "ADMIN_DASHBOARD_DATA_INVALID");
});

test("Giá trị sản phẩm cộng đủ mọi sản phẩm, giữ chuỗi tiền và giới hạn trường top cũ", async t => {
  t.mock.method(model, "readDashboardMetrics", async () => ({
    ...emptyMetrics,
    bestSellers: Array.from({ length: 6 }, (_, index) => ({
      product_id: index + 1, product_name: "Sản phẩm " + (index + 1),
      product_image_path: null, quantity: "2", product_value_vnd: String((index + 1) * 10000),
    })),
  }));
  const data = await service.calculateDashboard(admin);
  assert.equal(data.productSales.length, 6);
  assert.equal(data.bestSellingProducts.length, 5);
  assert.equal(data.productSalesTotalVnd, "210000");
  assert.equal(data.productSales[5].valueVnd, "60000");
});

test("Dashboard từ chối trạng thái không biết và số đếm giả cho nguồn chưa theo dõi", async t => {
  let metrics = {
    ...emptyMetrics,
    actionItems: emptyMetrics.actionItems.map(item => item.action_key === "newContactRequests"
      ? { ...item, item_count: "0" } : item),
  };
  t.mock.method(model, "readDashboardMetrics", async () => metrics);
  await assert.rejects(service.calculateDashboard(admin),
    error => error.status === 500 && error.code === "ADMIN_DASHBOARD_DATA_INVALID");

  metrics = {
    ...emptyMetrics,
    orderStatuses: [{ order_status: "shipping", order_count: "1" }],
  };
  await assert.rejects(service.calculateDashboard(admin),
    error => error.status === 500 && error.code === "ADMIN_DASHBOARD_DATA_INVALID");
});

test("GET /api/admin/dashboard yêu cầu phiên Admin và chỉ truy vấn khi bộ lọc hợp lệ", async t => {
  const previousBase = process.env.APP_BASE_URL;
  const previousNodeEnv = process.env.NODE_ENV;
  process.env.APP_BASE_URL = "https://memoria.example.test";
  process.env.NODE_ENV = "test";
  let role = "customer";
  t.mock.method(sessions, "resolve", async () => ({ user: { id: 21, role } }));
  const reads = t.mock.method(model, "readDashboardMetrics", async () => emptyMetrics);
  const server = createApp({ serveFrontend: false }).listen(0, "127.0.0.1");
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    if (previousBase === undefined) delete process.env.APP_BASE_URL;
    else process.env.APP_BASE_URL = previousBase;
    if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousNodeEnv;
  });
  await once(server, "listening");

  const url = `http://127.0.0.1:${server.address().port}/api/admin/dashboard`;
  const headers = { Cookie: `__Host-memoria_session=${"A".repeat(43)}` };
  assert.equal((await fetch(url)).status, 401);
  assert.equal((await fetch(`${url}?from=${filters.from}&to=${filters.to}`, { headers })).status, 403);
  assert.equal(reads.mock.callCount(), 0);

  role = "admin";
  assert.equal((await fetch(`${url}?from=2026-02-30&to=${filters.to}`, { headers })).status, 400);
  assert.equal(reads.mock.callCount(), 0);
  const response = await fetch(`${url}?from=${filters.from}&to=${filters.to}`, { headers });
  assert.equal(response.status, 200);
  assert.equal(reads.mock.callCount(), 1);
  assert.deepEqual(reads.mock.calls[0].arguments[0], {
    fromUtc: new Date("2026-12-09T17:00:00.000Z"),
    toUtc: new Date("2026-12-11T17:00:00.000Z"),
    from: filters.from,
    to: filters.to,
    timeZone: "Asia/Ho_Chi_Minh",
  });
  const body = await response.json();
  assert.equal(body.data.revenue.grossVnd, "0");
  assert.equal(body.data.paidOrderCount, 0);
  assert.equal(body.data.units.currency, "VND");
});

test("Dashboard dùng Chờ sản xuất, đánh dấu trạng thái cũ và đếm lỗi theo dòng đơn", async t => {
  t.mock.method(model, "readDashboardMetrics", async () => ({
    ...emptyMetrics,
    summary: { ...emptyMetrics.summary, total_orders: "3" },
    orderStatuses: ["approved", "pending_review", "needs_revision"].map(order_status => ({ order_status, order_count: "1" })),
  }));
  const result = await service.calculateDashboard(admin);
  assert.deepEqual(result.orderStatuses.map(row => row.label), [
    "Chờ sản xuất", "Chờ duyệt (trạng thái cũ)", "Cần chỉnh sửa (trạng thái cũ)",
  ]);
  const action = result.actionItems.find(row => row.key === "failedPrintFiles");
  assert.equal(action.label, "Dòng đơn có thành phẩm lỗi");
  assert.equal(action.href, "#print");
});

test("analytics totals use the full period and preserve a voucher without a usage cap", async t => {
  t.mock.method(model,"readDashboardMetrics",async()=>({...emptyMetrics,
    heatmap:[{weekday:6,slot:7,orders:3}],
    vouchers:[{code:"QA",status:"active",usage_limit:null,used_count:"7",uses:"4",total_uses:"12",total_discount:"120000"}],
    reviews:[{rating:5,reviews:2}],
  }));
  const data=await service.calculateDashboard(admin);
  assert.deepEqual(data.heatmap,[{weekday:6,slot:7,orders:3}]);
  assert.equal(data.voucherUsage.uses,12);
  assert.equal(data.voucherUsage.top[0].limit,null);
  assert.equal(data.voucherUsage.discountVnd,"120000");
  assert.deepEqual(data.reviewRatings,[{stars:5,count:2}]);
});
test("recent orders can request five rows without changing the existing default",()=>{
  const {listAdminOrders}=require("../src/validators/admin/order-list.validator");
  assert.equal(listAdminOrders({...admin,query:{}}).pageSize,20);
  assert.equal(listAdminOrders({...admin,query:{page_size:"5"}}).pageSize,5);
  assert.throws(()=>listAdminOrders({...admin,query:{page_size:"21"}}));
});
