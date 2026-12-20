// Kiểm tra quy tắc giá khuyến mãi, tiền hàng xét voucher và điểm nối giao diện mà không ghi SQL.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const validation = require("../src/validators/products/promotions.validator");
const { productPriceView } = require("../src/services/products/price.service");
const { calculateLineAmounts } = require("../src/services/orders/pricing.service");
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

test("giá bản in thêm khớp danh mục, giá theo bộ và giá bản đầu của đủ 8 sản phẩm", () => {
  const prices = [89000, 99000, 129000, 159000, 69000, 149000, 119000, 249000];
  const totalsForTwo = [119000, 129000, 159000, 318000, 99000, 298000, 149000, 498000];
  for (const [index, basePrice] of prices.entries()) {
    const productId = index + 1;
    const apiPrice = productPriceView({ product_id: productId, base_price: basePrice });
    const line = quantity => calculateLineAmounts({ productId, basePrice, quantity });
    assert.equal(line(1).lineTotal, basePrice);
    assert.equal(line(2).lineTotal, totalsForTwo[index]);
    assert.equal(line(2).additionalCopyUnitPrice, apiPrice.additionalCopyUnitPrice ?? null);
    assert.equal(line(99).lineTotal, basePrice + (apiPrice.additionalCopyUnitPrice ?? basePrice) * 98);
  }
});

test("voucher dùng tiền hàng của các dòng đủ điều kiện trong giỏ có sản phẩm sale", () => {
  const regular = { productId: 1, lineTotal: 267000 };
  const sale = { productId: 2, promotionId: 2, lineTotal: 79200 };
  assert.deepEqual(voucherBasket([sale, regular], 346200), { items: [regular], subtotal: 267000 });
  assert.deepEqual(voucherBasket([sale], 79200), { items: [], subtotal: 0 });
  assert.deepEqual(voucherBasket([regular], 267000), { items: [regular], subtotal: 267000 });
});


for (const mobile of [false,true]) test('Promotions shell direct hash and single mount: '+(mobile?'mobile':'desktop'),async t=>{
 const {JSDOM}=require('jsdom'),fs=require('fs'),path=require('path');
 const dom=new JSDOM(fs.readFileSync(path.resolve(__dirname,'../../admin.html'),'utf8'),{url:'https://memoria.test/admin.html#promotions'});t.after(()=>dom.window.close());
 const d=dom.window.document,media=new dom.window.EventTarget();media.matches=mobile;dom.window.matchMedia=()=>media;
 const {mountAdminShell}=await import('../../js/admin/shell.js');const {mountAdminPromotions}=await import('../../js/admin/promotions.js');
 mountAdminShell(d);const panel=d.querySelector('[data-admin-panel="promotions"]');let calls=0;
 const request=async()=>{calls++;return {data:[]};};mountAdminPromotions(panel,request);mountAdminPromotions(panel,request);
 await new Promise(resolve=>setImmediate(resolve));assert.equal(calls,2); // Một yêu cầu danh sách và một yêu cầu đọc lựa chọn của sản phẩm.
 assert.equal(panel.hidden,false);assert.equal(panel.parentElement.id,'admin-main');
 assert.equal(d.querySelector('[data-admin-panel="print"]').parentElement.id,'admin-main');
 assert.equal(d.querySelectorAll('script[src*="admin/promotions.js"]').length,1);assert.equal(d.querySelectorAll('link[href*="admin-promotions.css"]').length,1);
 const menu=[...d.querySelector('[data-admin-link="promotions"]').parentElement.querySelectorAll('[data-admin-link]')].map(a=>a.dataset.adminLink);assert.deepEqual(menu,['orders','payments','shipping','promotions','vouchers']);
});
