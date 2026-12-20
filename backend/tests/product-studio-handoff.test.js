// Kiểm thử quy tắc ảnh và bàn giao sản phẩm sang Studio/giỏ hàng, gồm SP1–SP8, khách vãng lai và combo.
const test = require("node:test");
const assert = require("node:assert/strict");

// Kịch bản "Studio handoff accepts the exact ordered photo count for SP1, SP2, SP3 and SP5": xác nhận hành vi chính, kết quả mong đợi và trường hợp lỗi/biên của luồng.
test("Studio handoff accepts the exact ordered photo count for SP1, SP2, SP3 and SP5", async () => {
  const { collectStudioFileIds } = await import("../../js/product-detail/studio-handoff.js");
  const cases = [
    [1, [301, 302, 303]],
    [2, [401, 402, 403, 404]],
    [3, [501, 502, 503, 504]],
    [5, [601]],
  ];
  for (const [productId, ids] of cases) {
    const photos = ids.map((fileId, index) => ({
      slotIndex: index + 1, fileId, state: "ready",
    })).reverse();
    assert.deepEqual(
      collectStudioFileIds({ productId, ready: true, groups: [{ photos }] }),
      ids,
    );
  }
});

// Kịch bản "Studio handoff rejects unsupported products, missing slots and unverified files": xác nhận hành vi chính, kết quả mong đợi và trường hợp lỗi/biên của luồng.
test("Studio handoff rejects unsupported products, missing slots and unverified files", async () => {
  const { collectStudioFileIds } = await import("../../js/product-detail/studio-handoff.js");
  assert.throws(() => collectStudioFileIds({
    productId: 7, ready: true, groups: [{ photos: [] }],
  }), /không chuyển sang Studio/);
  assert.throws(() => collectStudioFileIds({
    productId: 1, ready: false,
    groups: [{ photos: [1, 2, 3].map((fileId, index) => ({
      slotIndex: index + 1, fileId, state: "ready",
    })) }],
  }), /chưa đủ hoặc chưa được xác minh/);
  assert.throws(() => collectStudioFileIds({
    productId: 1, ready: true,
    groups: [{ photos: [
      { slotIndex: 1, fileId: 1, state: "ready" },
      { slotIndex: 2, fileId: null, state: "failed" },
      { slotIndex: 3, fileId: 3, state: "ready" },
    ] }],
  }), /vị trí 2 chưa được tải và xác minh/);
});

// Kịch bản "Studio handoff creates one incomplete cart line and preserves ordered file ids in same-tab storage": xác nhận hành vi chính, kết quả mong đợi và trường hợp lỗi/biên của luồng.
test("Studio handoff creates one incomplete cart line and preserves ordered file ids in same-tab storage", async () => {
  const { beginProductStudioHandoff } = await import("../../js/product-detail/studio-handoff.js");
  const stored = new Map();
  const calls = [];
  let destination = "";
  const storage = {
    setItem(key, value) { stored.set(key, String(value)); },
    getItem(key) { return stored.get(key) ?? null; },
    removeItem(key) { stored.delete(key); },
  };
  const select = { dataset: { optionLabel: "Chất liệu" }, value: "Giấy ảnh bóng" };
  const doc = {
    querySelectorAll() { return [select]; },
    querySelector(selector) {
      if (selector === "#quantity") return { value: "2" };
      if (selector === "#personal-note") return { value: "Lời nhắn" };
      return null;
    },
  };
  const location = {
    href: "https://memoria.test/product-detail.html?id=1",
    search: "?id=1",
    assign(url) { destination = url; },
  };
  const request = async (path, options = {}) => {
    calls.push([path, options]);
    if (path === "auth/me") return { data: { id: 8 } };
    if (path === "cart/items") return { data: { cart_item_id: 72 } };
    throw new Error("Unexpected API route: " + path);
  };
  const result = await beginProductStudioHandoff({
    product: { id: 1, options: [] },
    photoState: {
      productId: 1, ready: true,
      groups: [{ photos: [31, 32, 33].map((fileId, index) => ({
        slotIndex: index + 1, fileId, state: "ready",
      })) }],
    },
    documentRef: doc,
    locationRef: location,
    storage,
    request,
    optionAdapter: { optionCodes: () => ({ material: "MATERIAL_GLOSSY" }) },
  });
  assert.equal(result.cart_item_id, 72);
  assert.deepEqual(result.file_ids, [31, 32, 33]);
  assert.equal(calls[1][0], "cart/items");
  assert.deepEqual(JSON.parse(calls[1][1].body), {
    product_id: 1,
    quantity: 2,
    options: { material: "MATERIAL_GLOSSY" },
    personal_note: "Lời nhắn",
  });
  const saved = JSON.parse(storage.getItem("memoria:product-studio-handoff"));
  assert.deepEqual(saved.file_ids, [31, 32, 33]);
  assert.equal(saved.cart_item_id, 72);
  const url = new URL(destination);
  assert.equal(url.pathname, "/studio.html");
  assert.equal(url.searchParams.get("product_id"), "1");
  assert.equal(url.searchParams.get("cart_item_id"), "72");
  assert.equal(url.searchParams.get("handoff"), "product");
});

// Kịch bản "product cart context restores quantity, note and the existing option selection": xác nhận hành vi chính, kết quả mong đợi và trường hợp lỗi/biên của luồng.
test("product cart context restores quantity, note and the existing option selection", async () => {
  const { restoreProductCartContext } = await import("../../js/product-detail/cart-context.js");
  let changed = false;
  const select = {
    dataset: { optionLabel: "Chất liệu" },
    value: "Giấy ảnh bóng",
    options: [{ value: "Giấy ảnh bóng" }, { value: "Giấy mỹ thuật nhám" }],
    dispatchEvent() { changed = true; },
  };
  const values = {
    "#quantity": { value: "1" },
    "#personal-note": { value: "" },
    "#purchase-note": { replaceChildren(node) { this.textContent = node.textContent; } },
    "#detail-add-to-cart": { dataset: {} },
  };
  const doc = {
    querySelector(selector) { return values[selector] || null; },
    querySelectorAll() { return [select]; },
    createTextNode(text) { return { textContent: text }; },
  };
  const line = {
    cart_item_id: 72, product_id: 1, quantity: 3, personal_note: "Giữ nguyên",
    options: [{ option_label: "Chất liệu", value_label: "Giấy mỹ thuật nhám" }],
  };
  const result = await restoreProductCartContext({
    product: { id: 1 },
    documentRef: doc,
    locationRef: { search: "?id=1&cart_item_id=72" },
    request: async () => ({ data: { items: [line] } }),
  });
  assert.equal(result.cart_item_id, 72);
  assert.equal(values["#quantity"].value, "3");
  assert.equal(values["#personal-note"].value, "Giữ nguyên");
  assert.equal(select.value, "Giấy mỹ thuật nhám");
  assert.equal(changed, true);
  assert.equal(values["#detail-add-to-cart"].dataset.editCartItemId, "72");
  assert.equal(values["#detail-add-to-cart"].textContent, "Cập nhật giỏ hàng");
  assert.match(values["#purchase-note"].textContent, /đúng dòng trong giỏ/);
});


// Kịch bản "guest cart line is merged by its original index and reused instead of creating a duplicate": xác nhận hành vi chính, kết quả mong đợi và trường hợp lỗi/biên của luồng.
test("guest cart line is merged by its original index and reused instead of creating a duplicate", async () => {
  const { beginProductStudioHandoff } = await import("../../js/product-detail/studio-handoff.js");
  const stored = new Map();
  const guestItems = [
    { cartItemId: "guest-a", productId: 1, quantity: 1, options: { "Chất liệu": "Bóng" }, personalNote: "" },
    { cartItemId: "guest-b", productId: 1, quantity: 2, options: { "Chất liệu": "Bóng" }, personalNote: "target" },
  ];
  const removed = [];
  const guestCartApi = {
    getCart: () => guestItems.filter(item => !removed.includes(item.cartItemId)),
    updateCartItemQuantity: () => true,
    removeCartItem: id => { removed.push(id); return true; },
  };
  const calls = [];
  let destination = "";
  const storage = {
    setItem(key, value) { stored.set(key, String(value)); },
    removeItem(key) { stored.delete(key); },
    getItem(key) { return stored.get(key) ?? null; },
  };
  const doc = {
    querySelectorAll: () => [{ dataset: { optionLabel: "Chất liệu" }, value: "Bóng" }],
    querySelector: selector => selector === "#quantity" ? { value: "2" } : { value: "target" },
  };
  const request = async (path, options = {}) => {
    calls.push([path, options]);
    if (path === "auth/me") return { data: { id: 5 } };
    if (path === "cart/merge") return { data: {
      merged: [{ index: 0, cart_item_id: 10 }, { index: 1, cart_item_id: 11 }],
      skipped: [],
      cart: { items: [] },
    } };
    throw new Error("Unexpected route " + path);
  };
  const result = await beginProductStudioHandoff({
    product: { id: 1, options: [] },
    photoState: {
      productId: 1, ready: true,
      groups: [{ photos: [71, 72, 73].map((fileId, index) => ({
        slotIndex: index + 1, fileId, state: "ready",
      })) }],
    },
    documentRef: doc,
    locationRef: {
      href: "https://memoria.test/product-detail.html?id=1&guest_cart_item_id=guest-b",
      search: "?id=1&guest_cart_item_id=guest-b",
      assign: url => { destination = url; },
    },
    storage,
    request,
    optionAdapter: {
      optionCodes: () => ({ material: "GLOSSY" }),
    },
    guestCartApi,
  });
  assert.equal(result.cart_item_id, 11);
  assert.deepEqual(removed, ["guest-a", "guest-b"]);
  assert.deepEqual(calls.map(([path]) => path), ["auth/me", "cart/merge"]);
  assert.equal(JSON.parse(storage.getItem("memoria:product-studio-handoff")).cart_item_id, 11);
  assert.equal(new URL(destination).searchParams.get("cart_item_id"), "11");
});

// Kịch bản "guest cart context restores the local line without calling the server cart API": xác nhận hành vi chính, kết quả mong đợi và trường hợp lỗi/biên của luồng.
test("guest cart context restores the local line without calling the server cart API", async () => {
  const { restoreProductCartContext } = await import("../../js/product-detail/cart-context.js");
  const values = {
    "#quantity": { value: "1" },
    "#personal-note": { value: "" },
    "#purchase-note": { replaceChildren(node) { this.textContent = node.textContent; } },
  };
  const select = {
    dataset: { optionLabel: "Chất liệu" },
    value: "Bóng",
    options: [{ value: "Bóng" }, { value: "Nhám" }],
    dispatchEvent() {},
  };
  const line = {
    cartItemId: "guest-line", productId: 1, quantity: 2,
    personalNote: "Tui gửi lời thương", options: { "Chất liệu": "Nhám" },
  };
  const result = await restoreProductCartContext({
    product: { id: 1 },
    documentRef: {
      querySelector: selector => values[selector] || null,
      querySelectorAll: () => [select],
      createTextNode: text => ({ textContent: text }),
    },
    locationRef: { search: "?id=1&guest_cart_item_id=guest-line" },
    guestCartApi: { getCart: () => [line] },
    request: async () => { throw new Error("Guest context must not call server."); },
  });
  assert.equal(result.cartItemId, "guest-line");
  assert.equal(values["#quantity"].value, "2");
  assert.equal(values["#personal-note"].value, "Tui gửi lời thương");
  assert.equal(select.value, "Nhám");
});


// Kịch bản "product-page photo rules enforce SP4/SP6 counts and preserve SP8 as two groups": xác nhận hành vi chính, kết quả mong đợi và trường hợp lỗi/biên của luồng.
test("product-page photo rules enforce SP4/SP6 counts and preserve SP8 as two groups", async () => {
  const { collectPendingPhotoGroups } = await import("../../js/product-detail/studio-handoff.js");
  const make = (start, count) => Array.from({ length: count }, (_, index) => ({
    slotIndex: index + 1, fileId: start + index, state: "ready",
  }));
  assert.equal(collectPendingPhotoGroups({
    productId: 4, ready: true, groups: [{ photos: make(10, 1) }],
  })[0].file_ids.length, 1);
  assert.equal(collectPendingPhotoGroups({
    productId: 6, ready: true, groups: [{ photos: make(20, 3) }],
  })[0].file_ids.length, 3);
  assert.throws(() => collectPendingPhotoGroups({
    productId: 6, ready: true, groups: [{ photos: make(20, 4) }],
  }), /cần từ 3 đến 3 ảnh/);
  assert.throws(() => collectPendingPhotoGroups({
    productId: 4, ready: true, groups: [{ photos: make(10, 2) }],
  }), /cần từ 1 đến 1 ảnh/);
  const combo = collectPendingPhotoGroups({
    productId: 8, ready: true,
    groups: [{ layout: "strip-3", photos: make(30, 3) }, { layout: "single", photos: make(40, 1) }],
  });
  assert.deepEqual(combo.map(group => group.file_ids), [[30, 31, 32], [40]]);
});

// Kịch bản "SP8 saves two verified photo groups to one combo cart line without splitting products": xác nhận hành vi chính, kết quả mong đợi và trường hợp lỗi/biên của luồng.
test("SP8 saves two verified photo groups to one combo cart line without splitting products", async () => {
  const { saveProductPhotosToCart } = await import("../../js/product-detail/studio-handoff.js");
  const stored = new Map();
  const calls = [];
  const storage = {
    setItem(key, value) { stored.set(key, String(value)); },
    removeItem(key) { stored.delete(key); },
    getItem(key) { return stored.get(key) ?? null; },
  };
  const doc = {
    querySelectorAll: () => [],
    querySelector: selector => selector === "#quantity" ? { value: "1" } : { value: "" },
  };
  const request = async (path, options = {}) => {
    calls.push([path, options]);
    if (path === "auth/me") return { data: { id: 7 } };
    if (path === "cart/items") return { data: { cart_item_id: 88 } };
    throw new Error("Unexpected route " + path);
  };
  const result = await saveProductPhotosToCart({
    product: { id: 8, options: [] },
    photoState: {
      productId: 8, ready: true,
      groups: [
        { layout: "strip-3", photos: [81, 82, 83].map((fileId, index) => ({ slotIndex: index + 1, fileId, state: "ready" })) },
        { layout: "single", photos: [{ slotIndex: 1, fileId: 84, state: "ready" }] },
      ],
    },
    documentRef: doc,
    locationRef: { href: "https://memoria.test/product-detail.html?id=8", search: "?id=8" },
    storage,
    request,
    optionAdapter: { optionCodes: () => ({}), optionLabels: () => ({}) },
    guestCartApi: { getCart: () => [] },
  });
  assert.equal(calls.filter(([path]) => path === "cart/items").length, 1);
  assert.deepEqual(JSON.parse(calls.find(([path]) => path === "cart/items")[1].body), {
    product_id: 8, quantity: 1, options: {}, personal_note: "",
  });
  assert.equal(result.cart_item_id, 88);
  assert.equal(result.combo_components, 2);
  assert.deepEqual(result.groups.map(group => group.file_ids), [[81, 82, 83], [84]]);
  assert.equal(JSON.parse(storage.getItem("memoria:product-pending-uploads:88")).cart_item_id, 88);
});

// Kịch bản "SP7 pending photo line reserves QR behavior without creating memory before checkout": xác nhận hành vi chính, kết quả mong đợi và trường hợp lỗi/biên của luồng.
test("SP7 pending photo line reserves QR behavior without creating memory before checkout", async () => {
  const { saveProductPhotosToCart } = await import("../../js/product-detail/studio-handoff.js");
  const stored = new Map();
  const storage = {
    setItem(key, value) { stored.set(key, String(value)); },
    removeItem(key) { stored.delete(key); },
    getItem(key) { return stored.get(key) ?? null; },
  };
  const request = async path => {
    if (path === "auth/me") return { data: { id: 7 } };
    if (path === "cart/items") return { data: { cart_item_id: 77 } };
    throw new Error("Unexpected route " + path);
  };
  const result = await saveProductPhotosToCart({
    product: { id: 7, options: [] },
    photoState: {
      productId: 7, ready: true,
      groups: [{ layout: "strip-3", photos: [91, 92, 93].map((fileId, index) => ({
        slotIndex: index + 1, fileId, state: "ready",
      })) }],
    },
    documentRef: {
      querySelectorAll: () => [],
      querySelector: selector => selector === "#quantity" ? { value: "1" } : { value: "" },
    },
    locationRef: { href: "https://memoria.test/product-detail.html?id=7", search: "?id=7" },
    storage,
    request,
    optionAdapter: { optionCodes: () => ({}), optionLabels: () => ({}) },
    guestCartApi: { getCart: () => [] },
  });
  assert.equal(result.qr_fixed, true);
  assert.equal(Object.hasOwn(result, "memory_id"), false);
});


// Kịch bản "Studio handoff automatically reuses a matching browser cart line without duplicating it": xác nhận hành vi chính, kết quả mong đợi và trường hợp lỗi/biên của luồng.
test("Studio handoff automatically reuses a matching browser cart line without duplicating it", async () => {
  const { beginProductStudioHandoff } = await import("../../js/product-detail/studio-handoff.js");
  const stored = new Map();
  const guestItems = [{
    cartItemId: "guest-match", productId: 1, quantity: 1,
    options: { "Chất liệu": "Giấy ảnh bóng" }, personalNote: "Giữ nguyên",
  }];
  const removed = [];
  const calls = [];
  let destination = "";
  const request = async (path, options = {}) => {
    calls.push([path, options]);
    if (path === "auth/me") return { data: { id: 9 } };
    if (path === "cart/merge") return { data: {
      merged: [{ index: 0, cart_item_id: 91 }],
      skipped: [],
      cart: { items: [] },
    } };
    throw new Error("Unexpected route " + path);
  };
  const result = await beginProductStudioHandoff({
    product: { id: 1, options: [] },
    photoState: {
      productId: 1, ready: true,
      groups: [{ photos: [101, 102, 103].map((fileId, index) => ({
        slotIndex: index + 1, fileId, state: "ready",
      })) }],
    },
    documentRef: {
      querySelectorAll: () => [{ dataset: { optionLabel: "Chất liệu" }, value: "Giấy ảnh bóng" }],
      querySelector: selector => selector === "#quantity" ? { value: "1" } : { value: "Giữ nguyên" },
    },
    locationRef: {
      href: "https://memoria.test/product-detail.html?id=1",
      search: "?id=1",
      assign: url => { destination = url; },
    },
    storage: {
      setItem(key, value) { stored.set(key, String(value)); },
      removeItem(key) { stored.delete(key); },
      getItem(key) { return stored.get(key) ?? null; },
    },
    request,
    optionAdapter: {
      optionCodes: () => ({ material: "GLOSSY" }),
    },
    guestCartApi: {
      getCart: () => guestItems.filter(item => !removed.includes(item.cartItemId)),
      updateCartItemQuantity: () => true,
      removeCartItem: id => { removed.push(id); return true; },
    },
  });
  assert.equal(result.cart_item_id, 91);
  assert.deepEqual(calls.map(([path]) => path), ["auth/me", "cart/merge"]);
  assert.deepEqual(removed, ["guest-match"]);
  assert.equal(new URL(destination).searchParams.get("cart_item_id"), "91");
});

// Kịch bản "SP6 permits partial three-slot cart photos without losing empty positions": xác nhận hành vi chính, kết quả mong đợi và trường hợp lỗi/biên của luồng.
test("SP6 permits partial three-slot cart photos without losing empty positions", async () => {
  const { collectPendingPhotoGroups } = await import("../../js/product-detail/studio-handoff.js");
  const groups = collectPendingPhotoGroups({ productId: 6, ready: false, groups: [{ layout: "stack-3", photos: [
    { slotIndex: 1, fileId: 91, state: "ready" },
    { slotIndex: 2, fileId: null, state: "empty" },
    { slotIndex: 3, fileId: null, state: "empty" },
  ] }] });
  assert.deepEqual(groups[0].file_ids, [91, null, null]);
});
