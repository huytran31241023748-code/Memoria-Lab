// Kiểm thử giao diện giỏ theo tài khoản và trang thanh toán (Quyên). Dùng jsdom và fetch giả, không cần server.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { JSDOM, VirtualConsole } = require("jsdom");
const root = path.resolve(__dirname, "../..");

const SERVER_CART = {
  items: [
    {
      cart_item_id: 1001, product_id: 1, product_name: "Photostrip 1×3 – Hàn Quốc", image_path: "images/a.webp",
      options: [{ option_code: "material", option_label: "Chất liệu", value_code: "MATERIAL_GLOSSY", value_label: "Giấy ảnh bóng", surcharge: 0 }],
      quantity: 2, unit_price: 89000, surcharge_per_unit: 0, line_total: 178000, components: [], personal_note: "<b>x</b>", available: true, checkout_eligible: true, status: "ready",
    },
  ],
  total_quantity: 2, subtotal: 178000, currency: "VND", has_unavailable_items: false,
};

function reply(status, body) {
  return Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(body) });
}

async function openCart(fetchImpl) {
  const errors = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on("jsdomError", (error) => errors.push(error));
  const dom = new JSDOM(fs.readFileSync(path.join(root, "cart.html"), "utf8"), {
    url: "https://memoria.test/cart.html", runScripts: "outside-only", virtualConsole,
  });
  const { window } = dom;
  const calls = [];
  window.fetch = (url, options = {}) => { calls.push({ url, method: options.method || "GET", body: options.body }); return fetchImpl(url, options); };
  window.confirm = () => true;
  const ready = new Promise((resolve) => window.document.addEventListener("DOMContentLoaded", resolve, { once: true }));
  // Script module (header tài khoản của Quang) không chạy được bằng eval; trang giỏ không phụ thuộc vào nó.
  for (const script of window.document.querySelectorAll("script[src]:not([type=module])")) {
    window.eval(fs.readFileSync(path.join(root, script.getAttribute("src").split("?")[0]), "utf8"));
  }
  await ready;
  await new Promise((resolve) => setTimeout(resolve, 20));
  return { window, document: window.document, calls, errors, close: () => window.close() };
}

test("đã đăng nhập: giỏ lấy từ server, giá do server tính, có nút Đặt hàng, không chèn HTML lạ", async () => {
  const page = await openCart((url) => reply(200, { success: true, data: SERVER_CART }));
  try {
    const { document } = page;
    assert.equal(page.calls[0].url, "/api/cart");
    assert.equal(document.querySelectorAll("li[data-server-item-id]").length, 1);
    assert.match(document.querySelector("#summary-total-price").textContent, /178\.000/);
    assert.equal(document.querySelector("#header-cart-count").textContent, "2");
    assert.equal(document.querySelector(".cart-summary__checkout").getAttribute("href"), "checkout.html");
    assert.equal(document.querySelector(".cart-item__note b"), null, "ghi chú được escape");
    assert.deepEqual(page.errors, []);
  } finally {
    page.close();
  }
});

test("đã đăng nhập: tăng số lượng và xóa dòng gọi API giỏ", async () => {
  let cart = structuredClone(SERVER_CART);
  const page = await openCart((url, options) => {
    if (options.method === "PATCH") {
      cart.items[0].quantity = JSON.parse(options.body).quantity;
      cart.total_quantity = cart.items[0].quantity;
      return reply(200, { success: true, data: { cart } });
    }
    if (options.method === "DELETE") {
      cart = { ...cart, items: [], total_quantity: 0, subtotal: 0 };
      return reply(200, { success: true, data: { cart } });
    }
    return reply(200, { success: true, data: cart });
  });
  try {
    const { document } = page;
    document.querySelector('[data-server-action="increase"]').click();
    await new Promise((resolve) => setTimeout(resolve, 20));
    assert.deepEqual(page.calls.at(-1), { url: "/api/cart/items/1001", method: "PATCH", body: '{"quantity":3}' });
    assert.equal(document.querySelector("#header-cart-count").textContent, "3");
    document.querySelector('[data-server-action="remove"]').click();
    await new Promise((resolve) => setTimeout(resolve, 20));
    assert.equal(page.calls.at(-1).method, "DELETE");
    assert.equal(document.querySelector("#cart-empty").hidden, false);
  } finally {
    page.close();
  }
});

test("chưa đăng nhập: giữ giỏ trình duyệt, nhắc đăng nhập để đặt hàng", async () => {
  const page = await openCart(() => reply(401, { success: false, error: { code: "AUTH_REQUIRED", message: "Vui lòng đăng nhập." } }));
  try {
    const { window, document } = page;
    assert.equal(window.addToCart(1, 2, { personalNote: "A" }), true);
    assert.equal(document.querySelectorAll(".cart-item").length, 1, "giỏ trình duyệt vẫn chạy");
    assert.match(document.querySelector("#cart-server-notice").textContent, /Đăng nhập/);
    assert.match(document.querySelector(".cart-summary__checkout").getAttribute("href"), /^login\.html\?next=/);
    assert.deepEqual(page.errors, []);
  } finally {
    page.close();
  }
});

test("trang thanh toán: kiểm tra thông tin nhận hàng giống server", async () => {
  const { selectCheckoutAddress } = await import(pathToFileURL(path.join(root, "js/checkout/address.js")).href);
  const bad = selectCheckoutAddress({ recipient_phone: "123" });
  assert.deepEqual(Object.keys(bad.errors).sort(), ["address_detail", "province_code", "recipient_name", "recipient_phone", "ward"]);
  const good = selectCheckoutAddress({
    recipient_name: " Khách Thử ", recipient_phone: "0901 234 567", province_code: "79", ward: "Phường 1", address_detail: "12 Đường A",
  });
  assert.deepEqual(good.errors, {});
  assert.equal(good.body.recipient_phone, "0901234567");
  assert.equal(good.body.recipient_name, "Khách Thử");
  assert.ok(selectCheckoutAddress({ ...good.body, delivery_note: "x".repeat(256) }).errors.delivery_note);
});

test("trang thanh toán: tổng hiển thị = tiền hàng − giảm + phí; miễn phí từ ngưỡng sau giảm", async () => {
  const { computeTotals } = await import(pathToFileURL(path.join(root, "js/checkout/summary.js")).href);
  const { shippingFeeFor } = await import(pathToFileURL(path.join(root, "js/checkout/shipping.js")).href);
  const quote = { fee: 20000, freeThreshold: 300000 };
  assert.equal(shippingFeeFor(quote, 299999), 20000);
  assert.equal(shippingFeeFor(quote, 300000), 0);
  assert.equal(shippingFeeFor(null, 1), null);
  assert.deepEqual(computeTotals({ subtotal: 267000 }, { discountTotal: 26700 }, 20000),
    { subtotal: 267000, discountTotal: 26700, shippingFee: 20000, grandTotal: 260300 });
  assert.equal(computeTotals({ subtotal: 100000 }, null, null).grandTotal, null, "chưa chọn tỉnh thì chưa có tổng");
});

test("trang thanh toán: chỉ có VNPay (nhóm đã bỏ COD), danh sách 34 tỉnh/thành khớp seed SQL", async () => {
  const { selectCheckoutPayment } = await import(pathToFileURL(path.join(root, "js/checkout/payment.js")).href);
  const { PROVINCES } = await import(pathToFileURL(path.join(root, "js/checkout/provinces.js")).href);
  assert.equal(selectCheckoutPayment("VNPAY"), "VNPAY");
  assert.throws(() => selectCheckoutPayment("COD"));
  assert.equal(PROVINCES.length, 34);
  const seed = fs.readFileSync(path.join(root, "backend/database/seed.sql"), "utf8");
  for (const province of PROVINCES) assert.ok(seed.includes(`(N'${province.code}',N'${province.name}',`), province.name);
});

test('chọn thanh toán dòng hoàn thiện, giữ dòng lỗi và tổng theo ô chọn', async () => {
  const cart = structuredClone(SERVER_CART);
  cart.items[0].checkout_eligible = true; cart.items[0].status = 'ready';
  cart.items.push({ ...cart.items[0], cart_item_id: 1002, checkout_eligible: false, available: false, status:'unavailable', unavailable_reason:'Ngừng bán' });
  cart.has_unavailable_items = true;
  const page = await openCart(() => reply(200,{success:true,data:cart}));
  try {
    const choices = page.document.querySelectorAll('[data-cart-select]');
    assert.equal(choices.length,2);
    assert.equal(choices[0].checked,true); assert.equal(choices[1].disabled,true);
    assert.equal(page.document.querySelector('.cart-summary__checkout').getAttribute('aria-disabled'),null);
    assert.match(page.document.querySelector('#summary-total-price').textContent,/178\.000/);
    choices[0].click();
    assert.deepEqual(JSON.parse(page.window.sessionStorage.getItem('memoria_checkout_selection')),[]);
    assert.equal(page.document.querySelector('.cart-summary__checkout').getAttribute('aria-disabled'),'true');
  } finally {page.close();}
});


test("đăng nhập: chuyển các dòng giỏ khách thành công, giữ nguyên dòng bị từ chối", async () => {
  const accountCart = structuredClone(SERVER_CART);
  accountCart.items = [];
  accountCart.total_quantity = 0;
  accountCart.subtotal = 0;
  const mergedCart = structuredClone(SERVER_CART);
  mergedCart.items[0].checkout_eligible = false;
  mergedCart.items[0].status = "missing_photos";
  let mergeCalls = 0;
  const page = await openCart((url, options = {}) => {
    if (url === "/api/cart/merge") {
      mergeCalls += 1;
      const items = JSON.parse(options.body).items;
      assert.equal(items.length, 2);
      return reply(200, { success: true, data: {
        merged: [{ index: 0, cart_item_id: 1001, merged: false }],
        skipped: [{ index: 1, code: "CART_OPTION_INVALID", message: "Lựa chọn không còn áp dụng." }],
        cart: mergedCart,
      } });
    }
    return reply(200, { success: true, data: accountCart });
  });
  try {
    const { window, document } = page;
    window.addToCart(1, 1, { personalNote: "Ảnh kỷ niệm" });
    window.addToCart(2, 1, { personalNote: "Dòng bị giữ lại" });
    await window.MemoriaServerCart.start();
    assert.equal(mergeCalls, 1);
    assert.equal(window.getCart().length, 1, "chỉ dòng chuyển thành công mới bị xóa khỏi trình duyệt");
    assert.equal(window.getCart()[0].productId, 2);
    assert.match(document.querySelector("#cart-server-notice").textContent, /Lựa chọn không còn áp dụng/);
    assert.deepEqual(page.errors, []);
  } finally {
    page.close();
  }
});
