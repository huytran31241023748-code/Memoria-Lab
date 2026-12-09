// Kiểm thử độc lập tạo/đọc đơn COD (Quyên). Dữ liệu giả trong bộ nhớ thay cho model SQL,
// KHÔNG kết nối SQL Server. Rollback thật trên SQL Server: backend/scripts/test-order-local.js.
const { test, beforeEach, afterEach, mock } = require("node:test");
const assert = require("node:assert/strict");
const atomic = require("../src/models/orders/atomic.model");
const cartModel = require("../src/models/cart/cart.model");
const cartItemModel = require("../src/models/cart/cart-item.model");
const rateModel = require("../src/models/shipping/rate.model");
const orderModel = require("../src/models/orders/order.model");
const orderItemModel = require("../src/models/orders/order-item.model");
const historyModel = require("../src/models/orders/state-history.model");
const voucherEligibility = require("../src/services/vouchers/eligibility.service");
const voucherUsage = require("../src/services/vouchers/usage.service");
const shippingTracking = require("../src/services/shipping/tracking.service");
const codPayments = require("../src/services/payments/cod.service");
const { createOrder, buildOrderCode } = require("../src/services/orders/checkout.service");
const { calculateOrderTotal } = require("../src/services/orders/pricing.service");
const { listOrders, getOrder } = require("../src/services/orders/query.service");

const TX = { name: "transaction-tao-don" };
const A = { id: 25, role: "customer" };
const B = { id: 26, role: "customer" };
const ADMIN = { id: 1, role: "admin" };

const PRODUCTS = {
  1: { name: "Photostrip 1×3 – Hàn Quốc", base_price: 89000, product_active: true, specs_json: '{"Kích thước / quy cách":"5 × 15 cm"}' },
  5: { name: "Thiệp kỷ niệm cá nhân hóa", base_price: 69000, product_active: true, specs_json: '{"Kích thước / quy cách":"A5"}' },
  8: { name: "Set quà combo Photostrip + Frame", base_price: 249000, product_active: true, specs_json: "{}" },
};
const OPTIONS = [
  { product_id: 1, option_code: "material", option_label: "Chất liệu", option_active: true, value_code: "MATERIAL_GLOSSY", value_label: "Giấy ảnh bóng", surcharge: 0, value_active: true },
  { product_id: 5, option_code: "envelope", option_label: "Phong bì", option_active: true, value_code: "CARD_ENVELOPE_KRAFT", value_label: "Thêm phong bì giấy kraft", surcharge: 5000, value_active: true },
  { product_id: 8, option_code: "gift_box", option_label: "Hộp quà", option_active: true, value_code: "COMBO_GIFTBOX_KRAFT", value_label: "Thêm hộp giấy kraft", surcharge: 20000, value_active: true },
];
const PROVINCES = {
  79: { province_code: "79", province_name: "TP. Hồ Chí Minh", zone_code: "Z1", zone_name: "TP. Hồ Chí Minh" },
  "01": { province_code: "01", province_name: "Hà Nội", zone_code: "Z3", zone_name: "Miền Trung, Tây Nguyên, miền Bắc" },
};
const RATES = {
  Z1: { zone_code: "Z1", rate_version: "v2", fee: 20000, free_threshold: 300000, surcharge: 0, approval_status: "draft" },
  Z3: { zone_code: "Z3", rate_version: "v2", fee: 40000, free_threshold: 300000, surcharge: 0, approval_status: "draft" },
};

let db;
let calls;

function cartLine(id, userId, productId, extra = {}) {
  return {
    cart_item_id: id, user_id: userId, product_id: productId, quantity: 1, options_json: "{}",
    design_id: 100 + id, version_id: 500 + id, combo_group_id: null, memory_id: null, personal_note: "",
    ...extra,
  };
}

function setup() {
  db = {
    cart: [],
    components: [],
    orders: [],
    items: [],
    itemComponents: [],
    history: [],
    outbox: [],
    nextOrder: 1203,
    nextItem: 9001,
    products: JSON.parse(JSON.stringify(PRODUCTS)),
  };
  calls = [];
  const seen = (name, tx) => calls.push({ name, tx });

  mock.method(atomic, "runAtomic", async (outer, work) => work(outer || TX));

  mock.method(cartModel, "findOwnedCart", async ({ userId, lock }, tx) => {
    seen(lock ? "lockCart" : "readCart", tx);
    return db.cart.filter((row) => row.user_id === userId).map((row) => ({
      ...row,
      product_name: db.products[row.product_id].name,
      base_price: db.products[row.product_id].base_price,
      product_active: db.products[row.product_id].product_active,
      specs_json: db.products[row.product_id].specs_json,
    }));
  });
  mock.method(cartModel, "findOwnedCartComponents", async ({ userId }) =>
    db.components.filter((k) => db.cart.some((row) => row.cart_item_id === k.cart_item_id && row.user_id === userId)));
  mock.method(cartModel, "findOptionsForCart", async () => OPTIONS);
  mock.method(cartModel, "findOwnedDesignVersion", async (data) => ({
    design_id: data.designId, version_id: data.versionId, combo_group_id: data.productId === 8 ? 301 : null,
    preview_file_id: 1, print_file_id: 2,
  }));
  mock.method(cartModel, "findOwnedMemory", async () => null);
  mock.method(cartItemModel, "deleteCartLines", async ({ userId, cartItemIds }, tx) => {
    seen("deleteCartLines", tx);
    db.cart = db.cart.filter((row) => !(row.user_id === userId && cartItemIds.includes(row.cart_item_id)));
    db.components = db.components.filter((k) => !cartItemIds.includes(k.cart_item_id));
    return cartItemIds.length;
  });

  mock.method(rateModel, "findProvinceZone", async ({ provinceCode }) => PROVINCES[provinceCode] || null);
  mock.method(rateModel, "findApplicableRate", async ({ zoneCode }) => RATES[zoneCode] || null);

  mock.method(orderModel, "insertOrder", async (data, tx) => {
    seen("insertOrder", tx);
    const row = {
      ...data, order_id: db.nextOrder++, order_code: data.temporaryCode, user_id: data.userId,
      order_status: data.orderStatus, payment_method: data.paymentMethod, payment_status: "unpaid",
      payment_due_at: data.paymentDueAt, recipient_name: data.recipientName, recipient_phone: data.recipientPhone,
      province_code: data.provinceCode, province: data.province, district: data.district, ward: data.ward,
      address_detail: data.addressDetail, subtotal: data.subtotal, voucher_code: data.voucherCode,
      discount_total: data.discountTotal, shipping_zone: data.shippingZone, rate_version: data.rateVersion,
      shipping_fee: data.shippingFee, grand_total: data.grandTotal, created_at: new Date("2026-12-09T10:00:00Z"),
    };
    db.orders.push(row);
    return { order_id: row.order_id, created_at: row.created_at };
  });
  mock.method(orderModel, "setOrderCode", async ({ orderId, orderCode }) => {
    db.orders.find((o) => o.order_id === orderId).order_code = orderCode;
  });
  mock.method(orderModel, "findOrderById", async ({ orderId }) => db.orders.find((o) => o.order_id === orderId) || null);
  mock.method(orderModel, "findOwnedOrders", async ({ userId }) => db.orders.filter((o) => o.user_id === userId));
  mock.method(orderModel, "insertConfirmationOutbox", async (data, tx) => { seen("outbox", tx); db.outbox.push(data); });

  mock.method(orderItemModel, "insertOrderItem", async (data, tx) => {
    seen("insertOrderItem", tx);
    const row = {
      order_item_id: db.nextItem++, order_id: data.orderId, product_id: data.productId,
      product_name_snapshot: data.productNameSnapshot, spec_snapshot: data.specSnapshot,
      options_snapshot: data.optionsSnapshot, unit_price: data.unitPrice, surcharge_per_unit: data.surchargePerUnit,
      quantity: data.quantity, line_total: data.lineTotal, design_id: data.designId, version_id: data.versionId,
      combo_group_id: data.comboGroupId, memory_id: data.memoryId, personal_note: data.personalNote,
      design_status: data.designStatus,
    };
    db.items.push(row);
    return { order_item_id: row.order_item_id };
  });
  mock.method(orderItemModel, "insertOrderItemComponent", async (data) => {
    db.itemComponents.push({ order_item_id: data.orderItemId, component_no: data.componentNo, design_id: data.designId,
      version_id: data.versionId, design_status: data.designStatus });
  });
  mock.method(orderItemModel, "findItemsOfOrder", async ({ orderId }) => db.items.filter((i) => i.order_id === orderId));
  mock.method(orderItemModel, "findComponentsOfOrder", async ({ orderId }) =>
    db.itemComponents.filter((k) => db.items.some((i) => i.order_item_id === k.order_item_id && i.order_id === orderId)));
  mock.method(historyModel, "insertOrderStateEvent", async (data, tx) => { seen("history", tx); db.history.push(data); });
  mock.method(historyModel, "findOrderHistory", async ({ orderId }) =>
    db.history.filter((h) => h.orderId === orderId).map((h) => ({ to_status: h.toStatus, actor_type: h.actorType, reason: h.reason })));

  mock.method(shippingTracking, "createShipment", async (tx, input) => { seen("createShipment", tx); return { orderId: input.orderId }; });
  mock.method(codPayments, "createCodCollection", async (tx, input) => { seen("createCodCollection", tx); return { orderId: input.orderId }; });
  mock.method(voucherUsage, "reserveVoucherUsage", async (tx, input) => { seen("reserveVoucher", tx); calls.push({ name: "reserveInput", input }); });
}

beforeEach(setup);
afterEach(() => mock.restoreAll());

const address = (extra = {}) => ({
  recipient_name: "Khách Thử A", recipient_phone: "0901234567", province_code: "79", ward: "Phường Bến Thành",
  address_detail: "12 Đường Số 1", payment_method: "COD", ...extra,
});
const order = (user, body) => createOrder({ user, body, transaction: TX });
async function rejectsWith(promise, status, code) {
  await assert.rejects(promise, (error) => {
    assert.equal(error.status, status, error.message);
    assert.equal(error.code, code);
    return true;
  });
}

test("tạo đơn COD: tính lại tiền ở server, ghi đơn chờ duyệt, chưa thu, xóa giỏ, có thư chờ gửi", async () => {
  db.cart.push(cartLine(1, 25, 1, { quantity: 2, options_json: '{"material":"MATERIAL_GLOSSY"}' }));
  // 89.000 × 2 = 178.000; TP.HCM Z1 phí 20.000 → 198.000
  const result = await order(A, address({ expected_total: 198000, price: 1, subtotal: 1, grand_total: 1 }));
  assert.equal(result.subtotal, 178000);
  assert.equal(result.shipping_fee, 20000);
  assert.equal(result.grand_total, 198000);
  assert.equal(result.order_status, "pending_review");
  assert.equal(result.payment_status, "unpaid");
  assert.equal(result.province, "TP. Hồ Chí Minh");
  assert.match(result.order_code, /^ML20261209-001203$/);
  assert.equal(result.items[0].design_status, "pending_review");
  assert.deepEqual(result.items[0].options.map((o) => o.value_code), ["MATERIAL_GLOSSY"]);
  assert.equal(result.history[0].to_status, "pending_review");
  assert.equal(db.cart.length, 0, "giỏ đã được xóa");
  assert.equal(db.outbox[0].eventKey, `order:${result.order_code}:confirmation`);
  const names = calls.map((c) => c.name);
  for (const step of ["lockCart", "insertOrder", "insertOrderItem", "createShipment", "createCodCollection", "history", "deleteCartLines", "outbox"]) {
    assert.ok(names.includes(step), `thiếu bước ${step}`);
  }
  assert.ok(calls.filter((c) => c.tx !== undefined).every((c) => c.tx === TX), "mọi bước chạy chung một transaction");
});

test("tiền hàng sau giảm từ 300.000đ được miễn phí giao", async () => {
  db.cart.push(cartLine(1, 25, 8, { quantity: 1, options_json: '{"gift_box":"COMBO_GIFTBOX_KRAFT"}', design_id: null, version_id: null, combo_group_id: 301 }));
  db.components.push({ cart_item_id: 1, component_no: 1, design_id: 201, version_id: 601 }, { cart_item_id: 1, component_no: 2, design_id: 202, version_id: 602 });
  db.cart.push(cartLine(2, 25, 5, { options_json: '{"envelope":"CARD_ENVELOPE_KRAFT"}' }));
  // (249.000 + 20.000) + (69.000 + 5.000) = 343.000 ≥ 300.000 → phí 0
  const result = await order(A, address({ province_code: "01", expected_total: 343000 }));
  assert.equal(result.shipping_fee, 0);
  assert.equal(result.grand_total, 343000);
  const combo = result.items.find((i) => i.product_id === 8);
  assert.equal(combo.design_status, null, "combo duyệt theo từng thành phần");
  assert.deepEqual(combo.components.map((c) => [c.component_no, c.design_status]), [[1, "pending_review"], [2, "pending_review"]]);
});

test("giỏ trống thì không tạo đơn (400 CART_EMPTY)", async () => {
  await rejectsWith(order(A, address({ expected_total: 0 })), 400, "CART_EMPTY");
  assert.equal(db.orders.length, 0);
});

test("tổng khách thấy khác tổng máy chủ (sửa giá từ trình duyệt) thì dừng, báo số mới", async () => {
  db.cart.push(cartLine(1, 25, 1, { options_json: '{"material":"MATERIAL_GLOSSY"}' }));
  await rejectsWith(order(A, address({ expected_total: 1000 })), 409, "PRICE_CHANGED");
  assert.equal(db.orders.length, 0);
  assert.equal(db.cart.length, 1, "giỏ còn nguyên");
});

test("thiếu hoặc sai thông tin nhận hàng bị từ chối trước khi đọc giỏ", async () => {
  db.cart.push(cartLine(1, 25, 1, { options_json: '{"material":"MATERIAL_GLOSSY"}' }));
  await rejectsWith(order(A, address({ recipient_phone: "123", expected_total: 109000 })), 400, "ORDER_PHONE_INVALID");
  await rejectsWith(order(A, address({ ward: "", expected_total: 109000 })), 400, "ORDER_ADDRESS_INVALID");
  await rejectsWith(order(A, address({ payment_method: "MOMO", expected_total: 109000 })), 400, "ORDER_PAYMENT_METHOD_INVALID");
  await rejectsWith(order(A, address({ delivery_note: "x".repeat(256), expected_total: 109000 })), 400, "ORDER_INPUT_TOO_LONG");
  await rejectsWith(order(A, address()), 400, "ORDER_EXPECTED_TOTAL_REQUIRED");
  await rejectsWith(order(A, address({ province_code: "99", expected_total: 109000 })), 400, "SHIPPING_PROVINCE_UNKNOWN");
  assert.equal(db.orders.length, 0);
});

test("chưa đăng nhập thì không đặt được (401)", async () => {
  await rejectsWith(createOrder({ body: { ...address({ expected_total: 0 }), user_id: 25 }, transaction: TX }), 401, "AUTH_REQUIRED");
});

test("sản phẩm ngừng bán sau khi vào giỏ thì không đặt được", async () => {
  db.cart.push(cartLine(1, 25, 1, { options_json: '{"material":"MATERIAL_GLOSSY"}' }));
  db.products[1].product_active = false;
  await rejectsWith(order(A, address({ expected_total: 109000 })), 409, "ORDER_ITEM_UNAVAILABLE");
  assert.equal(db.orders.length, 0);
});

test("lỗi giữa quá trình (bước tạo thu COD) được ném ra để rollback, không báo thành công", async () => {
  db.cart.push(cartLine(1, 25, 1, { options_json: '{"material":"MATERIAL_GLOSSY"}' }));
  codPayments.createCodCollection.mock.mockImplementation(async () => { throw new Error("giả lập lỗi SQL"); });
  await assert.rejects(order(A, address({ expected_total: 109000 })), /giả lập lỗi SQL/);
  assert.ok(!calls.some((c) => c.name === "deleteCartLines"), "chưa tới bước xóa giỏ");
});

test("mã voucher: dùng số giảm do Cường tính, giữ lượt cùng transaction", async () => {
  db.cart.push(cartLine(1, 25, 1, { quantity: 3, options_json: '{"material":"MATERIAL_GLOSSY"}' }));
  mock.method(voucherEligibility, "evaluateVoucher", async (tx, input) => {
    assert.equal(tx, TX);
    assert.equal(input.subtotal, 267000);
    return { voucherId: 1, voucherCode: "MEMORIA10", type: "percent", value: 10, discountTotal: 26700 };
  });
  // 267.000 − 26.700 = 240.300 < 300.000 → phí 20.000 → 260.300
  const result = await order(A, address({ voucher_code: "memoria10", expected_total: 260300 }));
  assert.equal(result.discount_total, 26700);
  assert.equal(result.voucher_code, "MEMORIA10");
  assert.equal(result.grand_total, 260300);
  const reserve = calls.find((c) => c.name === "reserveInput").input;
  assert.equal(reserve.paymentMethod, "COD");
  assert.equal(reserve.orderId, result.order_id);
});

test("khi voucher của Cường chưa triển khai, đơn có mã giảm giá bị dừng, không tạo đơn dở", async () => {
  db.cart.push(cartLine(1, 25, 1, { options_json: '{"material":"MATERIAL_GLOSSY"}' }));
  await rejectsWith(order(A, address({ voucher_code: "MEMORIA10", expected_total: 109000 })), 501, "NOT_IMPLEMENTED");
  assert.equal(db.orders.length, 0);
});

test("VNPay: chờ thanh toán 24 giờ, chưa vào hàng duyệt, không tạo thu COD", async () => {
  db.cart.push(cartLine(1, 25, 1, { options_json: '{"material":"MATERIAL_GLOSSY"}' }));
  const result = await order(A, address({ payment_method: "vnpay", expected_total: 109000 }));
  assert.equal(result.order_status, "awaiting_payment");
  assert.equal(result.items[0].design_status, null);
  assert.ok(result.payment_due_at instanceof Date);
  assert.ok(!calls.some((c) => c.name === "createCodCollection"));
});

test("xem trước tổng tiền dùng cùng công thức, không ghi gì", async () => {
  db.cart.push(cartLine(1, 25, 5, { quantity: 2, options_json: '{"envelope":"CARD_ENVELOPE_KRAFT"}' }));
  const quote = await calculateOrderTotal({ user: A, body: { province_code: "01" }, transaction: TX });
  assert.equal(quote.subtotal, 148000);
  assert.equal(quote.shipping_fee, 40000);
  assert.equal(quote.grand_total, 188000);
  assert.equal(db.orders.length, 0);
});

test("đọc đơn: khách chỉ thấy đơn của mình, đơn người khác báo không tìm thấy, Admin xem được", async () => {
  db.cart.push(cartLine(1, 25, 1, { options_json: '{"material":"MATERIAL_GLOSSY"}' }));
  const created = await order(A, address({ expected_total: 109000 }));
  const list = await listOrders({ user: A });
  assert.equal(list.orders.length, 1);
  assert.equal((await listOrders({ user: B })).orders.length, 0);
  const mine = await getOrder({ user: A, params: { orderId: String(created.order_id) } });
  assert.equal(mine.order_code, created.order_code);
  await rejectsWith(getOrder({ user: B, params: { orderId: String(created.order_id) } }), 404, "ORDER_NOT_FOUND");
  assert.equal((await getOrder({ user: ADMIN, params: { orderId: String(created.order_id) } })).order_id, created.order_id);
});

test("đơn giữ giá lúc đặt: đổi giá sản phẩm sau đó không làm đổi đơn", async () => {
  db.cart.push(cartLine(1, 25, 1, { options_json: '{"material":"MATERIAL_GLOSSY"}' }));
  const created = await order(A, address({ expected_total: 109000 }));
  db.products[1].base_price = 120000;
  const again = await getOrder({ user: A, params: { orderId: String(created.order_id) } });
  assert.equal(again.items[0].unit_price, 89000);
  assert.equal(again.grand_total, 109000);
});

test("mã đơn theo ngày giờ Việt Nam và order_id", () => {
  assert.equal(buildOrderCode(123, "2026-12-09T18:30:00Z"), "ML20261210-000123");
  assert.equal(buildOrderCode(7, "2026-12-09T03:00:00Z"), "ML20261209-000007");
});
