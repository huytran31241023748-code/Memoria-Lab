// Quyên 14/12: kiểm thử các lỗi tìm thấy trong lượt nghiệm thu V6 (giỏ, checkout, trang kết quả).
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM, VirtualConsole } = require("jsdom");
const validator = require("../src/validators/cart/items.validator");
const root = path.resolve(__dirname, "../..");

const LINE = {
  cart_item_id: 1001, product_id: 1, product_name: "Photostrip 1×3", image_path: "images/a.webp", options: [],
  quantity: 99, unit_price: 89000, surcharge_per_unit: 0, line_total: 8811000, components: [], personal_note: "",
  available: true, checkout_eligible: true, status: "ready",
};
const cartOf = (items) => ({ items, total_quantity: items.reduce((s, i) => s + i.quantity, 0), subtotal: 0, currency: "VND" });
const reply = (status, body) => Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(body) });

async function openCart(fetchImpl, setup = () => {}) {
  const errors = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on("jsdomError", (error) => errors.push(error));
  const dom = new JSDOM(fs.readFileSync(path.join(root, "cart.html"), "utf8"), {
    url: "https://memoria.test/cart.html", runScripts: "outside-only", virtualConsole,
  });
  const { window } = dom;
  window.fetch = (url, options = {}) => fetchImpl(url, options);
  setup(window);
  const ready = new Promise((resolve) => window.document.addEventListener("DOMContentLoaded", resolve, { once: true }));
  for (const script of window.document.querySelectorAll("script[src]:not([type=module])")) {
    window.eval(fs.readFileSync(path.join(root, script.getAttribute("src").split("?")[0]), "utf8"));
  }
  await ready;
  await new Promise((resolve) => setTimeout(resolve, 30));
  return { window, document: window.document, errors };
}

test("BUG-03: server nhận tối đa 99 sản phẩm mỗi dòng giỏ", () => {
  const user = { id: 5, role: "customer" };
  assert.equal(validator.MAX_LINE_QUANTITY, 99);
  assert.throws(() => validator.updateCartItem({ user, params: { itemId: "1" }, body: { quantity: 100 } }),
    (error) => error.code === "CART_QUANTITY_TOO_LARGE");
  assert.equal(validator.updateCartItem({ user, params: { itemId: "1" }, body: { quantity: 99 } }).quantity, 99);
});

test("BUG-03: giỏ khóa nút + ở 99 và không gửi số lượng lớn hơn 99", async () => {
  const patches = [];
  const page = await openCart((url, options = {}) => {
    if (options.method === "PATCH") patches.push(options.body);
    return reply(200, { success: true, data: cartOf([LINE]) });
  });
  try {
    const plus = page.document.querySelector('[data-server-action="increase"]');
    assert.ok(plus.disabled, "đủ 99 thì khóa nút +");
    const input = page.document.querySelector("input.qty-input");
    assert.equal(input.getAttribute("inputmode"), "numeric");
    assert.equal(input.value, "99");
    input.value = "999";
    input.dispatchEvent(new page.window.Event("change", { bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 10));
    assert.deepEqual(patches, [], "không gửi 999 lên server");
    const field = page.document.querySelector("input.qty-input");
    assert.equal(field.value, "99");
    assert.equal(field.getAttribute("aria-invalid"), "true");
    const error = field.closest(".cart-row__qty").querySelector(".cart-row__qty-error");
    assert.equal(field.getAttribute("aria-describedby"), error.id);
    assert.match(error.textContent, /tối đa 99/);
  } finally {
    page.window.close();
  }
});

test("BUG-03: giỏ trên trình duyệt cũng không nhận quá 99", async () => {
  const page = await openCart(() => reply(401, { success: false, error: { code: "AUTH_REQUIRED" } }));
  try {
    assert.equal(page.window.addToCart(1, 100), false);
    assert.ok(page.window.addToCart(1, 99));
    assert.equal(page.window.addToCart(1, 1), false, "cộng dồn vượt 99 bị từ chối");
  } finally {
    page.window.close();
  }
});

test("BUG-02: dòng kẹt trên thiết bị hiện ra, bị chặn thanh toán và xóa được", async () => {
  const product = (id) => ({ ...LINE, cart_item_id: 2000 + id, product_id: id, quantity: 1 });
  const page = await openCart((url) => {
    if (url === "/api/cart/merge") {
      return reply(200, { success: true, data: { cart: cartOf([product(3)]), merged: [], skipped: [{ index: 0, code: "CART_OPTION_REQUIRED", message: "Vui lòng chọn Chất liệu." }] } });
    }
    return reply(200, { success: true, data: cartOf([product(3)]) });
  });
  try {
    const { document, window } = page;
    assert.ok(window.addToCart(1, 1), "có dòng giỏ trên thiết bị");
    const localId = window.getCart()[0].cartItemId;
    await window.MemoriaServerCart.start();
    assert.ok(!document.querySelector("#cart-server-notice")?.textContent, "không còn dòng thông báo vàng");
    const rowOf = (id) => [...document.querySelectorAll("li[data-server-item-id]")].find((li) => li.dataset.serverItemId === id) || null;
    const leftover = rowOf(`local:${localId}`);
    assert.ok(leftover, "dòng thiếu lựa chọn hiện trong giỏ");
    assert.match(leftover.textContent, /Vui lòng chọn Chất liệu/);
    assert.ok(leftover.querySelector("[data-select-item]").disabled, "không cho chọn thanh toán");
    assert.equal(document.querySelector("#header-cart-count").textContent, "2", "icon đếm đúng số dòng đang thấy");

    window.HTMLDialogElement = undefined;
    window.confirm = () => true;
    leftover.querySelector('[data-server-action="remove"]').click();
    await new Promise((resolve) => setTimeout(resolve, 10));
    assert.equal(window.getCart().length, 0, "xóa khỏi giỏ trên thiết bị");
    assert.equal(rowOf(`local:${localId}`), null);
    assert.equal(document.querySelector("#header-cart-count").textContent, "1");
  } finally {
    page.window.close();
  }
});

test("BUG-01, BUG-06: checkout có ô xác nhận gắn mã; menu có Sáng tạo ở checkout và trang kết quả", () => {
  for (const file of ["checkout.html", "order-result.html"]) {
    const doc = new JSDOM(fs.readFileSync(path.join(root, file), "utf8")).window.document;
    assert.ok(doc.querySelector('.site-nav a[href="studio-select.html"]'), `${file} có mục Sáng tạo trên menu`);
  }
  const doc = new JSDOM(fs.readFileSync(path.join(root, "checkout.html"), "utf8")).window.document;
  assert.ok(doc.querySelector("#checkout-review[type=checkbox]"));
  assert.ok(doc.querySelector("#checkout-review-hint[hidden]"));
  const page = fs.readFileSync(path.join(root, "js/checkout/page.js"), "utf8");
  assert.match(page, /review\?\.checked === false/, "nút đặt hàng khóa khi chưa đánh dấu");
  assert.match(page, /Không kết nối được máy chủ/, "lỗi mạng báo bằng tiếng Việt");
});

test("ChatGPT lỗi 1-2: tab khác thêm hàng thì tab giỏ đọc lại giỏ tài khoản, không vẽ đè bằng giỏ trình duyệt", async () => {
  const LINE2 = { ...LINE, cart_item_id: 1002, product_id: 2, product_name: "Photostrip Vintage", quantity: 1 };
  let cartNow = cartOf([LINE, LINE2]);
  const page = await openCart((url) => {
    if (url === "/api/cart/merge") return reply(200, { success: true, data: { cart: cartNow, merged: [{ index: 0 }], skipped: [] } });
    return reply(200, { success: true, data: cartNow });
  });
  try {
    const { window, document } = page;
    const LINE3 = { ...LINE, cart_item_id: 1003, product_name: "Photostrip giấy nhám", quantity: 1 };
    cartNow = cartOf([LINE, LINE2, LINE3]);
    // Tab khác ghi giỏ trình duyệt và trình duyệt bắn sự kiện storage cho tab này.
    window.dispatchEvent(new window.StorageEvent("storage", { key: "memoria_cart" }));
    await new Promise((resolve) => setTimeout(resolve, 30));
    const names = [...document.querySelectorAll("li[data-server-item-id] .cart-row__name")].map((node) => node.textContent);
    assert.deepEqual(names, ["Photostrip 1×3", "Photostrip Vintage", "Photostrip giấy nhám"]);
    assert.equal(document.querySelectorAll(".cart-row__done").length, 3, "dòng đã hoàn thiện vẫn giữ trạng thái");
  } finally {
    page.window.close();
  }
});

test("ChatGPT lỗi 4: quay lại giỏ từ trang thanh toán giữ đúng các dòng đã chọn", async () => {
  const LINE2 = { ...LINE, cart_item_id: 1002, product_id: 2, product_name: "Photostrip Vintage", quantity: 1 };
  const page = await openCart(() => reply(200, { success: true, data: cartOf([LINE, LINE2]) }),
    (window) => window.sessionStorage.setItem("memoria_checkout_selection", JSON.stringify([1002])));
  try {
    const boxes = [...page.document.querySelectorAll("li[data-server-item-id] [data-select-item]")];
    assert.deepEqual(boxes.map((box) => box.checked), [false, true]);
  } finally {
    page.window.close();
  }
});

test("Gợi ý mua kèm: mọi sản phẩm đều Thêm vào giỏ; sản phẩm có lựa chọn tự chọn giá trị không thêm tiền", async () => {
  const page = await openCart(() => reply(401, { success: false, error: { code: "AUTH_REQUIRED" } }));
  try {
    const { window, document } = page;
    const withOptions = window.products.filter((item) => Array.isArray(item.options) && item.options.length);
    const first = window.products.find((item) => !withOptions.includes(item)) || window.products[0];
    assert.ok(window.addToCart(first.id, 1, { options: {} }) || window.addToCart(first.id, 1));
    await new Promise((resolve) => setTimeout(resolve, 10));
    assert.equal(document.querySelectorAll("#cart-suggest a.cart-suggest__add").length, 0, "không còn nút Chọn tùy chọn");
    const button = [...document.querySelectorAll("#cart-suggest [data-suggest-add]")]
      .find((node) => withOptions.some((item) => String(item.id) === node.dataset.suggestAdd));
    assert.ok(button, "có sản phẩm có lựa chọn trong gợi ý");
    const product = withOptions.find((item) => String(item.id) === button.dataset.suggestAdd);
    button.click();
    await new Promise((resolve) => setTimeout(resolve, 10));
    const line = window.getCart().find((item) => String(item.productId) === String(product.id));
    assert.ok(line, "đã thêm vào giỏ");
    for (const [label, value] of Object.entries(line.options)) {
      const option = product.options.find((item) => item.optionLabel === label && item.label === value);
      const groupHasFree = product.options.some((item) => item.optionLabel === label && Number(item.surcharge) === 0);
      assert.ok(option, "giá trị thuộc đúng sản phẩm");
      if (groupHasFree) assert.equal(Number(option.surcharge), 0, `${label}: chọn giá trị không thêm tiền`);
    }
    assert.equal(Object.keys(line.options).length, new Set(product.options.map((item) => item.optionLabel)).size, "đủ mọi nhóm lựa chọn");
  } finally {
    page.window.close();
  }
});

test("Thêm ảnh ở giỏ: SP1/2/3/5 mở Studio đúng dòng, SP4/6/7/8 mở upload cố định", async () => {
  const line = (id, productId) => ({ ...LINE, cart_item_id: id, product_id: productId, quantity: 1, checkout_eligible: false,
    status: "no_photos", action: "Thêm ảnh", design_id: null });
  const page = await openCart(() => reply(200, { success: true, data: cartOf([line(11, 1), line(12, 4)]) }));
  try {
    const links = [...page.document.querySelectorAll(".cart-row__action")].map((node) => node.getAttribute("href"));
    assert.equal(links[0], "studio.html?product_id=1&source=cart&cart_item_id=11");
    assert.equal(links[1], "studio.html?product_id=4&source=upload&layout=fixed&cart_item_id=12");
    assert.equal(page.document.querySelector("#header-cart-count").textContent, "2", "icon đếm 2 dòng");
  } finally {
    page.window.close();
  }
});


test("Bổ sung ảnh tải dở: SP1/2/3/5 về trang sản phẩm đúng dòng và giữ dữ liệu ảnh", async () => {
  for (const productId of [1, 2, 3, 5]) {
    const id = 700 + productId;
    const pending = { cart_item_id: id, product_id: productId, groups: [{ file_ids: productId === 5 ? [71] : productId === 1 ? [71, null, null] : [71, null, null, null] }] };
    const line = { ...LINE, cart_item_id: id, product_id: productId, quantity: 1,
      checkout_eligible: false, status: "no_photos", action: "Thêm ảnh", design_id: null };
    const key = `memoria:product-pending-uploads:${id}`;
    const page = await openCart(() => reply(200, { success: true, data: cartOf([line]) }),
      window => window.sessionStorage.setItem(key, JSON.stringify(pending)));
    try {
      assert.equal(page.document.querySelector(".cart-row__action").getAttribute("href"),
        `product-detail.html?id=${productId}&cart_item_id=${id}`);
      assert.deepEqual(JSON.parse(page.window.sessionStorage.getItem(key)), pending);
      assert.ok(page.document.querySelector("[data-select-item]").disabled);
    } finally { page.window.close(); }
  }
});

test("Dòng đã có thiết kế vẫn mở Studio dù phiên còn ảnh tải dở", async () => {
  const line = { ...LINE, cart_item_id: 72, product_id: 1, design_id: 90, version_id: 91, action: "Chỉnh sửa" };
  const page = await openCart(() => reply(200, { success: true, data: cartOf([line]) }),
    window => window.sessionStorage.setItem("memoria:product-pending-uploads:72", JSON.stringify({
      cart_item_id: 72, product_id: 1, groups: [{ file_ids: [71, null, null] }],
    })));
  try {
    assert.equal(page.document.querySelector(".cart-row__action").getAttribute("href"),
      "studio.html?product_id=1&source=cart&cart_item_id=72");
  } finally { page.window.close(); }
});


test("Từ giỏ mở thẳng upload cố định SP4/6/7/8, giữ dòng và ngữ cảnh tùy chỉnh", async () => {
  for (const productId of [4, 6, 7, 8]) {
    const id = 800 + productId;
    const line = { ...LINE, cart_item_id: id, product_id: productId, quantity: 3,
      checkout_eligible: false, status: "no_photos", action: "Thêm ảnh", design_id: null,
      personal_note: "Giữ ghi chú", options: [{ option_label: "Chất liệu", value_label: "Giấy mờ" }] };
    const page = await openCart(() => reply(200, { success: true, data: cartOf([line]) }));
    try {
      const link = page.document.querySelector(".cart-row__action");
      assert.equal(link.getAttribute("href"), `studio.html?product_id=${productId}&source=upload&layout=fixed&cart_item_id=${id}`);
      // Không điều hướng thật trong JSDOM; vẫn cho handler bàn giao chạy trước.
      page.document.addEventListener("click", e => e.preventDefault());
      link.click();
      const entry = JSON.parse(page.window.sessionStorage.getItem("memoria:customization-entry"));
      assert.equal(entry.cart_item_id, String(id));
      assert.equal(entry.product_id, productId);
      assert.equal(entry.quantity, 3);
      assert.equal(entry.personal_note, "Giữ ghi chú");
      assert.deepEqual(entry.options, { "Chất liệu": "Giấy mờ" });
      assert.equal(page.window.sessionStorage.getItem("memoria_studio_preview_quantity"), "3");
    } finally { page.window.close(); }
  }
});


test("Upload cố định khôi phục ảnh tải dở đúng ô, kể cả hai thành phần SP8", async () => {
  const { restoreCartPendingPhotos } = await import("../../js/studio/persistence.js");
  for (const [productId, groups, expected] of [
    [4, [[71]], [[1, 71]]], [6, [[null, 72, null]], [[2, 72]]],
    [7, [[71, null, 73]], [[1, 71], [3, 73]]], [8, [[null, 72, null], [74]], [[2, 72], [4, 74]]],
  ]) {
    const photos = [];
    const storage = { getItem: () => JSON.stringify({ cart_item_id: 72, product_id: productId,
      groups: groups.map(file_ids => ({ file_ids })) }) };
    assert.equal(await restoreCartPendingPhotos({ storage, cartItemId: 72, productId,
      canvas: { setImage: async (...args) => photos.push(args) } }), true);
    assert.deepEqual(photos, expected);
    assert.equal(await restoreCartPendingPhotos({ storage, cartItemId: 73, productId,
      canvas: { setImage: () => assert.fail("Không được nhận ảnh từ dòng khác") } }), false);
  }
});


test("Giỏ khách mở upload cố định theo mã dòng local, không tạo dòng server trước khi thêm ảnh", async () => {
  const mutations = [];
  const page = await openCart((url, options) => {
    if (options.method && options.method !== "GET") mutations.push(url);
    return reply(401, { success: false, error: { code: "AUTH_REQUIRED" } });
  });
  try {
    assert.ok(page.window.addToCart(4, 2, { personalNote: "Ghi chú khách" }));
    const id = page.window.getCart()[0].cartItemId;
    const link = page.document.querySelector(".cart-row__action");
    const destination = new URL(link.href);
    assert.equal(destination.pathname, "/studio.html");
    assert.equal(destination.searchParams.get("layout"), "fixed");
    assert.equal(destination.searchParams.get("guest_cart_item_id"), id);
    assert.equal(destination.searchParams.has("cart_item_id"), false);
    page.document.addEventListener("click", e => e.preventDefault());
    link.click();
    const entry = JSON.parse(page.window.sessionStorage.getItem("memoria:customization-entry"));
    assert.equal(entry.guest_cart_item_id, id);
    assert.equal(entry.cart_item_id, null);
    assert.equal(entry.quantity, 2);
    assert.deepEqual(mutations, []);
  } finally { page.window.close(); }
});
