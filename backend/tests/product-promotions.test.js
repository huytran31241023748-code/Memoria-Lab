const { test } = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const validation = require("../src/validators/products/promotions.validator");
const { productPriceView } = require("../src/services/products/price.service");
const { voucherBasket } = require("../src/services/vouchers/eligibility.service");

test("khuyến mãi có mức giảm và thời gian hợp lệ, chọn mỗi sản phẩm một lần", () => {
  const body = {
    name: "Giáng sinh", type: "percent", value: 20, product_ids: [1, 2, 1],
    start_at: "2026-12-10T00:00:00.000Z", end_at: "2026-12-29T00:00:00.000Z",
    request_id: randomUUID(),
  };
  assert.deepEqual(validation.create({ body }).products, [1, 2]);
  for (const invalid of [{ value: 100 }, { end_at: body.start_at }, { product_ids: [] }, { request_id: "1" }]) {
    assert.throws(() => validation.create({ body: { ...body, ...invalid } }), { code: "PROMOTION_VALIDATION_ERROR" });
  }
});

test("giá công khai kèm giá gốc khi có chương trình hiệu lực", () => {
  assert.deepEqual(productPriceView({ base_price: 89000, sale_price: null }), { price: 89000 });
  const end = new Date("2026-12-29T00:00:00.000Z");
  assert.deepEqual(productPriceView({ base_price: 89000, sale_price: 71200, campaign_id: 2, promotion_ends_at: end }),
    { price: 71200, originalPrice: 89000, promotion: { id: 2, endsAt: end } });
});

test("voucher dùng tiền hàng của các dòng đủ điều kiện trong giỏ có sản phẩm sale", () => {
  const regular = { productId: 1, lineTotal: 267000 };
  const sale = { productId: 2, promotionId: 2, lineTotal: 79200 };
  assert.deepEqual(voucherBasket([sale, regular], 346200), { items: [regular], subtotal: 267000 });
  assert.deepEqual(voucherBasket([sale], 79200), { items: [], subtotal: 0 });
  assert.deepEqual(voucherBasket([regular], 267000), { items: [regular], subtotal: 267000 });
});
