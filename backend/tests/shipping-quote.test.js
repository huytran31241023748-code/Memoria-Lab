// Kiểm thử độc lập phí giao hàng (Vũ Huy). Dùng mock model, KHÔNG kết nối SQL Server.
// Dữ liệu dưới đây là dữ liệu giả lập theo quy ước dữ liệu chung GĐ2 (Z1 20.000đ, Z2 30.000đ,
// Z3 40.000đ, miễn phí từ 300.000đ sau voucher), không phải kết quả đọc từ database thật.
// Nhóm test ngưỡng riêng theo vùng dùng số liệu đề xuất chưa phê duyệt (ghi rõ tại chỗ).
// Test danh mục tỉnh/thành chỉ đọc tệp seed.sql; test câu truy vấn dùng request giả, không chạy SQL.
const { test, beforeEach, afterEach, mock } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const db = require("../src/models/payments/db-session.model");
const rateModel = require("../src/models/shipping/rate.model");
const { quoteShipping, quoteShippingForOrder } = require("../src/services/shipping/quote.service");

const PROVINCES = {
  "79": { province_code: "79", province_name: "TP. Hồ Chí Minh", zone_code: "Z1", zone_name: "TP. Hồ Chí Minh" },
  "92": { province_code: "92", province_name: "Cần Thơ", zone_code: "Z2", zone_name: "Miền Nam còn lại" },
  "01": { province_code: "01", province_name: "Hà Nội", zone_code: "Z3", zone_name: "Miền Trung, Tây Nguyên, miền Bắc" },
  "68": { province_code: "68", province_name: "Lâm Đồng", zone_code: "Z3", zone_name: "Miền Trung, Tây Nguyên, miền Bắc" },
};
const ZONE_NAMES = { Z1: "TP. Hồ Chí Minh", Z2: "Miền Nam còn lại", Z3: "Miền Trung, Tây Nguyên, miền Bắc" };
const FEES = { Z1: 20000, Z2: 30000, Z3: 40000 };
const rateRow = (zone, approvalStatus, extra = {}) => ({
  zone_code: zone, zone_name: ZONE_NAMES[zone], rate_version: "v1", fee: FEES[zone], free_threshold: 300000,
  surcharge: null, approval_status: approvalStatus, ...extra,
});
const FAKE_TX = { name: "transaction-cua-quyen" };
// Hàm model thật, giữ lại trước khi beforeEach thay bằng mock (dùng cho test câu truy vấn).
const realModel = { ...rateModel };
let rates;
let rateCalls;
let seenTransactions;

// Mock giữ đúng hợp đồng model: approvedOnly chỉ trả bản approved; không thì ưu tiên approved rồi draft.
function pickRate(zoneCode, approvedOnly) {
  const rows = rates.filter((r) => r.zone_code === zoneCode && r.approval_status !== "retired");
  const approved = rows.find((r) => r.approval_status === "approved");
  if (approvedOnly) return approved || null;
  return approved || rows.find((r) => r.approval_status === "draft") || null;
}

beforeEach(() => {
  rates = ["Z1", "Z2", "Z3"].map((zone) => rateRow(zone, "approved"));
  rateCalls = [];
  seenTransactions = [];
  mock.method(rateModel, "findProvinceZone", async ({ provinceCode }, tx) => {
    seenTransactions.push(tx);
    return PROVINCES[provinceCode] || null;
  });
  mock.method(rateModel, "findApplicableRate", async ({ zoneCode, approvedOnly = false }, tx) => {
    seenTransactions.push(tx);
    rateCalls.push({ zoneCode, approvedOnly });
    return pickRate(zoneCode, approvedOnly);
  });
  mock.method(rateModel, "listApplicableRates", async () =>
    ["Z1", "Z2", "Z3"].map((zone) => pickRate(zone, false)).filter(Boolean));
});
afterEach(() => mock.restoreAll());

const quote = (body) => quoteShipping({ user: { id: 1, role: "customer" }, body });
const forOrder = (provinceCode, amountAfterDiscount) => quoteShippingForOrder(FAKE_TX, { provinceCode, amountAfterDiscount });

/* ---------- Báo phí theo vùng ---------- */

test("TP. Hồ Chí Minh thuộc Z1, phí 20.000đ", async () => {
  const data = await quote({ province_code: "79" });
  assert.equal(data.zone_code, "Z1");
  assert.equal(data.fee, 20000);
  assert.equal(data.rate_version, "v1");
});

test("tỉnh miền Nam (Cần Thơ) thuộc Z2, phí 30.000đ", async () => {
  const data = await quote({ province_code: "92" });
  assert.equal(data.zone_code, "Z2");
  assert.equal(data.fee, 30000);
});

test("tỉnh miền Bắc (Hà Nội) thuộc Z3, phí 40.000đ", async () => {
  const data = await quote({ province_code: "01" });
  assert.equal(data.zone_code, "Z3");
  assert.equal(data.fee, 40000);
});

test("Lâm Đồng thuộc Z3, phí 40.000đ", async () => {
  const data = await quote({ province_code: "68" });
  assert.equal(data.zone_code, "Z3");
  assert.equal(data.fee, 40000);
});

test("báo phí trả điều kiện miễn phí và bảng phí ba vùng để khách biết chính sách", async () => {
  const data = await quote({ province_code: "92" });
  assert.equal(data.free_shipping.threshold, 300000);
  assert.equal(data.free_shipping.basis, "amount_after_discount");
  assert.match(data.free_shipping.message, /300\.000đ/);
  assert.deepEqual(
    data.zone_fees.map((z) => [z.zone_code, z.fee, z.rate_approval_status]),
    [["Z1", 20000, "approved"], ["Z2", 30000, "approved"], ["Z3", 40000, "approved"]],
  );
});

test("mã tỉnh không có trong danh mục: báo lý do, không tự đoán vùng", async () => {
  await assert.rejects(quote({ province_code: "999" }), (error) => {
    assert.equal(error.status, 400);
    assert.equal(error.code, "SHIPPING_PROVINCE_UNKNOWN");
    return true;
  });
  await assert.rejects(forOrder("999", 100000), { status: 400, code: "SHIPPING_PROVINCE_UNKNOWN" });
  assert.equal(rateCalls.length, 0, "không tra biểu phí khi không xác định được vùng");
});

test("thiếu tỉnh/thành: 400 SHIPPING_ADDRESS_INVALID", async () => {
  for (const body of [{}, { province_code: "" }, { province_code: "   " }, { province_code: null }]) {
    await assert.rejects(quote(body), { status: 400, code: "SHIPPING_ADDRESS_INVALID" });
  }
});

test("dữ liệu địa chỉ sai kiểu/định dạng bị từ chối", async () => {
  for (const body of [undefined, [], { province_code: 79 }, { province_code: "79; DROP" }, { province_code: "79", ward: 5 }]) {
    await assert.rejects(quote(body), { status: 400, code: "SHIPPING_ADDRESS_INVALID" });
  }
  assert.equal(rateModel.findProvinceZone.mock.callCount(), 0, "không truy vấn khi đầu vào sai");
});

test("API báo phí không tin số tiền client gửi, không tuyên bố đơn đã được miễn phí", async () => {
  const data = await quote({ province_code: "79", subtotal: 999999, discount_total: 0, shipping_fee: 0, grand_total: 0 });
  assert.equal(data.fee, 20000);
  assert.equal(data.free_shipping.evaluated, false);
  assert.equal(data.free_shipping.threshold, 300000);
  assert.equal("shippingFee" in data || "shipping_fee" in data, false);
});

/* ---------- Ngưỡng miễn phí khi tạo đơn (số tiền sau voucher do backend tính) ---------- */

test("bảng ví dụ quy ước: 150.000/250.000/299.999 giữ phí vùng; 300.000/300.001/450.000 miễn phí", async () => {
  const cases = [
    [150000, [20000, 30000, 40000]],
    [250000, [20000, 30000, 40000]],
    [299999, [20000, 30000, 40000]],
    [300000, [0, 0, 0]],
    [300001, [0, 0, 0]],
    [450000, [0, 0, 0]],
  ];
  for (const [amount, expected] of cases) {
    const fees = [];
    for (const province of ["79", "92", "01"]) fees.push((await forOrder(province, amount)).shippingFee);
    assert.deepEqual(fees, expected, `giá trị sau voucher ${amount}`);
  }
});

test("tạo đơn: đạt ngưỡng thì phí = 0, trả đủ dữ liệu để Quyên lưu snapshot, dùng đúng transaction", async () => {
  const result = await forOrder("01", 300000);
  assert.deepEqual(result, {
    shippingZone: "Z3",
    rateVersion: "v1",
    rateApprovalStatus: "approved",
    baseFee: 40000,
    freeThreshold: 300000,
    amountAfterDiscount: 300000,
    amountToFreeShipping: 0,
    freeShippingApplied: true,
    shippingFee: 0,
    freeShippingMessage: "Đơn hàng đã đủ điều kiện miễn phí giao hàng.",
  });
  assert.ok(seenTransactions.every((tx) => tx === FAKE_TX));
});

test("ngưỡng xét trên tiền sau voucher: tạm tính 320.000đ, voucher 30.000đ → 290.000đ vẫn tính phí", async () => {
  const subtotal = 320000;
  const discountTotal = 30000;
  const result = await forOrder("92", subtotal - discountTotal);
  assert.equal(result.freeShippingApplied, false);
  assert.equal(result.shippingFee, 30000);
  assert.equal(result.amountToFreeShipping, 10000, "còn thiếu 10.000đ để được miễn phí");
});

test("tạo đơn: chưa đạt ngưỡng thì giữ phí vùng, tính một lần mỗi đơn (không nhân số lượng)", async () => {
  const result = await forOrder("79", 299999);
  assert.equal(result.freeShippingApplied, false);
  assert.equal(result.shippingFee, 20000);
  assert.equal(result.amountToFreeShipping, 1);
  assert.equal(rateModel.findApplicableRate.mock.callCount(), 1, "một lần tra biểu phí cho cả đơn");
});

test("tạo đơn: thiếu hoặc sai số tiền sau voucher thì không xét ngưỡng mà báo lỗi", async () => {
  for (const amountAfterDiscount of [undefined, null, "300000", -1, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
    await assert.rejects(forOrder("79", amountAfterDiscount), { status: 400, code: "SHIPPING_AMOUNT_INVALID" });
  }
});

test("biểu phí không có ngưỡng (free_threshold NULL) thì không miễn phí", async () => {
  rates = rates.map((r) => ({ ...r, free_threshold: null }));
  const result = await forOrder("79", 5000000);
  assert.equal(result.shippingFee, 20000);
  assert.equal(result.freeShippingApplied, false);
  assert.equal(result.amountToFreeShipping, null);
});

test("không cộng phụ phí dù bản ghi có surcharge", async () => {
  rates = rates.map((r) => ({ ...r, surcharge: 15000 }));
  assert.equal((await quote({ province_code: "92" })).fee, 30000);
  assert.equal((await forOrder("92", 100000)).shippingFee, 30000);
});

test("biểu phí sai dữ liệu (phí âm/không nguyên): 503 SHIPPING_RATE_INVALID", async () => {
  rates = rates.map((r) => (r.zone_code === "Z1" ? { ...r, fee: -1 } : r));
  await assert.rejects(forOrder("79", 100000), { status: 503, code: "SHIPPING_RATE_INVALID" });
});

test("vùng chưa có biểu phí hiệu lực: 503, không lấy mức mặc định", async () => {
  rates = rates.filter((r) => r.zone_code !== "Z1");
  await assert.rejects(quote({ province_code: "79" }), { status: 503, code: "SHIPPING_RATE_UNAVAILABLE" });
  await assert.rejects(forOrder("79", 100000), { status: 503, code: "SHIPPING_RATE_UNAVAILABLE" });
});

/* ---------- Biểu phí nháp và biểu phí đã duyệt ---------- */

test("báo phí tham khảo khi chỉ có bản draft: hiển thị phí kèm cảnh báo chưa được phê duyệt", async () => {
  rates = rates.map((r) => ({ ...r, approval_status: "draft" }));
  const data = await quote({ province_code: "79" });
  assert.equal(data.fee, 20000);
  assert.equal(data.rate_approval_status, "draft");
  assert.equal(data.rate_is_official, false);
  assert.match(data.rate_notice, /chưa được phê duyệt/);
  assert.ok(data.zone_fees.every((z) => z.rate_approval_status === "draft"));
});

test("báo phí khi có bản approved: rate_is_official = true, không có cảnh báo", async () => {
  const data = await quote({ province_code: "79" });
  assert.equal(data.rate_is_official, true);
  assert.equal(data.rate_notice, null);
});

test("chốt phí cho đơn khi chỉ có bản draft: 409 SHIPPING_RATE_NOT_APPROVED, không dùng bản nháp", async () => {
  rates = rates.map((r) => ({ ...r, approval_status: "draft" }));
  await assert.rejects(forOrder("79", 100000), { status: 409, code: "SHIPPING_RATE_NOT_APPROVED" });
  assert.equal(rateCalls[0].approvedOnly, true, "lần tra đầu chỉ lấy bản approved");
});

test("có cả draft và approved: đơn dùng bản approved", async () => {
  rates = [rateRow("Z1", "draft", { rate_version: "v2", fee: 15000 }), rateRow("Z1", "approved")];
  const result = await forOrder("79", 100000);
  assert.equal(result.rateVersion, "v1");
  assert.equal(result.shippingFee, 20000);
});

test("quoteShippingForOrder bắt buộc transaction tạo đơn; thiếu thì báo lỗi trước khi truy vấn", async () => {
  for (const tx of [undefined, null]) {
    await assert.rejects(quoteShippingForOrder(tx, { provinceCode: "79", amountAfterDiscount: 100000 }),
      { status: 500, code: "TRANSACTION_REQUIRED" });
  }
  assert.equal(rateModel.findProvinceZone.mock.callCount(), 0, "không tra tỉnh/thành");
  assert.equal(rateModel.findApplicableRate.mock.callCount(), 0, "không tra biểu phí");
});

/* ---------- Ngưỡng miễn phí riêng theo vùng (dữ liệu biểu phí, không sửa code) ---------- */
// Dữ liệu giả lập theo phương án A ĐANG ĐỀ XUẤT (chưa được leader phê duyệt): Z1 300.000đ,
// Z2 400.000đ, Z3 500.000đ. Mục đích: chứng minh service đọc ngưỡng theo từng dòng biểu phí.
const PROPOSED_THRESHOLDS = { Z1: 300000, Z2: 400000, Z3: 500000 };
const useProposedThresholds = () => {
  rates = rates.map((r) => ({ ...r, free_threshold: PROPOSED_THRESHOLDS[r.zone_code] }));
};

test("ngưỡng riêng theo vùng: dưới, đúng và trên ngưỡng của từng vùng", async () => {
  useProposedThresholds();
  for (const [province, zone] of [["79", "Z1"], ["92", "Z2"], ["01", "Z3"]]) {
    const threshold = PROPOSED_THRESHOLDS[zone];
    const below = await forOrder(province, threshold - 1);
    assert.equal(below.shippingFee, FEES[zone], `${zone} dưới ngưỡng`);
    assert.equal(below.amountToFreeShipping, 1);
    assert.equal(below.freeThreshold, threshold);
    for (const amount of [threshold, threshold + 1]) {
      const reached = await forOrder(province, amount);
      assert.equal(reached.shippingFee, 0, `${zone} đạt ${amount}`);
      assert.equal(reached.amountToFreeShipping, 0);
      assert.equal(reached.freeShippingApplied, true);
    }
  }
});

test("ngưỡng riêng theo vùng: voucher làm giá trị sau giảm dưới ngưỡng hoặc vừa đạt ngưỡng", async () => {
  useProposedThresholds();
  const below = await forOrder("92", 420000 - 30000);
  assert.equal(below.shippingFee, 30000);
  assert.equal(below.amountToFreeShipping, 10000);
  assert.equal(below.freeShippingMessage, "Mua thêm 10.000đ để được miễn phí giao hàng.");
  const exact = await forOrder("92", 430000 - 30000);
  assert.equal(exact.shippingFee, 0);
  assert.equal(exact.freeShippingMessage, "Đơn hàng đã đủ điều kiện miễn phí giao hàng.");
});

test("báo phí: bảng phí các vùng kèm ngưỡng miễn phí của từng vùng", async () => {
  useProposedThresholds();
  const data = await quote({ province_code: "01" });
  assert.equal(data.free_shipping.threshold, 500000);
  assert.match(data.free_shipping.message, /500\.000đ/);
  assert.deepEqual(
    data.zone_fees.map((z) => [z.zone_code, z.fee, z.free_threshold]),
    [["Z1", 20000, 300000], ["Z2", 30000, 400000], ["Z3", 40000, 500000]],
  );
});

test("câu nhắc miễn phí: còn thiếu, đã đạt, biểu phí không có ngưỡng", async () => {
  assert.equal((await forOrder("79", 220000)).freeShippingMessage, "Mua thêm 80.000đ để được miễn phí giao hàng.");
  assert.equal((await forOrder("79", 300000)).freeShippingMessage, "Đơn hàng đã đủ điều kiện miễn phí giao hàng.");
  rates = rates.map((r) => ({ ...r, free_threshold: null }));
  assert.equal((await forOrder("79", 220000)).freeShippingMessage, "Biểu phí hiện hành không áp dụng miễn phí giao hàng.");
  assert.equal((await quote({ province_code: "79" })).zone_fees[0].free_threshold, null);
});

/* ---------- Snapshot phí của đơn ---------- */

test("kết quả chốt phí là dữ liệu riêng của đơn: biểu phí đổi sau đó không làm đổi kết quả cũ", async () => {
  const placed = await forOrder("79", 100000);
  const before = { ...placed };
  rates = [rateRow("Z1", "approved", { rate_version: "v2", fee: 25000 })];
  const later = await forOrder("79", 100000);
  assert.deepEqual(placed, before, "kết quả của đơn đã tạo giữ nguyên");
  assert.equal(placed.rateVersion, "v1");
  assert.equal(placed.shippingFee, 20000);
  assert.equal(later.rateVersion, "v2");
  assert.equal(later.shippingFee, 25000);
  for (const key of ["orderStatus", "order_status", "paymentStatus", "payment_status", "grandTotal", "grand_total"]) {
    assert.equal(key in placed, false, `không trả/không đổi ${key}`);
  }
});

/* ---------- Danh mục tỉnh/thành trong baseline (đọc tệp seed.sql, không chạy SQL) ---------- */

function readSeedBlock(tableVariable) {
  const seed = fs.readFileSync(path.join(__dirname, "..", "database", "seed.sql"), "utf8");
  const start = seed.indexOf(`INSERT INTO ${tableVariable} VALUES`);
  assert.ok(start >= 0, `seed.sql có khối ${tableVariable}`);
  const end = seed.indexOf(";", start);
  return [...seed.slice(start, end).matchAll(/\(N'([^']*)',N'([^']*)'(?:,N'([^']*)')?\)/g)];
}

test("baseline: 34 tỉnh/thành, mỗi mã thuộc đúng một vùng đã khai báo, không trùng", () => {
  const zones = new Set(readSeedBlock("@seed_shipping_zones").map((m) => m[1]));
  const provinces = readSeedBlock("@seed_provinces").map((m) => ({ code: m[1], name: m[2], zone: m[3] }));
  assert.equal(provinces.length, 34);
  assert.equal(new Set(provinces.map((p) => p.code)).size, 34, "không trùng mã tỉnh");
  for (const p of provinces) assert.ok(zones.has(p.zone), `${p.code} ${p.name} thuộc vùng có trong shipping_zones`);
  const count = (zone) => provinces.filter((p) => p.zone === zone).length;
  assert.deepEqual([count("Z1"), count("Z2"), count("Z3")], [1, 7, 26]);
  const zoneOf = Object.fromEntries(provinces.map((p) => [p.code, p.zone]));
  assert.equal(zoneOf["79"], "Z1", "TP.HCM");
  for (const code of ["48", "51", "56"]) assert.equal(zoneOf[code], "Z3", `miền Trung ${code}`);
  for (const code of ["52", "66", "68"]) assert.equal(zoneOf[code], "Z3", `Tây Nguyên ${code}`);
  for (const code of ["01", "31", "22"]) assert.equal(zoneOf[code], "Z3", `miền Bắc ${code}`);
  for (const [code, fixture] of Object.entries(PROVINCES)) {
    assert.equal(zoneOf[code], fixture.zone_code, `dữ liệu giả lập ${code} dùng mã tỉnh hiện hành`);
  }
});

/* ---------- Câu truy vấn biểu phí (kiểm tra nội dung SQL bằng request giả, không kết nối DB) ---------- */

function captureRequest() {
  const captured = { inputs: {}, sql: "" };
  mock.method(db, "createRequest", async (tx) => {
    captured.transaction = tx;
    return {
      input(name, _type, value) { captured.inputs[name] = value; },
      async query(text) { captured.sql = text.replace(/\s+/g, " "); return { recordset: [] }; },
    };
  });
  return captured;
}

test("model chốt đơn: chỉ bản approved, đúng hiệu lực (effective_from/effective_to), không SELECT surcharge", async () => {
  const captured = captureRequest();
  const at = new Date("2026-12-10T00:00:00Z");
  assert.equal(await realModel.findApplicableRate({ zoneCode: "Z1", at, approvedOnly: true }, FAKE_TX), null);
  assert.equal(captured.transaction, FAKE_TX, "chạy trên transaction được truyền vào");
  assert.match(captured.sql, /approval_status = 'approved'/);
  assert.match(captured.sql, /effective_from <= @at/);
  assert.match(captured.sql, /\(effective_to IS NULL OR effective_to > @at\)/, "bản hết hiệu lực bị loại");
  assert.doesNotMatch(captured.sql, /surcharge/);
  assert.deepEqual(captured.inputs, { zoneCode: "Z1", at });
});

test("model báo phí tham khảo: loại bản retired, ưu tiên approved rồi mới tới draft", async () => {
  const captured = captureRequest();
  await realModel.findApplicableRate({ zoneCode: "Z2", at: new Date() }, undefined);
  assert.match(captured.sql, /approval_status <> 'retired'/);
  assert.match(captured.sql, /ORDER BY CASE WHEN approval_status = 'approved' THEN 0 ELSE 1 END, effective_from DESC/);
  await realModel.listApplicableRates({ at: new Date() }, undefined);
  assert.match(captured.sql, /free_threshold/);
  assert.doesNotMatch(captured.sql, /surcharge/);
});

/* ---------- Hồi quy listApplicableRates (bảng phí các vùng) ----------
 * Kiểm tra nội dung câu SQL bằng request giả, KHÔNG chạy trên SQL Server. Trong SQL Server,
 * WHERE của truy vấn con được áp dụng trước ROW_NUMBER(), nên dòng bị loại ở WHERE không
 * bao giờ được đánh số rn = 1. */

async function listRatesSql() {
  const captured = captureRequest();
  await realModel.listApplicableRates({ at: new Date("2026-12-10T00:00:00Z") }, undefined);
  const sql = captured.sql;
  return {
    sql,
    inner: sql.slice(sql.indexOf("FROM ("), sql.indexOf(") ranked")),
    at: (text) => sql.indexOf(text),
  };
}

test("listApplicableRates: vùng chỉ có biểu phí retired không có dòng trả về", async () => {
  const { inner } = await listRatesSql();
  assert.match(inner, /WHERE r\.approval_status <> 'retired'/, "lọc retired nằm trong truy vấn con");
});

test("listApplicableRates: bản retired mới hơn không che bản draft còn hiệu lực", async () => {
  const { at } = await listRatesSql();
  assert.ok(at("ROW_NUMBER()") > 0);
  assert.ok(at("WHERE r.approval_status <> 'retired'") > at("ROW_NUMBER()"), "lọc cùng cấp với ROW_NUMBER");
  assert.ok(at("WHERE r.approval_status <> 'retired'") < at(") ranked"), "lọc trước khi đánh số, không lọc sau");
  assert.ok(at("WHERE rn = 1") > at(") ranked"), "chỉ lấy dòng đầu sau khi đã lọc");
});

test("listApplicableRates: approved được ưu tiên hơn draft trong mỗi vùng", async () => {
  const { sql } = await listRatesSql();
  assert.match(sql, /PARTITION BY r\.zone_code ORDER BY CASE WHEN r\.approval_status = 'approved' THEN 0 ELSE 1 END, r\.effective_from DESC/);
});

test("listApplicableRates: biểu phí hết hiệu lực hoặc chưa tới ngày hiệu lực không được trả về", async () => {
  const { inner, sql } = await listRatesSql();
  assert.match(inner, /r\.effective_from <= @at/);
  assert.match(inner, /\(r\.effective_to IS NULL OR r\.effective_to > @at\)/);
  assert.doesNotMatch(sql, /surcharge/);
});
