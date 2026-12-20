// Kiểm thử API chỉ đọc GET /api/vouchers/available (ví mã giảm giá ở giỏ hàng).
const test = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const express = require("express");
const db = require("../src/models/payments/db-session.model");
const model = require("../src/models/vouchers/available.model");
const service = require("../src/services/vouchers/available.service");

const END = new Date("2026-12-31T16:59:59Z");
const row = (over) => ({
  voucher_id: 1, code: "NOEL10", type: "percent", value: 10, min_order: 200000, max_discount: 50000, scope: "all",
  start_at: new Date("2026-12-01T00:00:00Z"), end_at: END, usage_limit: 100, per_user_limit: 1,
  total_used: 40, user_used: 0, product_ids: null, ...over,
});

test("SQL chỉ đọc, lọc mã đang chạy và đếm lượt theo đúng khách @userId", async (t) => {
  const saved = db.createRequest;
  const calls = { inputs: [], sql: "" };
  db.createRequest = async () => ({
    input: (...args) => { calls.inputs.push(args); },
    query: async (sql) => { calls.sql = sql; return { recordset: [] }; },
  });
  t.after(() => { db.createRequest = saved; });
  await model.findAvailableVouchers(7);
  assert.deepEqual(calls.inputs.map(([name]) => name), ["userId"]);
  assert.equal(calls.inputs[0][2], 7);
  assert.match(calls.sql, /v\.status = 'active'/);
  assert.match(calls.sql, /v\.start_at <= @now AND v\.end_at > DATEADD\(DAY, -30, @now\)/, "lấy cả mã vừa hết hạn 30 ngày");
  assert.match(calls.sql, /r\.state IN \('reserved', 'consumed'\)/);
  assert.match(calls.sql, /r\.user_id = @userId/);
  assert.doesNotMatch(calls.sql, /\b(INSERT|UPDATE|DELETE|MERGE)\b/i, "API chỉ đọc");
});

test("trả lượt còn lại, hạn dùng, trạng thái; mã dùng được lên trước, mã hết lượt/hết hạn vẫn hiện", async (t) => {
  const saved = model.findAvailableVouchers;
  let askedFor = null;
  model.findAvailableVouchers = async (userId) => {
    askedFor = userId;
    return [
      row(),
      row({ voucher_id: 2, code: "KHUNG20K", type: "fixed", value: 20000, min_order: 0, max_discount: null,
        scope: "product", product_ids: "4,6", usage_limit: null, per_user_limit: null }),
      row({ voucher_id: 3, code: "HETLUOT", usage_limit: 5, total_used: 5 }),
      row({ voucher_id: 4, code: "DADUNG", per_user_limit: 1, user_used: 1 }),
      row({ voucher_id: 5, code: "HETHAN", expired: 1 }),
    ];
  };
  t.after(() => { model.findAvailableVouchers = saved; });
  const { vouchers } = await service.listAvailableVouchers({ user: { id: 7, role: "customer" } });
  assert.equal(askedFor, 7);
  assert.deepEqual(vouchers.map((v) => v.code), ["NOEL10", "KHUNG20K", "HETLUOT", "DADUNG", "HETHAN"]);
  assert.deepEqual(vouchers.map((v) => v.state), ["available", "available", "used_up", "used_by_you", "expired"]);
  assert.deepEqual(vouchers[0], {
    code: "NOEL10", type: "percent", value: 10, min_order: 200000, max_discount: 50000, scope: "all", product_ids: [],
    starts_at: "2026-12-01T00:00:00.000Z", ends_at: END.toISOString(), remaining_uses: 60, remaining_for_you: 1, used_percent: 40, state: "available",
  });
  assert.equal(vouchers[1].remaining_uses, null, "không giới hạn lượt");
  assert.equal(vouchers[1].used_percent, null);
  assert.equal(vouchers[2].used_percent, 100);
  assert.deepEqual(vouchers[1].product_ids, [4, 6]);
});

test("chưa đăng nhập thì từ chối", async () => {
  await assert.rejects(() => service.listAvailableVouchers({}), (error) => error.status === 401);
});

test("API: chỉ khách hàng đăng nhập gọi được GET /api/vouchers/available", async (t) => {
  const app = express();
  app.use((req, _res, next) => { const role = req.get("x-test-role"); if (role) req.user = { id: 9, role }; next(); });
  app.use("/api/vouchers", require("../src/routes/vouchers.routes"));
  app.use((err, _req, res, _next) => res.status(err.status || 500).json({ success: false, error: { code: err.code } }));
  const saved = model.findAvailableVouchers;
  model.findAvailableVouchers = async () => [row()];
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => { server.close(); model.findAvailableVouchers = saved; });
  const url = `http://127.0.0.1:${server.address().port}/api/vouchers/available`;
  assert.equal((await fetch(url)).status, 401);
  const ok = await fetch(url, { headers: { "x-test-role": "customer" } });
  assert.equal(ok.status, 200);
  assert.equal((await ok.json()).data.vouchers[0].code, "NOEL10");
});
