// Kiểm thử độc lập tạo/đọc đơn VNPay (Quyên; nhóm đã bỏ COD). Dữ liệu giả trong bộ nhớ thay cho model SQL,
// KHÔNG kết nối SQL Server. Rollback thật trên SQL Server: backend/scripts/test-order-local.js.
const { test, beforeEach, afterEach, mock } = require("node:test");
const assert = require("node:assert/strict");
const { AppError } = require("../src/utils/app-error");
const atomic = require("../src/models/orders/atomic.model");
const accounts = require("../src/models/auth/account.model");
const cartModel = require("../src/models/cart/cart.model");
const cartItemModel = require("../src/models/cart/cart-item.model");
const rateModel = require("../src/models/shipping/rate.model");
const wardModel = require("../src/models/shipping/ward.model");
const orderModel = require("../src/models/orders/order.model");
const orderItemModel = require("../src/models/orders/order-item.model");
const historyModel = require("../src/models/orders/state-history.model");
const memoryModel = require("../src/models/memories/memory.model");
const voucherEligibility = require("../src/services/vouchers/eligibility.service");
const voucherUsage = require("../src/services/vouchers/usage.service");
const shippingTracking = require("../src/services/shipping/tracking.service");
const { previewCartVoucher } = require("../src/services/cart/voucher-preview.service");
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
  Z1: { zone_code: "Z1", rate_version: "v2", fee: 20000, free_threshold: 300000, surcharge: 0, approval_status: "approved" },
  Z3: { zone_code: "Z3", rate_version: "v2", fee: 40000, free_threshold: 300000, surcharge: 0, approval_status: "approved" },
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
    memories: [],
    history: [],
    outbox: [],
    nextOrder: 1203,
    nextItem: 9001,
    products: JSON.parse(JSON.stringify(PRODUCTS)),
    rates: JSON.parse(JSON.stringify(RATES)),
    printStatus: "ready",
    designSizes: {},
  };
  calls = [];
  const seen = (name, tx) => calls.push({ name, tx });

  mock.method(atomic, "runAtomic", async (outer, work) => work(outer || TX));
  mock.method(accounts, "lockActiveCustomer", async (_, tx) => seen("lockCustomer", tx));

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
    physical_size: db.designSizes[data.designId] ?? (data.designId === 202 ? "10x15cm" : "5x15cm"),
    component_nos: data.productId === 8 ? (data.designId === 202 ? "2" : "1") : null,
    preview_file_id: 1, preview_purpose: "preview", preview_status: "ready", preview_owner: data.userId, preview_deleted_at: null,
    print_file_id: 2, print_purpose: "print", print_status: db.printStatus, print_owner: data.userId, print_deleted_at: null,
  }));
  mock.method(cartModel, "findProductComponents", async () => [
    { component_no: 1, name: "Ảnh cho Photostrip (1×3)", physical_size: "5x15cm" },
    { component_no: 2, name: "Ảnh cho khung để bàn", physical_size: "10x15cm" },
  ]);
  mock.method(cartModel, "findOwnedMemory", async () => null);
  mock.method(cartItemModel, "deleteCartLines", async ({ userId, cartItemIds }, tx) => {
    seen("deleteCartLines", tx);
    db.cart = db.cart.filter((row) => !(row.user_id === userId && cartItemIds.includes(row.cart_item_id)));
    db.components = db.components.filter((k) => !cartItemIds.includes(k.cart_item_id));
    return cartItemIds.length;
  });

  mock.method(rateModel, "findProvinceZone", async ({ provinceCode }) => PROVINCES[provinceCode] || null);
  mock.method(rateModel, "findApplicableRate", async ({ zoneCode, approvedOnly = false }) => {
    const rate = db.rates[zoneCode] || null;
    if (rate && approvedOnly && rate.approval_status !== "approved") return null;
    return rate;
  });

  mock.method(orderModel, "insertOrder", async (data, tx) => {
    seen("insertOrder", tx);
    const row = {
      ...data, order_id: db.nextOrder++, order_code: data.temporaryCode, user_id: data.userId,
      order_status: data.orderStatus, payment_method: data.paymentMethod, payment_status: "unpaid",
      payment_due_at: data.paymentDueAt, recipient_name: data.recipientName, recipient_phone: data.recipientPhone,
      province_code: data.provinceCode, province: data.province, district: data.district, ward: data.ward, ward_code: data.wardCode,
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
      additional_copy_unit_price: data.additionalCopyUnitPrice,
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
  mock.method(memoryModel, "insertMemory", async (data, tx) => {
    seen("insertMemory", tx);
    db.memories.push(data);
    return db.memories.length + 70;
  });

  mock.method(shippingTracking, "createShipment", async (tx, input) => { seen("createShipment", tx); return { orderId: input.orderId }; });
  mock.method(voucherUsage, "reserveVoucherUsage", async (tx, input) => { seen("reserveVoucher", tx); calls.push({ name: "reserveInput", input }); });
}

beforeEach(setup);
afterEach(() => mock.restoreAll());

// Mặc định chọn thanh toán mọi dòng đang có của khách A (giỏ trống → một mã không tồn tại để vẫn báo CART_EMPTY).
const allLinesOfA = () => {
  const ids = db.cart.filter((row) => row.user_id === 25).map((row) => row.cart_item_id);
  return ids.length ? ids : [999999];
};
const address = (extra = {}) => ({
  recipient_name: "Khách Thử A", recipient_phone: "0901234567", province_code: "79", ward: "Phường Bến Thành",
  address_detail: "12 Đường Số 1", payment_method: "VNPAY", cart_item_ids: allLinesOfA(), ...extra,
});
const order = (user, body) => createOrder({ user, body, transaction: TX });

test("checkout dừng trước khi khóa giỏ nếu khách đã mất quyền đặt đơn", async () => {
  accounts.lockActiveCustomer.mock.mockImplementation(async () => {
    throw new AppError(401, "AUTH_REQUIRED", "Vui lòng đăng nhập lại.");
  });
  await assert.rejects(order(A, address({ expected_total: 0 })), { code: "AUTH_REQUIRED" });
  assert.equal(calls.length, 0);
});
async function rejectsWith(promise, status, code) {
  await assert.rejects(promise, (error) => {
    assert.equal(error.status, status, error.message);
    assert.equal(error.code, code);
    return true;
  });
}

test("tạo đơn VNPay: tính lại tiền ở server, chờ thanh toán 24 giờ, không có bước duyệt, xóa dòng đã đặt, có thư chờ gửi", async () => {
  db.cart.push(cartLine(1, 25, 1, { quantity: 2, options_json: '{"material":"MATERIAL_GLOSSY"}' }));
  // 89.000 + 30.000 = 119.000; TP.HCM Z1 phí 20.000 → 139.000
  const result = await order(A, address({ expected_total: 139000, price: 1, subtotal: 1, grand_total: 1 }));
  assert.equal(result.subtotal, 119000);
  assert.equal(result.shipping_fee, 20000);
  assert.equal(result.grand_total, 139000);
  assert.equal(result.order_status, "awaiting_payment");
  assert.equal(result.payment_status, "unpaid");
  assert.ok(result.payment_due_at instanceof Date);
  assert.equal(result.province, "TP. Hồ Chí Minh");
  assert.match(result.order_code, /^ML20261209-001203$/);
  assert.equal(result.items[0].design_status, null);
  assert.equal(result.items[0].additional_copy_unit_price, 30000);
  assert.deepEqual(result.items[0].options.map((o) => o.value_code), ["MATERIAL_GLOSSY"]);
  assert.equal(result.history[0].to_status, "awaiting_payment");
  assert.equal(db.cart.length, 0, "giỏ đã được xóa");
  assert.equal(db.outbox[0].eventKey, `order:${result.order_code}:confirmation`);
  const names = calls.map((c) => c.name);
  for (const step of ["lockCart", "insertOrder", "insertOrderItem", "createShipment", "history", "deleteCartLines", "outbox"]) {
    assert.ok(names.includes(step), `thiếu bước ${step}`);
  }
  assert.ok(calls.filter((c) => c.tx !== undefined).every((c) => c.tx === TX), "mọi bước chạy chung một transaction");
});

test("giá sale và phụ thu khớp giữa quote và đơn; từ chối tổng cũ nếu sale kết thúc", async () => {
  const line = cartLine(1, A.id, 5, {
    quantity: 2, options_json: '{"envelope":"CARD_ENVELOPE_KRAFT"}',
    sale_price: 59000, campaign_id: 22,
  });
  db.cart.push(line);
  const quote = await calculateOrderTotal({ user: A, body: { cart_item_ids: [1], province_code: "79" }, transaction: TX });
  assert.equal(quote.items[0].unit_price, 59000);
  assert.equal(quote.items[0].original_unit_price, 69000);
  assert.equal(quote.items[0].surcharge_per_unit, 5000);
  assert.equal(quote.items[0].line_total, 99000);
  assert.equal(quote.grand_total, 119000);

  delete line.campaign_id;
  delete line.sale_price;
  await rejectsWith(order(A, address({ expected_total: quote.grand_total })), 409, "PRICE_CHANGED");
  assert.equal(db.orders.length, 0);
  line.campaign_id = 22;
  line.sale_price = 59000;
  const result = await order(A, address({ expected_total: quote.grand_total }));
  assert.equal(result.grand_total, 119000);
  assert.equal(db.items[0].unit_price, 59000);
  assert.equal(db.items[0].line_total, 99000);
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
  assert.deepEqual(combo.components.map((c) => [c.component_no, c.design_status]), [[1, null], [2, null]]);
});

test("chỉ tính giá bản in thêm trong cùng dòng thiết kế và xét miễn ship theo giá mới", async () => {
  const quote = () => calculateOrderTotal({
    user: A, body: { province_code: "79", cart_item_ids: allLinesOfA() }, transaction: TX,
  });
  const options_json = '{"material":"MATERIAL_GLOSSY"}';
  db.cart.push(cartLine(1, A.id, 1, { quantity: 8, options_json }));
  const eight = await quote();
  assert.equal(eight.subtotal, 299000);
  assert.equal(eight.shipping_fee, 20000);
  db.cart[0].quantity = 9;
  const nine = await quote();
  assert.equal(nine.subtotal, 329000);
  assert.equal(nine.shipping_fee, 0);

  db.cart.splice(0, 1, cartLine(1, A.id, 1, { options_json }), cartLine(2, A.id, 1, { options_json }));
  const differentDesigns = await quote();
  assert.equal(differentDesigns.items.length, 2);
  assert.equal(differentDesigns.subtotal, 178000);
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

test("lỗi giữa quá trình (bước tạo vận chuyển) được ném ra để rollback, không báo thành công", async () => {
  db.cart.push(cartLine(1, 25, 1, { options_json: '{"material":"MATERIAL_GLOSSY"}' }));
  shippingTracking.createShipment.mock.mockImplementation(async () => { throw new Error("giả lập lỗi SQL"); });
  await assert.rejects(order(A, address({ expected_total: 109000 })), /giả lập lỗi SQL/);
  assert.ok(!calls.some((c) => c.name === "deleteCartLines"), "chưa tới bước xóa giỏ");
});

test("mã voucher: dùng số giảm do Cường tính, giữ lượt cùng transaction", async () => {
  db.cart.push(cartLine(1, 25, 1, { quantity: 3, options_json: '{"material":"MATERIAL_GLOSSY"}' }));
  mock.method(voucherEligibility, "evaluateVoucher", async (tx, input) => {
    assert.equal(tx, TX);
    assert.equal(input.subtotal, 149000);
    return { voucherId: 1, voucherCode: "MEMORIA10", type: "percent", value: 10, discountTotal: 14900 };
  });
  // 149.000 − 14.900 = 134.100 < 300.000 → phí 20.000 → 154.100
  const result = await order(A, address({ voucher_code: "memoria10", expected_total: 154100 }));
  assert.equal(result.discount_total, 14900);
  assert.equal(result.voucher_code, "MEMORIA10");
  assert.equal(result.grand_total, 154100);
  const reserve = calls.find((c) => c.name === "reserveInput").input;
  assert.equal(reserve.paymentMethod, "VNPAY");
  assert.equal(reserve.orderId, result.order_id);
});

test("mã voucher không dùng được (Cường báo lỗi) thì dừng, không tạo đơn dở", async () => {
  db.cart.push(cartLine(1, 25, 1, { options_json: '{"material":"MATERIAL_GLOSSY"}' }));
  mock.method(voucherEligibility, "evaluateVoucher", async () => { throw new AppError(400, "VOUCHER_NOT_FOUND", "Không tìm thấy mã voucher."); });
  await rejectsWith(order(A, address({ voucher_code: "KHONGCO", expected_total: 109000 })), 400, "VOUCHER_NOT_FOUND");
  assert.equal(db.orders.length, 0);
});

test("nhóm đã bỏ COD: đơn COD bị từ chối, viết thường vnpay vẫn nhận", async () => {
  db.cart.push(cartLine(1, 25, 1, { options_json: '{"material":"MATERIAL_GLOSSY"}' }));
  await rejectsWith(order(A, address({ payment_method: "COD", expected_total: 109000 })), 400, "ORDER_PAYMENT_METHOD_INVALID");
  assert.equal(db.orders.length, 0);
  const result = await order(A, address({ payment_method: "vnpay", expected_total: 109000 }));
  assert.equal(result.payment_method, "VNPAY");
});

test("xem trước tổng tiền dùng cùng công thức, không ghi gì", async () => {
  db.cart.push(cartLine(1, 25, 5, { quantity: 2, options_json: '{"envelope":"CARD_ENVELOPE_KRAFT"}' }));
  const quote = await calculateOrderTotal({ user: A, body: { province_code: "01", cart_item_ids: allLinesOfA() }, transaction: TX });
  assert.equal(quote.subtotal, 109000);
  assert.equal(quote.shipping_fee, 40000);
  assert.equal(quote.grand_total, 149000);
  assert.equal(db.orders.length, 0);
});

test("xem trước có mã giảm giá: trả số giảm do Cường tính, route POST /api/orders/quote có xác thực", async () => {
  db.cart.push(cartLine(1, 25, 1, { quantity: 3, options_json: '{"material":"MATERIAL_GLOSSY"}' }));
  mock.method(voucherEligibility, "evaluateVoucher", async (tx, input) => {
    assert.equal(tx, TX);
    assert.equal(input.voucherCode, "MEMORIA10");
    return { voucherId: 1, voucherCode: "MEMORIA10", type: "percent", value: 10, discountTotal: 14900 };
  });
  const quote = await calculateOrderTotal({ user: A, body: { province_code: "79", voucher_code: "memoria10", cart_item_ids: allLinesOfA() }, transaction: TX });
  assert.equal(quote.discount_total, 14900);
  assert.equal(quote.voucher_code, "MEMORIA10");
  assert.equal(quote.grand_total, 154100);
  assert.equal(db.orders.length, 0);
  const router = require("../src/routes/orders.routes");
  const layer = router.stack.find((l) => l.route?.path === "/quote" && l.route.methods.post);
  assert.ok(layer && layer.route.stack.length === 2, "có requireAuth trước controller");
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

test("biểu phí còn draft thì không tạo đơn, giỏ giữ nguyên", async () => {
  db.cart.push(cartLine(1, 25, 1, { options_json: '{"material":"MATERIAL_GLOSSY"}' }));
  db.rates.Z1.approval_status = "draft";
  await rejectsWith(order(A, address({ expected_total: 109000 })), 409, "SHIPPING_RATE_NOT_APPROVED");
  assert.equal(db.orders.length, 0);
  assert.equal(db.cart.length, 1);
});

test("file in hợp lệ lúc thêm giỏ nhưng sau đó bị lỗi thì lúc đặt hàng bị chặn", async () => {
  db.cart.push(cartLine(1, 25, 1, { options_json: '{"material":"MATERIAL_GLOSSY"}' }));
  db.printStatus = "failed";
  await rejectsWith(order(A, address({ expected_total: 109000 })), 409, "CART_DESIGN_NOT_READY");
  assert.equal(db.orders.length, 0);
});

test("combo trong giỏ có thành phần khung sai khổ thì lúc đặt hàng bị chặn", async () => {
  db.cart.push(cartLine(1, 25, 8, { options_json: '{"gift_box":"COMBO_GIFTBOX_KRAFT"}', design_id: null, version_id: null, combo_group_id: 301 }));
  db.components.push({ cart_item_id: 1, component_no: 1, design_id: 201, version_id: 601 }, { cart_item_id: 1, component_no: 2, design_id: 202, version_id: 602 });
  db.designSizes[202] = "5x15cm";
  await rejectsWith(order(A, address({ expected_total: 269000 })), 400, "CART_COMBO_COMPONENT_MISMATCH");
  assert.equal(db.orders.length, 0);
});

test("qua route HTTP: PRICE_CHANGED trả 409 kèm bảng tiền mới; xác nhận tổng mới rồi gửi lại thì tạo đơn", async () => {
  const express = require("express");
  const { createOrder: createOrderRoute } = require("../src/controllers/orders/checkout.controller");
  const { errorMiddleware } = require("../src/middlewares/error.middleware");
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => { req.user = A; req.requestId = "kiem-thu"; next(); });
  app.post("/api/orders", createOrderRoute);
  app.use(errorMiddleware);
  const server = app.listen(0);
  const url = `http://127.0.0.1:${server.address().port}/api/orders`;
  const post = (body) => fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  try {
    db.cart.push(cartLine(1, 25, 1, { quantity: 2, options_json: '{"material":"MATERIAL_GLOSSY"}' }));
    const first = await post(address({ expected_total: 150000, grand_total: 1 }));
    assert.equal(first.status, 409);
    const body = await first.json();
    assert.equal(body.error.code, "PRICE_CHANGED");
    assert.deepEqual(body.error.details, {
      subtotal: 119000, voucher_code: null, discount_total: 0, free_shipping_applied: false,
      shipping_fee: 20000, grand_total: 139000, currency: "VND",
    });
    assert.equal(db.orders.length, 0, "không tạo đơn");
    assert.equal(db.cart.length, 1, "không xóa giỏ");
    assert.ok(!calls.some((c) => ["createShipment", "createCodCollection", "reserveVoucher"].includes(c.name)), "không tạo dữ liệu dở");
    const second = await post(address({ expected_total: body.error.details.grand_total }));
    assert.equal(second.status, 200);
    const created = await second.json();
    assert.equal(created.data.grand_total, 139000);
    assert.equal(db.cart.length, 0);
  } finally {
    server.close();
  }
});

test("chỉ đặt các dòng được chọn: dòng không chọn (kể cả đang thiếu ảnh) vẫn ở giỏ", async () => {
  db.cart.push(cartLine(1, 25, 1, { options_json: '{"material":"MATERIAL_GLOSSY"}' }));
  db.cart.push(cartLine(2, 25, 5, { options_json: '{"envelope":"CARD_ENVELOPE_KRAFT"}' }));
  db.cart.push(cartLine(3, 25, 1, { options_json: '{"material":"MATERIAL_GLOSSY"}', design_id: null, version_id: null }));
  const quote = await calculateOrderTotal({ user: A, body: { province_code: "79", cart_item_ids: [1] }, transaction: TX });
  assert.equal(quote.subtotal, 89000, "tổng chỉ tính dòng được chọn");
  assert.deepEqual(quote.items.map((item) => item.cart_item_id), [1]);
  const created = await order(A, address({ cart_item_ids: [1], expected_total: 109000 }));
  assert.equal(created.items.length, 1);
  assert.deepEqual(db.cart.map((row) => row.cart_item_id).sort(), [2, 3], "dòng 2 (không chọn) và dòng 3 (thiếu ảnh) vẫn còn");
});

test("chọn dòng chưa có ảnh hoặc combo thiếu thành phần thì không đặt được, báo đúng dòng cần sửa", async () => {
  db.cart.push(cartLine(1, 25, 1, { options_json: '{"material":"MATERIAL_GLOSSY"}' }));
  db.cart.push(cartLine(3, 25, 1, { options_json: '{"material":"MATERIAL_GLOSSY"}', design_id: null, version_id: null }));
  db.cart.push(cartLine(4, 25, 8, { options_json: '{"gift_box":"COMBO_GIFTBOX_KRAFT"}', design_id: null, version_id: null, combo_group_id: 301 }));
  db.components.push({ cart_item_id: 4, component_no: 1, design_id: 201, version_id: 601 });
  for (const id of [3, 4]) {
    await assert.rejects(order(A, address({ cart_item_ids: [1, id], expected_total: 109000 })), (error) => {
      assert.equal(error.status, 409);
      assert.equal(error.code, "CART_DESIGN_NOT_READY");
      assert.equal(error.publicDetails.cart_item_id, id);
      return true;
    });
  }
  assert.equal(db.orders.length, 0);
  assert.equal(db.cart.length, 3, "giỏ giữ nguyên");
});

test("không chọn dòng nào, chọn trùng hoặc dòng không còn trong giỏ thì không đặt được", async () => {
  db.cart.push(cartLine(1, 25, 1, { options_json: '{"material":"MATERIAL_GLOSSY"}' }));
  db.cart.push(cartLine(9, 26, 1, { options_json: '{"material":"MATERIAL_GLOSSY"}' }));
  await rejectsWith(order(A, address({ cart_item_ids: [], expected_total: 109000 })), 400, "ORDER_NO_ITEMS_SELECTED");
  await rejectsWith(order(A, address({ cart_item_ids: [1, 1], expected_total: 109000 })), 400, "ORDER_INPUT_INVALID");
  await rejectsWith(order(A, address({ cart_item_ids: [1, 9], expected_total: 109000 })), 409, "CART_SELECTION_CHANGED");
  assert.equal(db.orders.length, 0);
});

test("hai dòng SP7 không cần QR trong giỏ và được cấp hai mã trước khi ghi dòng đơn", async () => {
  db.products[7] = { name: "Dải ảnh + QR Digital Keepsake", base_price: 119000, product_active: true, specs_json: "{}" };
  db.cart.push(cartLine(1, 25, 7), cartLine(2, 25, 7));
  const created = await order(A, address({ expected_total: 258000 }));
  assert.deepEqual(created.items.map(item => item.memory_id), [71, 72]);
  assert.notEqual(db.memories[0].publicCode, db.memories[1].publicCode);
  assert.deepEqual(calls.filter(({ name }) => ["insertMemory", "insertOrderItem"].includes(name)), [
    { name: "insertMemory", tx: TX }, { name: "insertOrderItem", tx: TX },
    { name: "insertMemory", tx: TX }, { name: "insertOrderItem", tx: TX },
  ]);
  assert.equal(created.order_status, "awaiting_payment");
});

test("lỗi 5xx không trả dữ liệu nội bộ ra ngoài", async () => {
  const { errorMiddleware } = require("../src/middlewares/error.middleware");
  let sent;
  const res = { headersSent: false, status() { return this; }, set() {}, json(value) { sent = value; } };
  const error = Object.assign(new Error("chi tiết nội bộ"), { status: 500, publicDetails: { secret: 1 }, details: { sql: "SELECT" } });
  errorMiddleware(error, { requestId: "x" }, res, () => {});
  assert.deepEqual(sent.error, { code: "INTERNAL_ERROR", message: "Không thể xử lý yêu cầu. Vui lòng thử lại." });
});

test("xem trước voucher chỉ tính dòng được chọn và đủ điều kiện thanh toán", async () => {
  const readyFiles = {
    preview_file_id: 1, preview_purpose: "preview", preview_status: "ready", preview_owner: A.id,
    print_file_id: 2, print_purpose: "print", print_status: "ready", print_owner: A.id,
  };
  db.cart.push(
    cartLine(1, A.id, 1, { ...readyFiles, options_json: '{"material":"MATERIAL_GLOSSY"}' }),
    cartLine(2, A.id, 8, { design_id: null, version_id: null, combo_group_id: 301 }),
    cartLine(3, A.id, 5, { ...readyFiles, options_json: '{"envelope":"CARD_ENVELOPE_KRAFT"}' }),
  );
  db.components.push({ cart_item_id: 2, component_no: 1, design_id: 202, version_id: 602 });
  const evaluate = mock.method(voucherEligibility, "evaluateVoucher", async (tx, input) => {
    assert.equal(tx, TX);
    assert.equal(input.subtotal, 89000);
    assert.deepEqual(input.items, [{ productId: 1, quantity: 1, lineTotal: 89000 }]);
    return { voucherCode: input.voucherCode, discountTotal: 8900 };
  });
  const preview = (ids) => previewCartVoucher({
    user: A, body: { voucher_code: "TEST10", cart_item_ids: ids }, transaction: TX,
  });

  assert.deepEqual(await preview([1, 2]), {
    voucher_code: "TEST10", valid: true, subtotal: 89000, discount_total: 8900, total_after_discount: 80100,
  });
  await rejectsWith(preview([2]), 400, "ORDER_NO_ITEMS_SELECTED");
  assert.equal(evaluate.mock.callCount(), 1);
});

test("checkout kiểm tra tên, điện thoại, địa chỉ và mã phường đã chọn", () => {
  const { selectCheckoutAddress } = require("../../js/checkout/address.js");
  const validator = require("../src/validators/orders/checkout.validator");
  const valid = address({ recipient_name: "Anne O’Neill", recipient_phone: "+84 901 234 567", ward_code: "26743", expected_total: 109000 });
  const validate = body => validator.createOrder({ user: A, body });
  assert.equal(validate(valid).recipientPhone, "0901234567");
  assert.deepEqual(selectCheckoutAddress(valid).errors, {});
  assert.equal(selectCheckoutAddress(valid).body.ward_code, "26743");
  assert.equal(Object.hasOwn(selectCheckoutAddress(valid).body, "ward"), false);
  assert.equal(validate(address({ expected_total: 109000 })).ward, "Phường Bến Thành");
  for (const recipient_name of ["An", "Nguyễn Thị Ánh", "李小明", "Jean-Luc Martin"]) {
    assert.deepEqual(selectCheckoutAddress({ ...valid, recipient_name }).errors, {});
    assert.equal(validate({ ...valid, recipient_name }).recipientName, recipient_name);
  }
  for (const [field, value] of Object.entries({
    recipient_name: "An123", recipient_phone: "ÁDF", ward_code: "", address_detail: "ÁDFASDF",
  })) {
    const bad = { ...valid, [field]: value };
    assert.ok(selectCheckoutAddress(bad).errors[field]);
    assert.throws(() => validate(bad), /./);
  }
});

test("đơn mới lưu mã và tên phường chính thức, chặn phường khác tỉnh trước khi tạo đơn", async () => {
  db.cart.push(cartLine(1, A.id, 1, { options_json: '{"material":"MATERIAL_GLOSSY"}' }));
  mock.method(wardModel, "findWard", async ({ wardCode }, transaction) => {
    assert.equal(transaction, TX);
    if (wardCode === "00004") return { ward_code: wardCode, province_code: "01", name: "Phường Ba Đình", is_active: true };
    return { ward_code: wardCode, province_code: "79", name: "Phường Bến Thành", is_active: true };
  });
  const body = address({ ward: "Tên do trình duyệt gửi", district: "Quận cũ", expected_total: 109000 });
  await rejectsWith(order(A, { ...body, ward_code: "00004" }), 400, "WARD_PROVINCE_MISMATCH");
  assert.equal(db.orders.length, 0);
  assert.equal(db.cart.length, 1);

  const saved = await order(A, { ...body, ward_code: "26743" });
  assert.equal(saved.ward_code, "26743");
  assert.equal(saved.ward, "Phường Bến Thành");
  assert.equal(saved.district, null);
  assert.equal(saved.shipping_fee, 20000);
});
