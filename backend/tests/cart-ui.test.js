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
    assert.equal(document.querySelector("#header-cart-count").textContent, "1", "icon giỏ đếm số dòng");
    assert.equal(document.querySelector(".cart-summary__checkout").getAttribute("href"), "checkout.html");
    assert.equal(document.querySelector(".cart-item__note b"), null, "ghi chú được escape");
    assert.deepEqual(page.errors, []);
  } finally {
    page.close();
  }
});

test("thêm ảnh từ giỏ giữ số bản in và mở đúng dòng Studio", async (t) => {
  const cart = structuredClone(SERVER_CART);
  Object.assign(cart.items[0], {
    quantity: 10, line_total: 890000, checkout_eligible: false, action: "Thêm ảnh", status: "missing_photos",
  });
  cart.items.push({
    ...cart.items[0], cart_item_id: 1002, product_id: 7, product_name: "Dải ảnh QR",
    quantity: 2, line_total: 238000,
  });
  const page = await openCart(() => reply(200, { success: true, data: cart }));
  t.after(page.close);
  const storage = page.window.sessionStorage;
  for (const [id, productId, quantity] of [[1001, 1, "10"], [1002, 7, "2"]]) {
    const link = page.document.querySelector(`li[data-server-item-id="${id}"] .cart-row__action`);
    const target = new URL(link.href);
    assert.equal(target.pathname, "/studio.html");
    assert.equal(target.searchParams.get("product_id"), String(productId));
    assert.equal(target.searchParams.get("cart_item_id"), String(id));
    link.addEventListener("click", event => event.preventDefault(), { once: true });
    link.click();
    assert.equal(storage.getItem("memoria_studio_preview_quantity"), quantity);
    assert.equal(JSON.parse(storage.getItem("memoria:customization-entry")).cart_item_id, String(id));
  }
  assert.match(page.document.querySelector(".cart-row__copy-note").textContent, /cùng một thiết kế cho 10 bản in/);
  assert.ok(page.calls.every(call => call.method === "GET"), "mở Studio chưa sửa giỏ hàng");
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
    assert.equal(document.querySelector("#header-cart-count").textContent, "1", "icon giỏ đếm số dòng, không theo số lượng");
    document.querySelector('[data-server-action="remove"]').click();
    await new Promise((resolve) => setTimeout(resolve, 20));
    assert.equal(page.calls.at(-1).method, "DELETE");
    assert.equal(document.querySelector("#cart-empty").hidden, false);
    assert.equal(page.window.sessionStorage.getItem("memoria_checkout_selection"), "[]");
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
    assert.ok(!document.querySelector("#cart-server-notice:not([hidden])"), "không còn dòng nhắc đăng nhập phía trên");
    assert.match(document.querySelector(".cart-summary__checkout").getAttribute("href"), /^login\.html\?next=/);
    assert.ok(document.querySelector(".cart-row--guest"), "giỏ khách vẽ cùng kiểu với giỏ tài khoản");
    assert.equal(document.querySelectorAll("input[data-select-item]:checked").length, 0);
    assert.ok(document.querySelector("input[data-select-item]").disabled);
    assert.ok(document.querySelector("input[data-select-all]").disabled);
    assert.equal(document.querySelector(".cart-summary__checkout").getAttribute("aria-disabled"), "true", "khách chưa thanh toán được");
    assert.match(document.querySelector("#cart-checkout-reason").textContent, /Đăng nhập để thêm ảnh, thanh toán và áp dụng mã giảm giá/);
    assert.deepEqual(page.errors, []);
  } finally {
    page.close();
  }
});

test("trang thanh toán: kiểm tra thông tin nhận hàng giống server", async () => {
  const { selectCheckoutAddress } = await import(pathToFileURL(path.join(root, "js/checkout/address.js")).href);
  const bad = selectCheckoutAddress({ recipient_phone: "123" });
  assert.deepEqual(Object.keys(bad.errors).sort(), ["address_detail", "province_code", "recipient_name", "recipient_phone", "ward_code"]);
  const good = selectCheckoutAddress({
    recipient_name: " Khách Thử ", recipient_phone: "0901 234 567", province_code: "79", ward_code: "26743", address_detail: "12 Đường A",
  });
  assert.deepEqual(good.errors, {});
  assert.equal(good.body.recipient_phone, "0901234567");
  assert.equal(good.body.recipient_name, "Khách Thử");
  assert.equal(good.body.ward_code, "26743");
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

test("GĐ5: Chọn tất cả chỉ tính Photostrip đã hoàn thiện, giữ Combo thiếu ảnh trong giỏ", async () => {
  const cart = structuredClone(SERVER_CART);
  Object.assign(cart.items[0], { quantity: 1, line_total: 89000 });
  cart.items.push({
    cart_item_id: 1002, product_id: 8, product_name: "Set quà combo Photostrip + Frame", options: [], quantity: 1,
    unit_price: 249000, surcharge_per_unit: 0, line_total: 249000, components: [{ component_no: 1 }],
    available: true, checkout_eligible: false, status: "missing_photos", action: "Bổ sung ảnh",
  });
  cart.subtotal = 338000;
  const page = await openCart(() => reply(200, { success: true, data: cart }));
  try {
    const { window, document } = page;
    const all = () => document.querySelector("input[data-select-all]");
    const checkout = () => document.querySelector(".cart-summary__checkout");
    const checkSelection = () => {
      const boxes = document.querySelectorAll("input[data-select-item]");
      assert.equal(boxes.length, 2);
      assert.ok(boxes[0].checked && !boxes[0].disabled);
      assert.ok(!boxes[1].checked && boxes[1].disabled);
      assert.ok(all().checked && !all().indeterminate && !all().disabled);
      assert.equal(document.querySelector(".cart-table-head__product").textContent, "Chọn tất cả (1)");
      assert.match(document.querySelector("#summary-total-price").textContent, /^89\.000/);
      assert.equal(checkout().getAttribute("aria-disabled"), null);
      assert.equal(document.querySelector("#cart-checkout-reason"), null);
      assert.equal(window.sessionStorage.getItem("memoria_checkout_selection"), "[1001]");
    };
    checkSelection();
    assert.equal(document.querySelector("#cart-count-pill"), null, "giỏ gọn: không còn nhãn số dòng");
    assert.equal(document.querySelector(".checkout-steps"), null, "giỏ gọn: không còn thanh bước");
    all().click();
    assert.equal(document.querySelectorAll("input[data-select-item]:checked").length, 0);
    assert.match(document.querySelector("#summary-total-price").textContent, /^0/);
    assert.equal(window.sessionStorage.getItem("memoria_checkout_selection"), "[]");
    assert.equal(checkout().getAttribute("aria-disabled"), "true");
    const reason = document.querySelector("#cart-checkout-reason");
    assert.equal(reason.textContent, "Chọn sản phẩm ✓ Đã hoàn thiện để tiến hành thanh toán");
    assert.equal(reason.querySelector(".cart-row__done").textContent, "✓ Đã hoàn thiện");
    const click = new window.MouseEvent("click", { bubbles: true, cancelable: true });
    checkout().dispatchEvent(click);
    assert.equal(click.defaultPrevented, true, "không chuyển sang thanh toán khi chưa chọn sản phẩm");
    assert.equal(document.querySelector('#cart-toasts [role="alert"]').textContent,
      "Chọn sản phẩm Đã hoàn thiện để tiến hành thanh toán");
    all().click();
    document.querySelector('[data-select-item="1002"]').click();
    checkSelection();
    const action = document.querySelector('[data-server-item-id="1002"] .cart-row__action');
    assert.equal(action.textContent, "Bổ sung ảnh");
    assert.match(action.getAttribute("href"), /cart_item_id=1002/);
    assert.deepEqual(page.errors, []);
  } finally {
    page.close();
  }
});

test("GĐ5: không có dòng hợp lệ thì khóa Chọn tất cả và Thanh toán", async () => {
  const cart = structuredClone(SERVER_CART);
  Object.assign(cart.items[0], { status: "not_finalized", checkout_eligible: false, action: "Hoàn thiện" });
  const page = await openCart(() => reply(200, { success: true, data: cart }));
  try {
    const { document, window } = page;
    const all = document.querySelector("input[data-select-all]");
    assert.ok(all.disabled && !all.checked && !all.indeterminate);
    assert.equal(document.querySelector(".cart-table-head__product").textContent, "Chọn tất cả (0)");
    assert.ok(document.querySelector("input[data-select-item]").disabled);
    all.click();
    assert.equal(document.querySelector("input[data-select-item]").checked, false);
    assert.equal(document.querySelector(".cart-summary__checkout").getAttribute("aria-disabled"), "true");
    assert.match(document.querySelector("#summary-total-price").textContent, /^0/);
    assert.equal(window.sessionStorage.getItem("memoria_checkout_selection"), "[]");
    assert.deepEqual(page.errors, []);
  } finally {
    page.close();
  }
});

test("GĐ5: giữ lựa chọn từng dòng và loại dòng không còn hợp lệ khi tải lại giỏ", async () => {
  const cart = structuredClone(SERVER_CART);
  cart.items.push({ ...cart.items[0], cart_item_id: 1002, quantity: 1, line_total: 89000 });
  cart.total_quantity = 3;
  cart.subtotal = 267000;
  const page = await openCart(() => reply(200, { success: true, data: cart }));
  try {
    const { document, window } = page;
    document.querySelector('[data-select-item="1001"]').click();
    assert.ok(document.querySelector("input[data-select-all]").indeterminate);
    assert.equal(window.sessionStorage.getItem("memoria_checkout_selection"), "[1002]");
    assert.match(document.querySelector("#summary-total-price").textContent, /^89\.000/);
    Object.assign(cart.items[1], { status: "processing", checkout_eligible: false });
    await window.MemoriaServerCart.start();
    assert.ok(document.querySelector('[data-select-item="1002"]').disabled);
    assert.equal(document.querySelector('[data-select-item="1001"]').checked, false);
    assert.equal(window.sessionStorage.getItem("memoria_checkout_selection"), "[]");
    document.querySelector("input[data-select-all]").click();
    assert.equal(window.sessionStorage.getItem("memoria_checkout_selection"), "[1001]");
    assert.match(document.querySelector("#summary-total-price").textContent, /^178\.000/);
    assert.deepEqual(page.errors, []);
  } finally {
    page.close();
  }
});

test("GĐ3: sau đăng nhập chuyển giỏ trình duyệt vào tài khoản và báo dòng không chuyển được", async () => {
  const errors = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on("jsdomError", (error) => errors.push(error));
  const dom = new JSDOM(fs.readFileSync(path.join(root, "cart.html"), "utf8"), {
    url: "https://memoria.test/cart.html", runScripts: "outside-only", virtualConsole,
  });
  const { window } = dom;
  window.localStorage.setItem("memoria_cart", JSON.stringify([
    { productId: 1, name: "Photostrip", quantity: 2, options: { "Chất liệu": "Giấy ảnh bóng" }, personalNote: "" },
    { productId: 2, name: "Hết hàng", quantity: 1, options: {} },
  ]));
  const calls = [];
  window.fetch = (url, options = {}) => {
    calls.push({ url, method: options.method || "GET", body: options.body });
    if (url === "/api/cart/merge") {
      return reply(200, { success: true, data: { cart: SERVER_CART, merged: [{ index: 0 }], skipped: [{ index: 1, message: "Sản phẩm không còn bán" }] } });
    }
    return reply(200, { success: true, data: { ...SERVER_CART, items: [] } });
  };
  const ready = new Promise((resolve) => window.document.addEventListener("DOMContentLoaded", resolve, { once: true }));
  for (const script of window.document.querySelectorAll("script[src]:not([type=module])")) {
    window.eval(fs.readFileSync(path.join(root, script.getAttribute("src").split("?")[0]), "utf8"));
  }
  await ready;
  await new Promise((resolve) => setTimeout(resolve, 30));
  try {
    const merge = calls.find((call) => call.url === "/api/cart/merge");
    assert.ok(merge, "có gọi API chuyển giỏ");
    assert.equal(JSON.parse(merge.body).items.length, 2);
    const kept = JSON.parse(window.localStorage.getItem("memoria_cart") || "[]");
    assert.deepEqual(kept.map((item) => item.productId), [2], "dòng không chuyển được vẫn giữ trên thiết bị");
    assert.match(window.document.querySelector("#cart-server-notice").textContent, /1 sản phẩm chưa chuyển được vào giỏ/);
    // Dòng không chuyển được vẫn hiện trong giỏ (bị chặn thanh toán, có nút Xóa) thay vì bị giấu.
    assert.equal(window.document.querySelectorAll("li[data-server-item-id]").length, 2);
    const leftover = window.document.querySelector('li[data-server-item-id^="local:"]');
    assert.match(leftover.querySelector(".cart-row__status").textContent, /không còn bán/i);
    assert.ok(leftover.querySelector("[data-select-item]").disabled, "dòng còn trên thiết bị không được chọn thanh toán");
    assert.deepEqual(errors, []);
  } finally {
    window.close();
  }
});

test('chọn thanh toán dòng hoàn thiện, giữ dòng lỗi và tổng theo ô chọn', async () => {
  const cart = structuredClone(SERVER_CART);
  cart.items[0].checkout_eligible = true; cart.items[0].status = 'ready';
  cart.items.push({ ...cart.items[0], cart_item_id: 1002, checkout_eligible: false, available: false, status:'unavailable', unavailable_reason:'Ngừng bán' });
  cart.has_unavailable_items = true;
  const page = await openCart(() => reply(200,{success:true,data:cart}));
  try {
    const choices = page.document.querySelectorAll('[data-select-item]');
    assert.equal(choices.length,2);
    assert.match(page.document.querySelector('[data-server-item-id="1002"] .cart-row__status').textContent,/Ngừng bán/);
    assert.ok(choices[1].disabled && !choices[1].checked, 'dòng ngừng bán không được chọn');
    choices[1].click();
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
    // Lỗi do lựa chọn: không hiện dòng thông báo vàng nữa, dòng hiện ngay trong giỏ với lý do và nút Đổi lựa chọn.
    assert.ok(!document.querySelector("#cart-server-notice")?.textContent);
    const leftover = document.querySelector('li[data-server-item-id^="local:"]');
    assert.ok(leftover, "dòng bị từ chối hiện trong giỏ");
    assert.match(leftover.querySelector(".cart-row__status").textContent, /Lựa chọn không còn áp dụng/);
    assert.match(leftover.querySelector(".cart-row__action").textContent, /Cập nhật sản phẩm/);
    assert.match(leftover.querySelector(".cart-row__action").getAttribute("href"), /guest_cart_item_id=/);
    assert.deepEqual(page.errors, []);
  } finally {
    page.close();
  }
});

test("GĐ5: mã giảm giá trong giỏ — áp dụng, báo thiếu tiền, bỏ mã; gợi ý mua kèm dẫn sang trang sản phẩm", async () => {
  const previews = [];
  const page = await openCart((url, options = {}) => {
    if (url === "/api/cart/voucher-preview") {
      const body = JSON.parse(options.body);
      previews.push(body);
      if (body.voucher_code === "MEMORIA20K") {
        return reply(200, { success: true, data: { voucher_code: "MEMORIA20K", valid: false, reason_code: "VOUCHER_MIN_ORDER_NOT_MET", message: "Tiền hàng chưa đạt mức tối thiểu để dùng voucher.", missing_amount: 22000, subtotal: 228000 } });
      }
      return reply(200, { success: true, data: { voucher_code: "MEMORIA10", valid: true, subtotal: 228000, discount_total: 22800, total_after_discount: 205200 } });
    }
    return reply(200, { success: true, data: SERVER_CART });
  });
  try {
    const { window, document } = page;
    const apply = async (code) => {
      document.querySelector("#cart-voucher-input").value = code;
      document.querySelector("[data-voucher-form]").dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true }));
      await new Promise((resolve) => setTimeout(resolve, 20));
    };
    await apply("memoria20k");
    assert.equal(previews[0].voucher_code, "MEMORIA20K");
    const checked = [...document.querySelectorAll("input[data-select-item]:checked")].map((box) => Number(box.dataset.selectItem));
    assert.deepEqual(previews[0].cart_item_ids, checked, "gửi đúng các dòng đang chọn");
    assert.deepEqual(Object.keys(previews[0]).sort(), ["cart_item_ids", "voucher_code"], "không gửi số tiền từ trình duyệt");
    assert.match(document.querySelector("#cart-voucher-error").textContent, /Mua thêm 22\.000/);
    await apply("MEMORIA10");
    assert.match(document.querySelector(".cart-summary__row--discount").textContent, /MEMORIA10.*22\.800/s);
    assert.equal(window.sessionStorage.getItem("memoria_checkout_voucher"), "MEMORIA10");
    document.querySelector("[data-voucher-remove]").click();
    assert.equal(document.querySelector(".cart-summary__row--discount"), null);
    assert.equal(window.sessionStorage.getItem("memoria_checkout_voucher"), null);
    const suggest = [...document.querySelectorAll(".cart-suggest__item a")].map((a) => a.getAttribute("href"));
    assert.ok(suggest.length > 0 && suggest.every((href) => /^product-detail\.html\?id=\d+$/.test(href)), "gợi ý chỉ dẫn sang trang sản phẩm");
    assert.deepEqual(page.errors, []);
  } finally {
    page.close();
  }
});
