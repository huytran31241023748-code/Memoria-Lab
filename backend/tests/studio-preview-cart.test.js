// Kiểm tra preview và giỏ giữ thiết kế đã lưu, cho phép thêm lại dòng hàng và tính đúng lựa chọn, số lượng, tổng tiền.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM } = require("jsdom");

const root = path.resolve(__dirname, "../..");
const previewKey = "memoria_studio_preview_state";

test("Studio keeps the design and asks before adding it again when the cart line was removed", async (t) => {
  const dom = new JSDOM(fs.readFileSync(path.join(root, "studio-preview.html"), "utf8"), {
    url: "https://memoria.test/studio-preview.html?product_id=1&source=cart&cart_item_id=90",
  });
  t.after(() => dom.window.close());
  const { document, sessionStorage } = dom.window;
  await new Promise(resolve => document.addEventListener("DOMContentLoaded", resolve, { once: true }));
  const globals = { window: dom.window, document, sessionStorage };
  for (const [key, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, configurable: true });
    t.after(() => previous ? Object.defineProperty(globalThis, key, previous) : delete globalThis[key]);
  }
  document.querySelector("#cart-success-modal").showModal = function () { this.open = true; };
  window.MemoriaProductApi = {
    detail: async () => ({
      id: 1, name: "Photostrip 1×3 – Hàn Quốc", price: 89000, additionalCopyUnitPrice: 30000,
      photoUploadGroups: [{ count: 3, layout: "strip-3" }],
      options: [{ group: "material", optionLabel: "Chất liệu", code: "MATTE", label: "Giấy mỹ thuật nhám", surcharge: 0 }],
    }),
    printLineTotal: (price, copyPrice, quantity) => price + copyPrice * (quantity - 1),
  };
  sessionStorage.setItem(previewKey, JSON.stringify({
    productId: 1, cartItemId: 90, templateId: 1, quantity: 5,
    config: { source_images: [{ slot_index: 1, file_id: 10 }, { slot_index: 2, file_id: null }, { slot_index: 3, file_id: null }] },
    query: { source: "cart", cart_item_id: "90" },
  }));
  sessionStorage.setItem("memoria:customization-entry", JSON.stringify({
    product_id: 1, cart_item_id: "90", guest_cart_item_id: null,
    options: { "Chất liệu": "Giấy mỹ thuật nhám" }, personal_note: "In tặng bạn",
  }));

  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, request) => {
    calls.push({ url, method: request.method, body: JSON.parse(request.body) });
    if (url === "/api/designs") return Response.json({ success: true, data: { design_id: 31, version_id: 32 } });
    if (url === "/api/cart/items/90") return Response.json({ error: { code: "CART_ITEM_NOT_FOUND" } }, { status: 404 });
    if (url === "/api/cart/items") return Response.json({ success: true, data: { cart_item_id: 91 } });
    throw new Error(`Unexpected request ${url}`);
  });
  await import("../../js/pages/studio-preview.js");

  const button = document.querySelector("#add-to-cart-button");
  const checked = document.querySelector("#preview-confirm-checkbox");
  checked.checked = true;
  checked.dispatchEvent(new dom.window.Event("change"));
  assert.equal(button.textContent, "Cập nhật vào giỏ");
  button.click();
  await new Promise(resolve => setImmediate(resolve));

  assert.equal(button.textContent, "Thêm lại vào giỏ");
  assert.match(document.querySelector("#preview-validation").textContent, /Dòng cũ không còn trong giỏ/);
  assert.deepEqual(calls.map(call => call.method), ["POST", "PATCH"]);
  assert.deepEqual(JSON.parse(sessionStorage.getItem(previewKey)).cartRecoveryDesign, { design_id: 31, version_id: 32 });
  assert.match(document.querySelector("#preview-price").textContent, /209\.000/);

  button.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(calls.map(call => call.method), ["POST", "PATCH", "POST"]);
  assert.deepEqual(calls.at(-1).body, {
    product_id: 1, design_id: 31, version_id: 32, quantity: 5, options: { material: "MATTE" }, personal_note: "In tặng bạn",
  });
  assert.equal(document.querySelector("#cart-success-modal").open, true);
  assert.equal(document.querySelector("#cart-success-title").textContent, "Đã thêm vào giỏ hàng");
  assert.equal(sessionStorage.getItem(previewKey), null);
});
