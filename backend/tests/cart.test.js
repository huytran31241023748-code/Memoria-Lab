// Kiểm thử độc lập giỏ hàng (Quyên). Dùng bộ dữ liệu giả trong bộ nhớ thay cho model SQL,
// KHÔNG kết nối SQL Server. Kiểm thử với SQL Server thật: backend/scripts/test-cart-local.js.
const { test, beforeEach, afterEach, mock } = require("node:test");
const assert = require("node:assert/strict");
const cartModel = require("../src/models/cart/cart.model");
const cartItemModel = require("../src/models/cart/cart-item.model");
const { getCart } = require("../src/services/cart/read.service");
const { addCartItem, updateCartItem, removeCartItem, mergeGuestCart, customizationHash } = require("../src/services/cart/items.service");

const TX = { name: "transaction-kiem-thu" };
const KHACH_A = { id: 25, role: "customer" };
const KHACH_B = { id: 26, role: "customer" };

const PRODUCTS = {
  1: { product_id: 1, name: "Photostrip 1×3 – Hàn Quốc", base_price: 89000, is_active: true },
  5: { product_id: 5, name: "Thiệp kỷ niệm cá nhân hóa", base_price: 69000, is_active: true },
  6: { product_id: 6, name: "Scrapbook để bàn", base_price: 149000, is_active: true },
  7: { product_id: 7, name: "Dải ảnh + QR Digital Keepsake", base_price: 119000, is_active: true },
  8: { product_id: 8, name: "Set quà combo Photostrip + Frame", base_price: 249000, is_active: true },
};
const OPTION_ROWS = [
  { product_id: 1, option_code: "material", option_label: "Chất liệu", option_active: true, value_code: "MATERIAL_GLOSSY", value_label: "Giấy ảnh bóng", surcharge: 0, value_active: true },
  { product_id: 1, option_code: "material", option_label: "Chất liệu", option_active: true, value_code: "MATERIAL_MATTE", value_label: "Giấy mỹ thuật nhám", surcharge: 0, value_active: true },
  { product_id: 5, option_code: "envelope", option_label: "Phong bì", option_active: true, value_code: "CARD_ENVELOPE_NONE", value_label: "Không thêm phong bì", surcharge: 0, value_active: true },
  { product_id: 5, option_code: "envelope", option_label: "Phong bì", option_active: true, value_code: "CARD_ENVELOPE_KRAFT", value_label: "Thêm phong bì giấy kraft", surcharge: 5000, value_active: true },
  { product_id: 8, option_code: "gift_box", option_label: "Hộp quà", option_active: true, value_code: "COMBO_GIFTBOX_NONE", value_label: "Không thêm hộp quà", surcharge: 0, value_active: true },
  { product_id: 8, option_code: "gift_box", option_label: "Hộp quà", option_active: true, value_code: "COMBO_GIFTBOX_KRAFT", value_label: "Thêm hộp giấy kraft", surcharge: 20000, value_active: true },
];
// Thiết kế giả: [design_id, version_id] → chủ, sản phẩm, nhóm combo, file.
const DESIGNS = [
  { design_id: 101, version_id: 501, user_id: 25, product_id: 1, combo_group_id: null, preview_file_id: 9001, print_file_id: 9002 },
  { design_id: 101, version_id: 502, user_id: 25, product_id: 1, combo_group_id: null, preview_file_id: 9003, print_file_id: 9004 },
  { design_id: 102, version_id: 505, user_id: 25, product_id: 5, combo_group_id: null, preview_file_id: 9005, print_file_id: 9006 },
  { design_id: 103, version_id: 506, user_id: 25, product_id: 6, combo_group_id: null, preview_file_id: 9007, print_file_id: null },
  { design_id: 104, version_id: 507, user_id: 25, product_id: 7, combo_group_id: null, preview_file_id: 9008, print_file_id: 9009 },
  { design_id: 201, version_id: 601, user_id: 25, product_id: 8, combo_group_id: 301, preview_file_id: 9010, print_file_id: 9011, component_no: 1 },
  { design_id: 202, version_id: 602, user_id: 25, product_id: 8, combo_group_id: 301, preview_file_id: 9012, print_file_id: 9013, component_no: 2 },
  { design_id: 109, version_id: 509, user_id: 26, product_id: 1, combo_group_id: null, preview_file_id: 9014, print_file_id: 9015 },
];
const COMBO_GROUPS = [{ combo_group_id: 301, user_id: 25 }];
const MEMORIES = [{ memory_id: 71, owner_user_id: 25, design_id: 104, share_status: "draft", locked_reason: null }];
const COMBO_SPECS = [
  { component_no: 1, name: "Ảnh cho Photostrip (1×3)", physical_size: "5x15cm" },
  { component_no: 2, name: "Ảnh cho khung để bàn", physical_size: "10x15cm" },
];
// Ghép dòng trả về giống model SQL: file xem trước/in (loại, trạng thái, chủ, đã xóa) và thành phần của mẫu.
// Mặc định file hợp lệ; từng ca kiểm thử ghi đè bằng các trường file/component riêng.
function designRow(d) {
  const file = (kind, id) => ({
    [`${kind}_file_id`]: id,
    [`${kind}_purpose`]: d[`${kind}_purpose`] ?? (id ? kind : null),
    [`${kind}_status`]: d[`${kind}_status`] ?? (id ? "ready" : null),
    [`${kind}_owner`]: d[`${kind}_owner`] ?? (id ? d.user_id : null),
    [`${kind}_deleted_at`]: d[`${kind}_deleted_at`] ?? null,
  });
  return {
    design_id: d.design_id, product_id: d.product_id, combo_group_id: d.combo_group_id, version_id: d.version_id,
    physical_size: d.physical_size ?? (d.component_no === 2 ? "10x15cm" : "5x15cm"),
    component_nos: d.product_id === 8 ? String(d.component_no ?? "") : null,
    ...file("preview", d.preview_file_id), ...file("print", d.print_file_id),
  };
}

// Tình trạng file của phiên bản đang gắn vào dòng giỏ/thành phần combo (giống các cột model SQL trả thêm).
function versionFiles(versionId) {
  const d = DESIGNS.find((row) => row.version_id === versionId);
  if (!d) return { version_preview_file_id: null, print_file_id: null };
  const row = designRow(d);
  return {
    version_preview_file_id: row.preview_file_id,
    print_file_id: row.print_file_id,
    preview_purpose: row.preview_purpose, preview_status: row.preview_status, preview_owner: row.preview_owner,
    preview_deleted_at: row.preview_deleted_at,
    print_purpose: row.print_purpose, print_status: row.print_status, print_owner: row.print_owner,
    print_deleted_at: row.print_deleted_at,
  };
}

let store;
let calls;

function fakeModels() {
  store = { items: [], components: [], nextId: 1001, options: OPTION_ROWS.map((row) => ({ ...row })) };
  calls = [];
  const track = (name, tx) => calls.push({ name, tx });

  mock.method(cartModel, "findProduct", async ({ productId }, tx) => { track("findProduct", tx); return PRODUCTS[productId] || null; });
  mock.method(cartModel, "findProductOptions", async ({ productId }, tx) => {
    track("findProductOptions", tx);
    return store.options.filter((row) => row.product_id === productId);
  });
  mock.method(cartModel, "findOwnedDesignVersion", async (data, tx) => {
    track("findOwnedDesignVersion", tx);
    const d = DESIGNS.find((row) => row.design_id === data.designId && row.version_id === data.versionId
      && row.user_id === data.userId && row.product_id === data.productId);
    return d ? designRow(d) : null;
  });
  mock.method(cartModel, "findProductComponents", async ({ productId }) => (productId === 8 ? COMBO_SPECS : []));
  mock.method(cartModel, "findOwnedComboGroup", async ({ userId, comboGroupId }) =>
    COMBO_GROUPS.find((g) => g.combo_group_id === comboGroupId && g.user_id === userId) || null);
  mock.method(cartModel, "findOwnedMemory", async ({ userId, memoryId }) =>
    MEMORIES.find((m) => m.memory_id === memoryId && m.owner_user_id === userId) || null);
  mock.method(cartModel, "findOwnedCart", async ({ userId }, tx) => {
    track("findOwnedCart", tx);
    return store.items.filter((i) => i.user_id === userId).map((i) => ({
      ...i,
      product_name: PRODUCTS[i.product_id].name,
      base_price: PRODUCTS[i.product_id].base_price,
      product_active: PRODUCTS[i.product_id].is_active,
      image_path: `images/products/${i.product_id}.webp`,
      ...versionFiles(i.version_id),
    }));
  });
  mock.method(cartModel, "findOwnedCartComponents", async ({ userId }) =>
    store.components
      .filter((k) => store.items.some((i) => i.cart_item_id === k.cart_item_id && i.user_id === userId))
      .map((k) => {
        const files = versionFiles(k.version_id);
        const { version_preview_file_id: previewFileId, ...rest } = files;
        return { ...k, ...rest, preview_file_id: previewFileId };
      }));
  mock.method(cartModel, "findOptionsForCart", async ({ userId }) => {
    const ids = new Set(store.items.filter((i) => i.user_id === userId).map((i) => i.product_id));
    return store.options.filter((row) => ids.has(row.product_id));
  });

  mock.method(cartItemModel, "findSameCartLine", async (data, tx) => {
    track("findSameCartLine", tx);
    return store.items.find((i) => i.user_id === data.userId && i.product_id === data.productId
      && i.customization_hash.equals(data.customizationHash)
      && (data.comboGroupId ? i.combo_group_id === data.comboGroupId
        : i.combo_group_id === null && i.design_id === (data.designId ?? null) && i.version_id === (data.versionId ?? null))) || null;
  });
  mock.method(cartItemModel, "findOwnedLine", async ({ userId, cartItemId }) =>
    store.items.find((i) => i.cart_item_id === cartItemId && i.user_id === userId) || null);
  mock.method(cartItemModel, "setLineDesign", async (data) => {
    const row = store.items.find((i) => i.cart_item_id === data.cartItemId && i.user_id === data.userId);
    if (!row) return null;
    Object.assign(row, {
      design_id: data.designId, version_id: data.versionId, combo_group_id: data.comboGroupId,
      preview_file_id: data.previewFileId, memory_id: data.memoryId,
    });
    return { cart_item_id: row.cart_item_id, quantity: row.quantity };
  });
  mock.method(cartItemModel, "deleteComponentsOfLine", async ({ cartItemId }) => {
    store.components = store.components.filter((k) => k.cart_item_id !== cartItemId);
  });
  mock.method(cartItemModel, "findComponentsOfLine", async ({ cartItemId }) =>
    store.components.filter((k) => k.cart_item_id === cartItemId));
  mock.method(cartItemModel, "insertCartItem", async (data, tx) => {
    track("insertCartItem", tx);
    const row = {
      cart_item_id: store.nextId++, user_id: data.userId, product_id: data.productId, options_json: data.optionsJson,
      customization_hash: data.customizationHash, quantity: data.quantity, design_id: data.designId ?? null,
      version_id: data.versionId ?? null, combo_group_id: data.comboGroupId ?? null, preview_file_id: data.previewFileId ?? null,
      memory_id: data.memoryId ?? null, personal_note: data.personalNote, updated_at: new Date(),
    };
    store.items.push(row);
    return { cart_item_id: row.cart_item_id, quantity: row.quantity };
  });
  mock.method(cartItemModel, "insertCartItemComponent", async (data) => {
    store.components.push({ cart_item_id: data.cartItemId, component_no: data.componentNo, design_id: data.designId, version_id: data.versionId });
  });
  mock.method(cartItemModel, "addQuantity", async ({ userId, cartItemId, add }) => {
    const row = store.items.find((i) => i.cart_item_id === cartItemId && i.user_id === userId);
    row.quantity += add;
    return { cart_item_id: row.cart_item_id, quantity: row.quantity };
  });
  mock.method(cartItemModel, "updateOwnedCartItem", async ({ userId, cartItemId, quantity, optionsJson, customizationHash, personalNote }) => {
    const row = store.items.find((i) => i.cart_item_id === cartItemId && i.user_id === userId);
    if (!row) return null;
    if (quantity !== null) row.quantity = quantity;
    if (optionsJson != null) row.options_json = optionsJson;
    if (customizationHash != null) row.customization_hash = customizationHash;
    if (personalNote != null) row.personal_note = personalNote;
    return { cart_item_id: row.cart_item_id, quantity };
  });
  mock.method(cartItemModel, "deleteOwnedCartItem", async ({ userId, cartItemId }) => {
    const before = store.items.length;
    store.items = store.items.filter((i) => !(i.cart_item_id === cartItemId && i.user_id === userId));
    if (store.items.length === before) return 0;
    store.components = store.components.filter((k) => k.cart_item_id !== cartItemId);
    return 1;
  });
}

beforeEach(fakeModels);
afterEach(() => mock.restoreAll());

const add = (user, body) => addCartItem({ user, body, transaction: TX });
const sp1 = (extra = {}) => ({ product_id: 1, quantity: 1, options: { material: "MATERIAL_GLOSSY" }, design_id: 101, version_id: 501, ...extra });
const combo = (extra = {}) => ({
  product_id: 8, quantity: 1, options: { gift_box: "COMBO_GIFTBOX_KRAFT" }, combo_group_id: 301,
  components: [{ component_no: 1, design_id: 201, version_id: 601 }, { component_no: 2, design_id: 202, version_id: 602 }],
  ...extra,
});
async function rejectsWith(promise, status, code) {
  await assert.rejects(promise, (error) => {
    assert.equal(error.status, status);
    assert.equal(error.code, code);
    return true;
  });
}

test("chưa đăng nhập thì không đọc/thêm được giỏ (401)", async () => {
  await rejectsWith(getCart({ query: { userId: 25 } }), 401, "AUTH_REQUIRED");
  await rejectsWith(addCartItem({ body: { ...sp1(), user_id: 25 }, transaction: TX }), 401, "AUTH_REQUIRED");
});

test("giỏ trống trả danh sách rỗng, tạm tính 0", async () => {
  const cart = await getCart({ user: KHACH_A, transaction: TX });
  assert.deepEqual(cart.items, []);
  assert.equal(cart.subtotal, 0);
});

test("thêm SP1 tạo dòng mới, lấy giá từ bảng sản phẩm, preview theo phiên bản", async () => {
  const result = await add(KHACH_A, { ...sp1({ quantity: 2 }), price: 1, unit_price: 1, name: "giả" });
  assert.equal(result.merged, false);
  assert.equal(result.cart.items.length, 1);
  const line = result.cart.items[0];
  assert.equal(line.unit_price, 89000);
  assert.equal(line.additional_copy_unit_price, 30000);
  assert.equal(line.line_total, 119000);
  assert.equal(line.preview_file_id, 9001);
  assert.equal(result.cart.subtotal, 119000);
  assert.ok(calls.every((c) => c.tx === TX || c.tx === undefined), "mọi truy vấn chạy trên transaction được truyền vào");
});

test("thêm lại đúng cùng sản phẩm, lựa chọn, ghi chú, thiết kế, phiên bản thì cộng số lượng", async () => {
  await add(KHACH_A, sp1({ quantity: 2 }));
  const result = await add(KHACH_A, sp1({ quantity: 3 }));
  assert.equal(result.merged, true);
  assert.equal(result.cart.items.length, 1);
  assert.equal(result.cart.items[0].quantity, 5);
});

test("cùng SP1 nhưng khác phiên bản, khác lựa chọn hoặc khác ghi chú thì tách dòng", async () => {
  await add(KHACH_A, sp1());
  await add(KHACH_A, sp1({ version_id: 502 }));
  await add(KHACH_A, sp1({ options: { material: "MATERIAL_MATTE" } }));
  const result = await add(KHACH_A, sp1({ personal_note: "In đậm tên" }));
  assert.equal(result.cart.items.length, 4);
});

test("hash lựa chọn không phụ thuộc thứ tự khóa, có phân biệt ghi chú", () => {
  const a = customizationHash({ a: "X", b: "Y" }, "");
  const b = customizationHash({ b: "Y", a: "X" }, "");
  assert.ok(a.equals(b));
  assert.equal(a.length, 32);
  assert.ok(!a.equals(customizationHash({ a: "X", b: "Y" }, "khác")));
});

test("không cộng trần 10: số lượng 25 vẫn hợp lệ", async () => {
  const result = await add(KHACH_A, sp1({ quantity: 25 }));
  assert.equal(result.cart.items[0].quantity, 25);
});

test("số lượng 0, âm, thập phân hoặc chữ bị từ chối", async () => {
  for (const quantity of [0, -1, 1.5, "abc"]) {
    await rejectsWith(add(KHACH_A, sp1({ quantity })), 400, "CART_QUANTITY_INVALID");
  }
});

test("phụ thu phong bì kraft SP5 cộng 5.000đ mỗi thiệp", async () => {
  const result = await add(KHACH_A, { product_id: 5, quantity: 2, options: { envelope: "CARD_ENVELOPE_KRAFT" }, design_id: 102, version_id: 505 });
  const line = result.cart.items[0];
  assert.equal(line.unit_price, 69000);
  assert.equal(line.surcharge_per_unit, 5000);
  assert.equal(line.line_total, 109000);
});

test("thiếu lựa chọn bắt buộc hoặc lựa chọn không có trong bảng sản phẩm bị từ chối", async () => {
  await rejectsWith(add(KHACH_A, sp1({ options: {} })), 400, "CART_OPTION_REQUIRED");
  await rejectsWith(add(KHACH_A, sp1({ options: { material: "VANG_24K" } })), 400, "CART_OPTION_INVALID");
  await rejectsWith(add(KHACH_A, sp1({ options: { material: "MATERIAL_GLOSSY", envelope: "CARD_ENVELOPE_KRAFT" } })), 400, "CART_OPTION_INVALID");
});

test("thiết kế của người khác hoặc sai sản phẩm không thêm được", async () => {
  await rejectsWith(add(KHACH_A, sp1({ design_id: 109, version_id: 509 })), 404, "CART_DESIGN_NOT_FOUND");
  await rejectsWith(add(KHACH_A, sp1({ design_id: 102, version_id: 505 })), 404, "CART_DESIGN_NOT_FOUND");
  assert.equal(store.items.length, 0);
});

test("thiết kế chưa có file in vẫn vào giỏ nhưng ở trạng thái Hoàn thiện, không được chọn thanh toán", async () => {
  const result = await add(KHACH_A, { product_id: 6, quantity: 1, design_id: 103, version_id: 506 });
  const line = result.cart.items[0];
  assert.equal(line.status, "not_finalized");
  assert.equal(line.action, "Hoàn thiện");
  assert.equal(line.checkout_eligible, false);
  assert.equal(result.cart.eligible_count, 0);
  assert.equal(result.cart.has_unready_items, true);
});

test("thêm giỏ chưa có ảnh (không gửi thiết kế): dòng 'Chưa có ảnh', nút Thêm ảnh, không được chọn thanh toán", async () => {
  const result = await add(KHACH_A, { product_id: 1, quantity: 1, options: { material: "MATERIAL_GLOSSY" } });
  const line = result.cart.items[0];
  assert.equal(line.design_id, null);
  assert.equal(line.status, "no_photos");
  assert.equal(line.action, "Thêm ảnh");
  assert.equal(line.checkout_eligible, false);
  const again = await add(KHACH_A, { product_id: 1, quantity: 2, options: { material: "MATERIAL_GLOSSY" } });
  assert.equal(again.merged, true, "hai lần thêm cùng sản phẩm chưa ảnh, cùng lựa chọn thì cộng số lượng");
  assert.equal(again.cart.items[0].quantity, 3);
  await rejectsWith(add(KHACH_A, { product_id: 1, quantity: 1, options: { material: "MATERIAL_GLOSSY" }, design_id: 101 }), 400, "CART_DESIGN_REQUIRED");
});

test("dòng đã hoàn thiện có trạng thái 'Đã hoàn thiện', được chọn thanh toán", async () => {
  const result = await add(KHACH_A, sp1());
  const line = result.cart.items[0];
  assert.equal(line.status, "ready");
  assert.equal(line.action, "Chỉnh sửa");
  assert.equal(line.checkout_eligible, true);
  assert.equal(result.cart.eligible_count, 1);
});

test("combo SP8 là một dòng giữ đủ 2 thiết kế, hộp quà +20.000đ", async () => {
  const result = await add(KHACH_A, combo());
  assert.equal(result.cart.items.length, 1);
  const line = result.cart.items[0];
  assert.equal(line.line_total, 269000);
  assert.deepEqual(line.components.map((c) => [c.component_no, c.design_id, c.version_id]), [[1, 201, 601], [2, 202, 602]]);
});

test("combo mới có 1 thành phần vào giỏ ở trạng thái Bổ sung ảnh; hai thành phần trùng thiết kế bị từ chối", async () => {
  const partial = await add(KHACH_A, combo({ components: [{ component_no: 1, design_id: 201, version_id: 601 }] }));
  assert.equal(partial.cart.items[0].status, "missing_photos");
  assert.equal(partial.cart.items[0].action, "Bổ sung ảnh");
  assert.equal(partial.cart.items[0].checkout_eligible, false);
  await rejectsWith(add(KHACH_A, combo({ components: [
    { component_no: 1, design_id: 201, version_id: 601 }, { component_no: 2, design_id: 201, version_id: 601 },
  ] })), 400, "CART_COMBO_INCOMPLETE");
  const empty = await add(KHACH_B, { product_id: 8, quantity: 1, options: { gift_box: "COMBO_GIFTBOX_NONE" } });
  assert.equal(empty.cart.items[0].status, "no_photos", "combo chưa có ảnh vẫn thêm được");
});

test("combo đã có trong giỏ với phiên bản khác thì báo cập nhật, không tự đổi", async () => {
  await add(KHACH_A, combo());
  DESIGNS.push({ design_id: 202, version_id: 603, user_id: 25, product_id: 8, combo_group_id: 301, preview_file_id: 9020, print_file_id: 9021, component_no: 2 });
  try {
    await rejectsWith(add(KHACH_A, combo({ components: [
      { component_no: 1, design_id: 201, version_id: 601 }, { component_no: 2, design_id: 202, version_id: 603 },
    ] })), 409, "CART_COMBO_ALREADY_IN_CART");
  } finally {
    DESIGNS.pop();
  }
});

test("SP7 không cần trang kỷ niệm ở giỏ (QR cấp khi tạo đơn); nếu gửi thì phải đúng thiết kế", async () => {
  const body = { product_id: 7, quantity: 1, design_id: 104, version_id: 507 };
  const result = await add(KHACH_A, body);
  assert.equal(result.cart.items[0].memory_id, null);
  assert.equal(result.cart.items[0].checkout_eligible, true);
  MEMORIES.push({ memory_id: 72, owner_user_id: 25, design_id: 999, share_status: "draft", locked_reason: null });
  try {
    await rejectsWith(add(KHACH_A, { ...body, memory_id: 72 }), 404, "CART_MEMORY_NOT_FOUND");
  } finally {
    MEMORIES.pop();
  }
  await rejectsWith(add(KHACH_A, sp1({ memory_id: 71 })), 400, "CART_MEMORY_INVALID");
});

test("đổi số lượng dòng của mình; dòng của người khác báo không tìm thấy", async () => {
  const { cart_item_id: itemId } = await add(KHACH_A, sp1());
  const result = await updateCartItem({ user: KHACH_A, params: { itemId: String(itemId) }, body: { quantity: 4 }, transaction: TX });
  assert.equal(result.cart.items[0].quantity, 4);
  await rejectsWith(updateCartItem({ user: KHACH_B, params: { itemId: String(itemId) }, body: { quantity: 9 }, transaction: TX }), 404, "CART_ITEM_NOT_FOUND");
  await rejectsWith(updateCartItem({ user: KHACH_A, params: { itemId: String(itemId) }, body: { quantity: 0 }, transaction: TX }), 400, "CART_QUANTITY_INVALID");
  assert.equal(store.items[0].quantity, 4);
});

test("xóa dòng của mình, xóa luôn thành phần combo; người khác không xóa được", async () => {
  const { cart_item_id: itemId } = await add(KHACH_A, combo());
  await rejectsWith(removeCartItem({ user: KHACH_B, params: { itemId: String(itemId) }, transaction: TX }), 404, "CART_ITEM_NOT_FOUND");
  const result = await removeCartItem({ user: KHACH_A, params: { itemId: String(itemId) }, transaction: TX });
  assert.equal(result.removed, true);
  assert.deepEqual(result.cart.items, []);
  assert.equal(store.components.length, 0);
});

test("lựa chọn bị tắt sau khi đã vào giỏ thì dòng báo không còn áp dụng, không tính vào tạm tính", async () => {
  await add(KHACH_A, sp1());
  await add(KHACH_A, { product_id: 5, quantity: 1, options: { envelope: "CARD_ENVELOPE_KRAFT" }, design_id: 102, version_id: 505 });
  store.options.find((row) => row.value_code === "CARD_ENVELOPE_KRAFT").value_active = false;
  const cart = await getCart({ user: KHACH_A, transaction: TX });
  const card = cart.items.find((item) => item.product_id === 5);
  assert.equal(card.available, false);
  assert.equal(cart.subtotal, 89000);
  assert.equal(cart.has_unavailable_items, true);
});

test("khách B không thấy giỏ của khách A", async () => {
  await add(KHACH_A, sp1());
  const cart = await getCart({ user: KHACH_B, query: { userId: 25 }, transaction: TX });
  assert.deepEqual(cart.items, []);
});

test("file đang xử lý thì dòng 'Đang tải/xử lý'; file lỗi, sai loại, sai chủ hoặc đã xóa thì 'Kiểm tra lại'; đều không được chọn thanh toán", async () => {
  const cases = [
    [{ print_status: "pending" }, "processing"],
    [{ print_status: "failed" }, "invalid"],
    [{ preview_purpose: "source" }, "invalid"],
    [{ print_purpose: "preview" }, "invalid"],
    [{ print_owner: 26 }, "invalid"],
    [{ preview_deleted_at: new Date() }, "invalid"],
  ];
  const original = DESIGNS[0];
  try {
    for (const [override, status] of cases) {
      store.items = [];
      DESIGNS[0] = { ...original, ...override };
      const result = await add(KHACH_A, sp1());
      assert.equal(result.cart.items[0].status, status, JSON.stringify(override));
      assert.equal(result.cart.items[0].checkout_eligible, false);
    }
  } finally {
    DESIGNS[0] = original;
  }
});

test("Cập nhật vào giỏ: gắn thiết kế cho dòng chưa có ảnh, không tạo dòng mới; dòng người khác báo không tìm thấy", async () => {
  const { cart_item_id: itemId } = await add(KHACH_A, { product_id: 1, quantity: 2, options: { material: "MATERIAL_GLOSSY" } });
  const update = (user, body) => updateCartItem({ user, params: { itemId: String(itemId) }, body, transaction: TX });
  await rejectsWith(update(KHACH_B, { design_id: 101, version_id: 501 }), 404, "CART_ITEM_NOT_FOUND");
  await rejectsWith(update(KHACH_A, { design_id: 102, version_id: 505 }), 404, "CART_DESIGN_NOT_FOUND");
  const result = await update(KHACH_A, { design_id: 101, version_id: 501 });
  assert.equal(result.cart.items.length, 1);
  assert.equal(result.cart.items[0].design_id, 101);
  assert.equal(result.cart.items[0].quantity, 2, "giữ số lượng");
  assert.equal(result.cart.items[0].status, "ready");
  const next = await update(KHACH_A, { design_id: 101, version_id: 502, quantity: 3 });
  assert.equal(next.cart.items[0].version_id, 502);
  assert.equal(next.cart.items[0].quantity, 3);
});

test("Cập nhật vào giỏ: thiết kế đã nằm ở dòng khác thì báo, không tự gộp hay xóa", async () => {
  await add(KHACH_A, sp1());
  const { cart_item_id: itemId } = await add(KHACH_A, { product_id: 1, quantity: 1, options: { material: "MATERIAL_GLOSSY" } });
  await rejectsWith(updateCartItem({ user: KHACH_A, params: { itemId: String(itemId) }, body: { design_id: 101, version_id: 501 }, transaction: TX }), 409, "CART_LINE_DUPLICATE");
  assert.equal(store.items.length, 2);
});

test("đổi tùy chọn trên dòng giỏ đang có thiết kế và tính lại phụ thu", async () => {
  const { cart_item_id: itemId } = await add(KHACH_A, {
    product_id: 5, quantity: 2, options: { envelope: "CARD_ENVELOPE_NONE" }, design_id: 102, version_id: 505,
  });
  const result = await updateCartItem({
    user: KHACH_A, params: { itemId: String(itemId) }, transaction: TX,
    body: { options: { envelope: "CARD_ENVELOPE_KRAFT" }, personal_note: "Tặng mẹ" },
  });
  assert.equal(result.cart.items.length, 1);
  const [line] = result.cart.items;
  assert.equal(line.cart_item_id, itemId);
  assert.equal(line.design_id, 102);
  assert.equal(line.version_id, 505);
  assert.equal(line.quantity, 2);
  assert.equal(line.surcharge_per_unit, 5000);
  assert.equal(line.line_total, 109000);
  assert.equal(line.personal_note, "Tặng mẹ");
});

test("dòng không có tùy chọn mở đúng bước Thêm ảnh còn dòng thiếu lựa chọn thật được chặn", async () => {
  await add(KHACH_A, { product_id: 7, quantity: 1 });
  const { cart_item_id: itemId } = await add(KHACH_A, sp1());
  store.items.find(row => row.cart_item_id === itemId).options_json = "{}";
  const cart = await getCart({ user: KHACH_A, transaction: TX });
  const noOptions = cart.items.find(row => row.product_id === 7);
  assert.equal(noOptions.action, "Thêm ảnh");
  assert.equal(noOptions.has_product_options, false);
  const missing = cart.items.find(row => row.cart_item_id === itemId);
  assert.equal(missing.action, "Cập nhật tùy chọn");
  assert.equal(missing.checkout_eligible, false);
});

test("combo: cập nhật đủ 2 thành phần cho dòng đang thiếu thì thành 'Đã hoàn thiện'", async () => {
  const { cart_item_id: itemId } = await add(KHACH_A, combo({ components: [{ component_no: 1, design_id: 201, version_id: 601 }] }));
  const result = await updateCartItem({ user: KHACH_A, params: { itemId: String(itemId) }, body: {
    combo_group_id: 301,
    components: [{ component_no: 1, design_id: 201, version_id: 601 }, { component_no: 2, design_id: 202, version_id: 602 }],
  }, transaction: TX });
  assert.equal(result.cart.items[0].status, "ready");
  assert.equal(store.components.filter((k) => k.cart_item_id === itemId).length, 2);
});

test("chuyển giỏ trình duyệt vào tài khoản sau đăng nhập: nhận nhãn lựa chọn, cộng dòng trùng, báo dòng không chuyển được", async () => {
  await add(KHACH_A, { product_id: 1, quantity: 1, options: { material: "MATERIAL_GLOSSY" } });
  PRODUCTS[6].is_active = false;
  try {
    const result = await mergeGuestCart({ user: KHACH_A, transaction: TX, body: { items: [
      { product_id: 1, quantity: 2, options: { "Chất liệu": "Giấy ảnh bóng" } },
      { product_id: 5, quantity: 1, options: { envelope: "CARD_ENVELOPE_KRAFT" }, personal_note: "Tặng mẹ" },
      { product_id: 5, quantity: 1, options: { "Phong bì": "Phong bì vàng 24K" } },
      { product_id: 6, quantity: 1 },
      { product_id: "abc" },
    ] } });
    assert.equal(result.merged.length, 2);
    assert.equal(result.merged[0].merged, true);
    assert.deepEqual(result.skipped.map((row) => [row.index, row.code]), [
      [2, "CART_OPTION_INVALID"], [3, "CART_PRODUCT_INACTIVE"], [4, "CART_PRODUCT_INVALID"],
    ]);
    const sp1Line = result.cart.items.find((item) => item.product_id === 1);
    assert.equal(sp1Line.quantity, 3);
    assert.ok(result.cart.items.every((item) => item.status === "no_photos"));
  } finally {
    PRODUCTS[6].is_active = true;
  }
  await rejectsWith(mergeGuestCart({ body: { items: [{ product_id: 1 }] }, transaction: TX }), 401, "AUTH_REQUIRED");
});

test("combo SP8 sai thành phần bị từ chối: hai photostrip, hai khung, đảo thành phần, sai khổ, khác nhóm", async () => {
  const extra = [
    { design_id: 203, version_id: 604, user_id: 25, product_id: 8, combo_group_id: 301, preview_file_id: 9030, print_file_id: 9031, component_no: 1 },
    { design_id: 204, version_id: 605, user_id: 25, product_id: 8, combo_group_id: 301, preview_file_id: 9032, print_file_id: 9033, component_no: 2 },
    { design_id: 205, version_id: 606, user_id: 25, product_id: 8, combo_group_id: 301, preview_file_id: 9034, print_file_id: 9035, component_no: 2, physical_size: "5x15cm" },
    { design_id: 206, version_id: 607, user_id: 25, product_id: 8, combo_group_id: 302, preview_file_id: 9036, print_file_id: 9037, component_no: 2 },
  ];
  DESIGNS.push(...extra);
  COMBO_GROUPS.push({ combo_group_id: 302, user_id: 25 });
  const parts = (one, two) => ({ components: [{ component_no: 1, ...one }, { component_no: 2, ...two }] });
  try {
    await rejectsWith(add(KHACH_A, combo(parts({ design_id: 201, version_id: 601 }, { design_id: 203, version_id: 604 }))), 400, "CART_COMBO_COMPONENT_MISMATCH");
    await rejectsWith(add(KHACH_A, combo(parts({ design_id: 202, version_id: 602 }, { design_id: 204, version_id: 605 }))), 400, "CART_COMBO_COMPONENT_MISMATCH");
    await rejectsWith(add(KHACH_A, combo(parts({ design_id: 202, version_id: 602 }, { design_id: 201, version_id: 601 }))), 400, "CART_COMBO_COMPONENT_MISMATCH");
    await rejectsWith(add(KHACH_A, combo(parts({ design_id: 201, version_id: 601 }, { design_id: 205, version_id: 606 }))), 400, "CART_COMBO_COMPONENT_MISMATCH");
    await rejectsWith(add(KHACH_A, combo(parts({ design_id: 201, version_id: 601 }, { design_id: 206, version_id: 607 }))), 404, "CART_DESIGN_NOT_FOUND");
    assert.equal(store.items.length, 0);
    const ok = await add(KHACH_A, combo());
    assert.equal(ok.cart.items.length, 1, "combo đúng vẫn thêm được");
  } finally {
    DESIGNS.splice(DESIGNS.length - extra.length, extra.length);
    COMBO_GROUPS.pop();
  }
});
