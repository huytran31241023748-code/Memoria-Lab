// Kiểm thử độc lập phí giao hàng (Vũ Huy). Dùng mock model, KHÔNG kết nối SQL Server.
// Dữ liệu dưới đây là dữ liệu giả lập theo hợp đồng nhóm, không phải kết quả đọc từ database thật.
const { test, beforeEach, afterEach, mock } = require("node:test");
const assert = require("node:assert/strict");
const rateModel = require("../src/models/shipping/rate.model");
const { quoteShipping, quoteShippingForOrder } = require("../src/services/shipping/quote.service");

const PROVINCES = {
  "79": { province_code: "79", province_name: "TP. Hồ Chí Minh", zone_code: "Z1", zone_name: "TP. Hồ Chí Minh" },
  "92": { province_code: "92", province_name: "Cần Thơ", zone_code: "Z2", zone_name: "Miền Nam còn lại" },
  "01": { province_code: "01", province_name: "Hà Nội", zone_code: "Z3", zone_name: "Miền Trung, Tây Nguyên, miền Bắc" },
  "68": { province_code: "68", province_name: "Lâm Đồng", zone_code: "Z3", zone_name: "Miền Trung, Tây Nguyên, miền Bắc" },
};
const RATES = {
  Z1: { zone_code: "Z1", rate_version: "v2", fee: 20000, free_threshold: 300000, surcharge: 0, approval_status: "draft" },
  Z2: { zone_code: "Z2", rate_version: "v2", fee: 30000, free_threshold: 300000, surcharge: 0, approval_status: "draft" },
  Z3: { zone_code: "Z3", rate_version: "v2", fee: 40000, free_threshold: 300000, surcharge: 0, approval_status: "draft" },
};
const FAKE_TX = { name: "transaction-cua-quyen" };
let seenTransactions;

beforeEach(() => {
  seenTransactions = [];
  mock.method(rateModel, "findProvinceZone", async ({ provinceCode }, tx) => {
    seenTransactions.push(tx);
    return PROVINCES[provinceCode] || null;
  });
  mock.method(rateModel, "findApplicableRate", async ({ zoneCode }, tx) => {
    seenTransactions.push(tx);
    return RATES[zoneCode] || null;
  });
});
afterEach(() => mock.restoreAll());

const quote = (body) => quoteShipping({ user: { id: 1, role: "customer" }, body });

test("TP. Hồ Chí Minh thuộc Z1, phí 20.000đ", async () => {
  const data = await quote({ province_code: "79" });
  assert.equal(data.zone_code, "Z1");
  assert.equal(data.fee, 20000);
  assert.equal(data.rate_version, "v2");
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

test("mã tỉnh không có trong danh mục: báo lý do, không tự đoán vùng", async () => {
  await assert.rejects(quote({ province_code: "999" }), (error) => {
    assert.equal(error.status, 400);
    assert.equal(error.code, "SHIPPING_PROVINCE_UNKNOWN");
    return true;
  });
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

test("API báo phí không tin số tiền client gửi để miễn phí", async () => {
  const data = await quote({ province_code: "79", discounted_subtotal: 999999, grand_total: 0 });
  assert.equal(data.fee, 20000);
  assert.equal(data.free_shipping.evaluated, false);
  assert.equal(data.free_shipping.threshold, 300000);
});

// Tạo đơn chỉ dùng biểu phí đã duyệt (rà soát PR #32): các ca tạo đơn dưới đây giả lập bản approved.
function useApprovedRates() {
  rateModel.findApplicableRate.mock.mockImplementation(async ({ zoneCode }, tx) => {
    seenTransactions.push(tx);
    return RATES[zoneCode] ? { ...RATES[zoneCode], approval_status: "approved" } : null;
  });
}

test("tạo đơn: biểu phí còn draft thì dừng, không tính phí để tạo đơn", async () => {
  await assert.rejects(quoteShippingForOrder(FAKE_TX, { provinceCode: "79", amountAfterDiscount: 100000 }), {
    status: 409,
    code: "SHIPPING_RATE_NOT_APPROVED",
  });
});

test("tạo đơn: đạt ngưỡng 300.000đ sau voucher thì phí = 0, dùng đúng transaction của Quyên", async () => {
  useApprovedRates();
  const result = await quoteShippingForOrder(FAKE_TX, { provinceCode: "01", amountAfterDiscount: 300000 });
  assert.deepEqual(result, {
    shippingZone: "Z3",
    rateVersion: "v2",
    rateApprovalStatus: "approved",
    baseFee: 40000,
    freeThreshold: 300000,
    freeShippingApplied: true,
    shippingFee: 0,
  });
  assert.ok(seenTransactions.every((tx) => tx === FAKE_TX));
});

test("tạo đơn: chưa đạt ngưỡng thì giữ phí vùng, tính một lần mỗi đơn", async () => {
  useApprovedRates();
  const result = await quoteShippingForOrder(FAKE_TX, { provinceCode: "79", amountAfterDiscount: 299999 });
  assert.equal(result.freeShippingApplied, false);
  assert.equal(result.shippingFee, 20000);
});

test("tạo đơn: thiếu hoặc sai số tiền sau voucher thì không xét ngưỡng mà báo lỗi", async () => {
  for (const amountAfterDiscount of [undefined, null, "300000", -1, 1.5]) {
    await assert.rejects(quoteShippingForOrder(FAKE_TX, { provinceCode: "79", amountAfterDiscount }), {
      status: 400,
      code: "SHIPPING_AMOUNT_INVALID",
    });
  }
});

test("biểu phí không có ngưỡng (free_threshold NULL) thì không miễn phí", async () => {
  rateModel.findApplicableRate.mock.mockImplementation(async () => ({ ...RATES.Z1, approval_status: "approved", free_threshold: null }));
  const result = await quoteShippingForOrder(FAKE_TX, { provinceCode: "79", amountAfterDiscount: 5000000 });
  assert.equal(result.shippingFee, 20000);
  assert.equal(result.freeShippingApplied, false);
});

test("không cộng phụ phí dù bản ghi có surcharge", async () => {
  rateModel.findApplicableRate.mock.mockImplementation(async () => ({ ...RATES.Z2, surcharge: 15000 }));
  const data = await quote({ province_code: "92" });
  assert.equal(data.fee, 30000);
});

test("vùng chưa có biểu phí hiệu lực: 503, không lấy mức mặc định", async () => {
  rateModel.findApplicableRate.mock.mockImplementation(async () => null);
  await assert.rejects(quote({ province_code: "79" }), { status: 503, code: "SHIPPING_RATE_UNAVAILABLE" });
});
