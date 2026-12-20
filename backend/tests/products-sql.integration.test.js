// Kiểm thử tích hợp catalog/chi tiết với SQL Server thật, chỉ bật khi RUN_SQL_INTEGRATION=true.
const test = require("node:test");
const assert = require("node:assert/strict");

const { closePool } = require("../src/config/database");
const catalogService = require("../src/services/products/catalog.service");
const detailService = require("../src/services/products/detail.service");

const enabled = process.env.RUN_SQL_INTEGRATION === "true";

// Kịch bản "SQL integration: catalog filters, search, ordering and detail pricing": xác nhận hành vi mong đợi và các trường hợp biên của luồng.
test("SQL integration: catalog filters, search, ordering and detail pricing", {
  skip: !enabled
    ? "Set RUN_SQL_INTEGRATION=true with the shared SQL Server environment."
    : false,
}, async () => {
  const all = await catalogService.listProducts({ query: {} });
  assert.ok(Array.isArray(all));
  assert.ok(all.length >= 8, "Expected the eight seeded demo products.");

  const product1 = all.find((product) => product.id === 1);
  assert.ok(product1, "Seed product 1 must be active.");

  const byCategory = await catalogService.listProducts({
    query: { category: "photostrip" },
  });
  assert.ok(byCategory.length > 0);
  assert.ok(byCategory.every((product) => product.category === "photostrip"));

  const withQr = await catalogService.listProducts({ query: { has_qr: "true" } });
  assert.deepEqual(withQr.map(({ id }) => id), [7]);

  const withoutQr = await catalogService.listProducts({ query: { has_qr: "false" } });
  assert.deepEqual(withoutQr.map(({ id }) => id), all.filter(({ id }) => id !== 7).map(({ id }) => id));

  const byMaterial = await catalogService.listProducts({
    query: { material: "Giấy ảnh bóng" },
  });
  assert.ok(byMaterial.some((product) => product.id === 1));

  const bySize = await catalogService.listProducts({
    query: { physical_size: "5 × 15 cm" },
  });
  assert.ok(bySize.some((product) => product.id === 1));

  const byTheme = await catalogService.listProducts({
    query: { theme: "Hàn Quốc" },
  });
  assert.ok(byTheme.some((product) => product.id === 1));

  const byPrice = await catalogService.listProducts({
    query: { min_price: "80000", max_price: "100000" },
  });
  assert.ok(byPrice.some((product) => product.id === 1));
  assert.ok(byPrice.every((product) => product.price >= 80000 && product.price <= 100000));

  const combined = await catalogService.listProducts({
    query: {
      category: "photostrip",
      material: "Giấy ảnh bóng",
      physical_size: "5 × 15 cm",
      theme: "Hàn Quốc",
      min_price: "80000",
      max_price: "100000",
    },
  });
  assert.deepEqual(combined.map((product) => product.id), [1]);

  const search = await catalogService.listProducts({
    query: { search: "Photostrip 1×3" },
  });
  assert.ok(search.some((product) => product.id === 1));

  const ascending = await catalogService.listProducts({
    query: { sort: "price_asc" },
  });
  const descending = await catalogService.listProducts({
    query: { sort: "price_desc" },
  });
  assert.ok(ascending[0].price <= ascending.at(-1).price);
  assert.ok(descending[0].price >= descending.at(-1).price);

  const product5 = await detailService.getProduct({
    params: { productId: "5" },
  });
  assert.equal(product5.id, 5);
  assert.ok(product5.options.some(
    (option) => option.label === "Thêm phong bì giấy kraft" && option.surcharge === 5000,
  ));

  const product8 = await detailService.getProduct({
    params: { productId: "8" },
  });
  assert.equal(product8.id, 8);
  assert.ok(product8.options.some(
    (option) => option.label === "Thêm hộp giấy kraft" && option.surcharge === 20000,
  ));

  await assert.rejects(
    detailService.getProduct({ params: { productId: "2147483647" } }),
    (error) => error.status === 404 && error.code === "PRODUCT_NOT_FOUND",
  );
});

test.after(async () => {
  if (enabled) await closePool();
});
