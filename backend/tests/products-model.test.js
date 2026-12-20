// Kiểm thử model sản phẩm với DB giả để xác nhận bind parameter, SQL tĩnh và dữ liệu template.
const test = require("node:test");
const assert = require("node:assert/strict");

const dbPath = require.resolve("../src/models/payments/db-session.model");
const modelPath = require.resolve("../src/models/products/product.model");
const originalDb = require.cache[dbPath];
const originalModel = require.cache[modelPath];

const calls = [];
const fakeRequest = {
  recordset: [{ product_id: 1, name: "Sản phẩm test" }],
  inputs: {},
  input(name, type, value) {
    this.inputs[name] = { type, value };
    return this;
  },
  async query(sql) {
    calls.push({ inputs: { ...this.inputs }, sql });
    return { recordset: this.recordset };
  },
};
const fakeDb = {
  sql: {
    NVarChar: length => ({ kind: "NVarChar", length }),
    VarChar: length => ({ kind: "VarChar", length }),
    Decimal: (precision, scale) => ({ kind: "Decimal", precision, scale }),
    Int: "Int",
  },
  createRequest: async transaction => {
    calls.push({ transaction: transaction || null });
    return fakeRequest;
  },
};
require.cache[dbPath] = {
  id: dbPath, filename: dbPath, loaded: true, exports: fakeDb,
};
delete require.cache[modelPath];
const productModel = require("../src/models/products/product.model");

test.beforeEach(() => {
  calls.length = 0;
  fakeRequest.inputs = {};
  fakeRequest.recordset = [{ product_id: 1, name: "Sản phẩm test" }];
});

// Kịch bản "findProducts binds every filter and uses static SQL ordering": xác nhận hành vi chính, kết quả mong đợi và trường hợp lỗi/biên của luồng.
test("findProducts binds every filter and uses static SQL ordering", async () => {
  const filters = {
    search: "ảnh",
    category: "photostrip",
    material: "Giấy ảnh bóng",
    physicalSize: "5 × 15 cm",
    theme: "Hàn Quốc",
    minPrice: 50000,
    maxPrice: 150000,
    hasQr: true,
    sort: "price_asc",
  };
  const rows = await productModel.findProducts(filters);

  assert.equal(rows[0].product_id, 1);
  assert.equal(fakeRequest.inputs.search.value, "ảnh");
  assert.equal(fakeRequest.inputs.category.value, "photostrip");
  assert.equal(fakeRequest.inputs.material.value, "Giấy ảnh bóng");
  assert.equal(fakeRequest.inputs.physicalSize.value, "5 × 15 cm");
  assert.equal(fakeRequest.inputs.theme.value, "Hàn Quốc");
  assert.equal(fakeRequest.inputs.minPrice.value, 50000);
  assert.equal(fakeRequest.inputs.maxPrice.value, 150000);
  assert.equal(fakeRequest.inputs.hasQr.value, true);
  assert.equal(fakeRequest.inputs.sort.value, "price_asc");
  assert.match(calls[1].sql, /effective\.price >= @minPrice/);
  assert.match(calls[1].sql, /effective\.price <= @maxPrice/);
  assert.match(calls[1].sql, /c\.has_qr = 1/);
  assert.match(calls[1].sql, /OPENJSON/);
  assert.match(calls[1].sql, /options_json/);
  assert.match(calls[1].sql, /product_option_values/);
  assert.doesNotMatch(calls[1].sql, /ảnh|photostrip|150000/);
});

// Kịch bản "findProductById binds ID instead of interpolating it into SQL": xác nhận hành vi chính, kết quả mong đợi và trường hợp lỗi/biên của luồng.
test("findProductById binds ID instead of interpolating it into SQL", async () => {
  const rows = await productModel.findProductById({ productId: 42 });

  assert.equal(rows.product_id, 1);
  assert.equal(fakeRequest.inputs.productId.value, 42);
  assert.match(calls[1].sql, /p\.product_id = @productId/);
  assert.doesNotMatch(calls[1].sql, /42/);
  assert.match(calls[1].sql, /components_json/);
  assert.match(calls[1].sql, /t\.template_id AS templateId/);
  assert.match(calls[1].sql, /ROW_NUMBER\(\) OVER/);
  assert.match(calls[1].sql, /PARTITION BY tp\.component_no/);
  assert.match(calls[1].sql, /ORDER BY t\.template_version DESC, t\.template_id DESC/);
  assert.match(calls[1].sql, /studio_templates_json/);
  assert.ok(calls[1].sql.includes("t.license_status = 'confirmed'"));
  assert.match(calls[1].sql, /t\.is_active = 1 AND t\.license_status = 'confirmed'[\s\S]*?\) ranked\s+WHERE ranked\.version_rank = 1/);
  assert.match(calls[1].sql, /dbo\.template_products/);
  assert.match(calls[1].sql, /dbo\.templates/);
  assert.match(calls[1].sql, /JSON_QUERY\(ranked\.config_json\)/);
});

// Kịch bản "findProductById returns null when the active product does not exist": xác nhận hành vi chính, kết quả mong đợi và trường hợp lỗi/biên của luồng.
test("findProductById returns null when the active product does not exist", async () => {
  fakeRequest.recordset = [];
  const product = await productModel.findProductById({ productId: 2147483647 });
  assert.equal(product, null);
});

test.after(() => {
  if (originalDb) require.cache[dbPath] = originalDb;
  else delete require.cache[dbPath];
  if (originalModel) require.cache[modelPath] = originalModel;
  else delete require.cache[modelPath];
});
