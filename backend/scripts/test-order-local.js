// Quyên: kiểm thử tạo/đọc đơn VNPay (nhóm đã bỏ COD) với SQL Server THẬT trên database thử của máy cá nhân.
// Cách chạy (tại thư mục gốc repo): node --env-file=backend/.env backend/scripts/test-order-local.js
// - Tự tạo dữ liệu thử (2 khách, thiết kế, combo) trong MỘT transaction, thêm vào giỏ, tạo đơn qua service thật,
//   kiểm tra trong các bảng, rồi ROLLBACK: database không còn dữ liệu thử nào.
// - Có ca cố tình gây lỗi giữa quá trình tạo đơn để kiểm tra hoàn tác (không còn đơn dở, giỏ còn nguyên).
// - Không chạy trên Azure chung: chỉ cho phép SQL_SERVER là localhost/127.0.0.1.
// - Cần đã chạy migration 009-cart-lines-without-design.sql (các ca giỏ chưa có ảnh).
const assert = require("node:assert/strict");
const { getPool, closePool, sql } = require("../src/config/database");
const { addCartItem, removeCartItem } = require("../src/services/cart/items.service");
const orderState = require("../src/services/orders/state.service");
const { getCart } = require("../src/services/cart/read.service");
const { createOrder } = require("../src/services/orders/checkout.service");
const { calculateOrderTotal } = require("../src/services/orders/pricing.service");
const { listOrders, getOrder } = require("../src/services/orders/query.service");
const shippingTracking = require("../src/services/shipping/tracking.service");

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);
const results = [];

async function query(transaction, text, params = {}) {
  const request = new sql.Request(transaction);
  for (const [name, [type, value]] of Object.entries(params)) request.input(name, type, value);
  const result = await request.query(text);
  return result.recordset;
}

async function insertId(transaction, text, params) {
  const rows = await query(transaction, text, params);
  return Object.values(rows[0])[0];
}

async function expectError(promise, status, code) {
  try {
    await promise;
  } catch (error) {
    assert.equal(error.code, code, `mong đợi mã lỗi ${code}, nhận ${error.code}: ${error.message}`);
    assert.equal(error.status, status);
    return;
  }
  assert.fail(`mong đợi lỗi ${code} nhưng thao tác thành công`);
}

async function createFixtures(tx) {
  const stamp = Date.now();
  const user = (label) => insertId(tx, `
    INSERT INTO users (email, password_hash, role, display_name)
    OUTPUT INSERTED.user_id
    VALUES (@email, 'kiem-thu-gio-hang-khong-dang-nhap-duoc', 'customer', @name)`, {
    email: [sql.VarChar(254), `cart-test-${label}-${stamp}@example.test`],
    name: [sql.NVarChar(200), `Khách thử ${label.toUpperCase()}`],
  });
  const userA = await user("a");
  const userB = await user("b");
  const file = (userId, purpose) => insertId(tx, `
    INSERT INTO files (user_id, purpose, storage_key, mime_type, size_bytes, width, height, status)
    OUTPUT INSERTED.file_id
    VALUES (@userId, @purpose, @key, 'image/png', 1000, 591, 1772, 'ready')`, {
    userId: [sql.Int, userId], purpose: [sql.VarChar(16), purpose],
    key: [sql.NVarChar(512), `kiem-thu/gio-hang/${stamp}/${purpose}-${Math.random().toString(36).slice(2)}.png`],
  });
  const templateId = await insertId(tx, `
    INSERT INTO templates (template_code, template_version, name, physical_size, config_json)
    OUTPUT INSERTED.template_id
    VALUES (@code, 1, N'Mẫu kiểm thử giỏ', '5x15', '{}')`, { code: [sql.VarChar(64), `TPL-TEST-CART-${stamp}`] });
  // Mẫu riêng cho hai thành phần combo SP8, gắn vào template_products giống dữ liệu Studio:
  // thành phần 1 = photostrip 5x15cm, thành phần 2 = ảnh khung 10x15cm (product_components).
  const comboTemplate = async (componentNo, size) => {
    const id = await insertId(tx, `
      INSERT INTO templates (template_code, template_version, name, physical_size, config_json)
      OUTPUT INSERTED.template_id
      VALUES (@code, 1, N'Mẫu combo kiểm thử', @size, '{}')`, {
      code: [sql.VarChar(64), `TPL-TEST-COMBO${componentNo}-${stamp}`], size: [sql.VarChar(20), size],
    });
    await query(tx, "INSERT INTO template_products (template_id, product_id, component_no) VALUES (@t, 8, @c)", {
      t: [sql.Int, id], c: [sql.TinyInt, componentNo],
    });
    return id;
  };
  const stripTemplateId = await comboTemplate(1, "5x15cm");
  const frameTemplateId = await comboTemplate(2, "10x15cm");
  const comboGroupId = await insertId(tx, `
    INSERT INTO combo_groups (user_id) OUTPUT INSERTED.combo_group_id VALUES (@userId)`, { userId: [sql.Int, userA] });

  async function design(userId, productId, { comboGroup = null, printFile = true, template = templateId, size = "5x15" } = {}) {
    const designId = await insertId(tx, `
      INSERT INTO designs (user_id, product_id, combo_group_id) OUTPUT INSERTED.design_id
      VALUES (@userId, @productId, @combo)`, {
      userId: [sql.Int, userId], productId: [sql.Int, productId], combo: [sql.Int, comboGroup],
    });
    const preview = await file(userId, "preview");
    const print = printFile ? await file(userId, "print") : null;
    const versionId = await insertId(tx, `
      INSERT INTO design_versions (design_id, version_no, template_id, physical_size, canvas_config_json, preview_file_id, print_file_id)
      OUTPUT INSERTED.version_id
      VALUES (@designId, 1, @templateId, @size, '{}', @preview, @print)`, {
      designId: [sql.Int, designId], templateId: [sql.Int, template], size: [sql.VarChar(20), size],
      preview: [sql.Int, preview], print: [sql.Int, print],
    });
    return { designId, versionId, preview };
  }

  const sp1 = await design(userA, 1);
  const sp1Other = await design(userA, 1);
  const sp5 = await design(userA, 5);
  const sp6NoPrint = await design(userA, 6, { printFile: false });
  const sp7 = await design(userA, 7);
  const comboStrip = await design(userA, 8, { comboGroup: comboGroupId, template: stripTemplateId, size: "5x15cm" });
  const comboFrame = await design(userA, 8, { comboGroup: comboGroupId, template: frameTemplateId, size: "10x15cm" });
  const sp1OfB = await design(userB, 1);
  const memoryId = await insertId(tx, `
    INSERT INTO memories (owner_user_id, design_id, public_code, message)
    OUTPUT INSERTED.memory_id
    VALUES (@userId, @designId, @code, N'')`, {
    userId: [sql.Int, userA], designId: [sql.Int, sp7.designId],
    code: [sql.VarChar(128), `kiemthu${stamp}${Math.random().toString(36).slice(2)}`.padEnd(32, "x")],
  });
  return { userA, userB, comboGroupId, memoryId, sp1, sp1Other, sp5, sp6NoPrint, sp7, comboStrip, comboFrame, sp1OfB };
}

async function check(name, work) {
  try {
    await work();
    results.push({ name, ok: true });
    console.log(`  ĐẠT   ${name}`);
  } catch (error) {
    results.push({ name, ok: false });
    console.log(`  LỖI   ${name}\n        ${error.code ? error.code + ": " : ""}${error.message}`);
  }
}

async function count(tx, text, params) {
  const rows = await query(tx, text, params);
  return rows[0].n;
}

async function main() {
  const server = (process.env.SQL_SERVER || "").trim().toLowerCase();
  if (!LOCAL_HOSTS.has(server)) {
    console.error("Dừng: script này chỉ chạy trên SQL Server máy cá nhân (SQL_SERVER=localhost). Kiểm tra backend/.env.");
    process.exitCode = 1;
    return;
  }
  const pool = await getPool();
  const tx = new sql.Transaction(pool);
  await tx.begin();
  console.log(`Kiểm thử tạo/đọc đơn VNPay trên database ${process.env.SQL_DATABASE} (toàn bộ dữ liệu thử sẽ được hoàn tác).`);
  try {
    const f = await createFixtures(tx);
    const A = { id: f.userA, role: "customer" };
    const B = { id: f.userB, role: "customer" };
    const userParam = (id) => ({ u: [sql.Int, id] });
    const add = (body) => addCartItem({ user: A, body, transaction: tx });
    // Mặc định chọn thanh toán mọi dòng đang có trong giỏ của khách A (QUY TẮC 8.5: chỉ đặt các dòng được chọn).
    const linesOfA = async () => {
      const rows = await query(tx, "SELECT cart_item_id FROM cart_items WHERE user_id = @u ORDER BY cart_item_id", { u: [sql.Int, f.userA] });
      return rows.length ? rows.map((row) => row.cart_item_id) : [2147483647];
    };
    const place = async (body) => createOrder({
      user: A, body: { cart_item_ids: await linesOfA(), ...body }, transaction: tx,
    });
    const address = (extra = {}) => ({
      recipient_name: "Khách Thử A", recipient_phone: "0901234567", province_code: "79",
      ward: "Phường Bến Thành", address_detail: "12 Đường Số 1", payment_method: "VNPAY", ...extra,
    });
    const ordersOfA = () => count(tx, "SELECT COUNT(*) AS n FROM orders WHERE user_id = @u", userParam(f.userA));
    const cartOfA = () => count(tx, "SELECT COUNT(*) AS n FROM cart_items WHERE user_id = @u", userParam(f.userA));
    let firstOrder;

    await check("Giỏ trống thì không tạo được đơn (CART_EMPTY)", () =>
      expectError(place(address({ expected_total: 0 })), 400, "CART_EMPTY"));

    await check("Chuẩn bị giỏ: SP1 × 2 và thiệp SP5 có phong bì kraft × 1", async () => {
      await add({ product_id: 1, quantity: 2, options: { material: "MATERIAL_GLOSSY" }, design_id: f.sp1.designId, version_id: f.sp1.versionId });
      await add({ product_id: 5, quantity: 1, options: { envelope: "CARD_ENVELOPE_KRAFT" }, design_id: f.sp5.designId, version_id: f.sp5.versionId });
      assert.equal(await cartOfA(), 2);
    });

    await check("Chỉ có biểu phí draft (seed) thì không tạo đơn: SHIPPING_RATE_NOT_APPROVED, giỏ giữ nguyên", async () => {
      await expectError(place(address({ expected_total: 272000 })), 409, "SHIPPING_RATE_NOT_APPROVED");
      assert.equal(await ordersOfA(), 0);
      assert.equal(await cartOfA(), 2);
    });

    // Dữ liệu thử: thêm một phiên bản biểu phí ĐÃ DUYỆT (cùng mức 20k/30k/40k, ngưỡng 300k) trong transaction kiểm thử,
    // có người duyệt và thời điểm duyệt; KHÔNG sửa bản draft của seed. Rollback ở cuối nên database không đổi.
    await check("Chuẩn bị biểu phí đã duyệt cho các ca tạo đơn", async () => {
      const adminId = await insertId(tx, `INSERT INTO users (email, password_hash, role, display_name)
        OUTPUT INSERTED.user_id VALUES (@e, 'kiem-thu-khong-dang-nhap-duoc', 'admin', N'Quản trị thử')`,
        { e: [sql.VarChar(254), `rate-admin-${Date.now()}@example.test`] });
      for (const [zone, fee] of [["Z1", 20000], ["Z2", 30000], ["Z3", 40000]]) {
        await query(tx, `INSERT INTO shipping_rates (zone_code, rate_version, fee, surcharge, free_threshold, approval_status,
            effective_from, approved_by, approved_at)
          VALUES (@z, 'kt-duyet', @f, 0, 300000, 'approved', DATEADD(MINUTE, -1, SYSUTCDATETIME()), @a, SYSUTCDATETIME())`,
          { z: [sql.VarChar(10), zone], f: [sql.Decimal(19, 0), fee], a: [sql.Int, adminId] });
      }
    });

    await check("File in của thiết kế trong giỏ bị lỗi sau đó thì lúc đặt hàng bị chặn", async () => {
      const printOf = { v: [sql.Int, f.sp5.versionId] };
      await query(tx, "UPDATE files SET status = 'failed' WHERE file_id = (SELECT print_file_id FROM design_versions WHERE version_id = @v)", printOf);
      try {
        await expectError(place(address({ expected_total: 272000 })), 409, "CART_DESIGN_NOT_READY");
        assert.equal(await ordersOfA(), 0);
      } finally {
        await query(tx, "UPDATE files SET status = 'ready' WHERE file_id = (SELECT print_file_id FROM design_versions WHERE version_id = @v)", printOf);
      }
    });

    await check("Xem trước tổng tiền TP.HCM: 178.000 + 74.000 + phí 20.000 = 272.000đ", async () => {
      const quote = await calculateOrderTotal({ user: A, body: { province_code: "79", cart_item_ids: await linesOfA() }, transaction: tx });
      assert.equal(quote.subtotal, 252000);
      assert.equal(quote.shipping_fee, 20000);
      assert.equal(quote.grand_total, 272000);
    });

    await check("Tổng khách gửi lên sai (sửa giá từ trình duyệt) thì dừng PRICE_CHANGED kèm bảng tiền mới, không ghi gì", async () => {
      try {
        await place(address({ expected_total: 1000, subtotal: 1000, price: 1 }));
        assert.fail("phải báo PRICE_CHANGED");
      } catch (error) {
        assert.equal(error.code, "PRICE_CHANGED");
        assert.equal(error.publicDetails.grand_total, 272000);
      }
      assert.equal(await ordersOfA(), 0);
      assert.equal(await cartOfA(), 2);
    });

    await check("Số điện thoại sai bị từ chối", () =>
      expectError(place(address({ recipient_phone: "12345", expected_total: 272000 })), 400, "ORDER_PHONE_INVALID"));

    await check("Đơn COD bị từ chối (nhóm đã bỏ COD), không ghi gì", async () => {
      await expectError(place(address({ payment_method: "COD", expected_total: 272000 })), 400, "ORDER_PAYMENT_METHOD_INVALID");
      assert.equal(await ordersOfA(), 0);
    });

    await check("Lỗi giữa quá trình (sau khi đã ghi đơn, dòng đơn) → hoàn tác toàn bộ", async () => {
      const original = shippingTracking.createShipment;
      shippingTracking.createShipment = async () => { throw new Error("Giả lập lỗi ở bước tạo vận chuyển"); };
      try {
        await assert.rejects(place(address({ expected_total: 272000 })), /Giả lập lỗi/);
      } finally {
        shippingTracking.createShipment = original;
      }
      assert.equal(await ordersOfA(), 0, "không còn đơn dở");
      assert.equal(await cartOfA(), 2, "giỏ còn nguyên");
      assert.equal(await count(tx, `SELECT COUNT(*) AS n FROM shipments s JOIN orders o ON o.order_id = s.order_id WHERE o.user_id = @u`, userParam(f.userA)), 0);
    });

    await check("Đặt đơn VNPay thành công: đúng số tiền, chờ thanh toán 24 giờ, chưa thu", async () => {
      firstOrder = await place(address({ expected_total: 272000, delivery_note: "Gọi trước khi giao", customer_note: "Gói quà giúp mình" }));
      assert.match(firstOrder.order_code, /^ML\d{8}-\d{6}$/);
      assert.equal(firstOrder.order_status, "awaiting_payment");
      assert.ok(firstOrder.payment_due_at, "có hạn thanh toán");
      assert.equal(firstOrder.payment_status, "unpaid");
      assert.equal(firstOrder.grand_total, 272000);
      assert.equal(firstOrder.province, "TP. Hồ Chí Minh");
      assert.equal(firstOrder.items.length, 2);
    });

    await check("Trong SQL: 2 dòng đơn có bản chụp giá, lựa chọn; giỏ đã xóa", async () => {
      const rows = await query(tx, `SELECT product_id, unit_price, surcharge_per_unit, line_total, options_snapshot, design_status
        FROM order_items WHERE order_id = @o ORDER BY product_id`, { o: [sql.Int, firstOrder.order_id] });
      assert.equal(rows.length, 2);
      assert.equal(Number(rows[1].surcharge_per_unit), 5000);
      assert.equal(Number(rows[1].line_total), 74000);
      assert.ok(JSON.parse(rows[1].options_snapshot)[0].value_label.includes("kraft"));
      assert.ok(rows.every((row) => row.design_status === null), "đã bỏ duyệt: design_status giữ NULL");
      assert.equal(await cartOfA(), 0);
    });

    await check("Trong SQL: có vận chuyển not_ready, không có thu COD, lịch sử đầu tiên, thư xác nhận chờ gửi", async () => {
      const o = { o: [sql.Int, firstOrder.order_id] };
      assert.equal((await query(tx, "SELECT status FROM shipments WHERE order_id = @o", o))[0].status, "not_ready");
      assert.equal((await query(tx, "SELECT COUNT(*) AS n FROM cod_collections WHERE order_id = @o", o))[0].n, 0);
      const history = await query(tx, "SELECT to_status, actor_type FROM order_status_history WHERE order_id = @o", o);
      assert.deepEqual([history.length, history[0].to_status, history[0].actor_type], [1, "awaiting_payment", "customer"]);
      const mail = await query(tx, "SELECT kind, status, event_key FROM email_outbox WHERE order_id = @o", o);
      assert.deepEqual([mail.length, mail[0].kind, mail[0].status], [1, "order_confirmation", "pending"]);
      assert.equal(mail[0].event_key, `order:${firstOrder.order_code}:confirmation`);
    });

    await check("Sau khi VNPay xác nhận thanh toán: đơn chuyển 'Chờ sản xuất' (approved), lịch sử ghi hệ thống; gọi lặp không chuyển thêm", async () => {
      const o = { o: [sql.Int, firstOrder.order_id] };
      const first = await orderState.moveOrderAfterPaymentSuccess(tx, { orderId: firstOrder.order_id });
      const again = await orderState.moveOrderAfterPaymentSuccess(tx, { orderId: firstOrder.order_id });
      assert.deepEqual([first.moved, again.moved], [true, false]);
      assert.equal((await query(tx, "SELECT order_status FROM orders WHERE order_id = @o", o))[0].order_status, "approved");
      const history = await query(tx, "SELECT to_status, actor_type FROM order_status_history WHERE order_id = @o ORDER BY history_id", o);
      assert.deepEqual(history.map((row) => [row.to_status, row.actor_type]), [["awaiting_payment", "customer"], ["approved", "system"]]);
    });

    await check("Đổi giá sản phẩm sau khi đặt: đơn vẫn giữ giá lúc đặt", async () => {
      await query(tx, "UPDATE products SET base_price = 99999 WHERE product_id = 1");
      const again = await getOrder({ user: A, params: { orderId: String(firstOrder.order_id) }, transaction: tx });
      assert.equal(again.items.find((i) => i.product_id === 1).unit_price, 89000);
      assert.equal(again.grand_total, 272000);
      await query(tx, "UPDATE products SET base_price = 89000 WHERE product_id = 1");
    });

    await check("Combo + hộp quà và SP1, giao Hà Nội: 269.000 + 89.000 = 358.000đ ≥ 300.000đ nên miễn phí giao", async () => {
      await add({
        product_id: 8, quantity: 1, options: { gift_box: "COMBO_GIFTBOX_KRAFT" }, combo_group_id: f.comboGroupId,
        components: [
          { component_no: 1, design_id: f.comboStrip.designId, version_id: f.comboStrip.versionId },
          { component_no: 2, design_id: f.comboFrame.designId, version_id: f.comboFrame.versionId },
        ],
      });
      await add({ product_id: 1, quantity: 1, options: { material: "MATERIAL_MATTE" }, design_id: f.sp1.designId, version_id: f.sp1.versionId });
      const second = await place(address({ province_code: "01", expected_total: 358000 }));
      assert.equal(second.shipping_fee, 0);
      assert.equal(second.grand_total, 358000);
      const combo = second.items.find((i) => i.product_id === 8);
      assert.deepEqual(combo.components.map((c) => c.design_status), [null, null]);
    });

    await check("Đơn có mã voucher nhưng tổng khách thấy chưa đúng: dừng, không tạo đơn dở", async () => {
      await add({ product_id: 1, quantity: 3, options: { material: "MATERIAL_GLOSSY" }, design_id: f.sp1.designId, version_id: f.sp1.versionId });
      const before = await ordersOfA();
      try {
        await place(address({ voucher_code: "MEMORIA10", expected_total: 0 }));
      } catch (error) {
        assert.ok(error.status >= 400 && error.status < 500, error.code);
      }
      assert.equal(await ordersOfA(), before);
      assert.equal(await cartOfA(), 1);
    });

    await check("Danh sách đơn: khách A thấy 2 đơn, khách B không thấy đơn nào", async () => {
      assert.equal((await listOrders({ user: A, transaction: tx })).orders.length, 2);
      assert.equal((await listOrders({ user: B, transaction: tx })).orders.length, 0);
    });

    await check("Khách B mở chi tiết đơn của khách A thì báo không tìm thấy", () =>
      expectError(getOrder({ user: B, params: { orderId: String(firstOrder.order_id) }, transaction: tx }), 404, "ORDER_NOT_FOUND"));

    await check("Chỉ đặt dòng được chọn: dòng chưa có ảnh không chọn vẫn ở giỏ; chọn dòng chưa có ảnh thì bị chặn — cần migration 009", async () => {
      const noPhoto = await add({ product_id: 5, quantity: 1, options: { envelope: "CARD_ENVELOPE_NONE" } });
      await expectError(createOrder({
        user: A, body: address({ cart_item_ids: [noPhoto.cart_item_id], expected_total: 0 }), transaction: tx,
      }), 409, "CART_DESIGN_NOT_READY");
      const cart = await getCart({ user: A, transaction: tx });
      assert.equal(cart.items.find((item) => item.cart_item_id === noPhoto.cart_item_id).checkout_eligible, false);
      await removeCartItem({ user: A, params: { itemId: String(noPhoto.cart_item_id) }, transaction: tx });
    });

    await check("Giỏ của khách A sau khi đặt chỉ còn dòng chưa đặt", async () => {
      const cart = await getCart({ user: A, transaction: tx });
      assert.equal(cart.items.length, 1);
    });
  } finally {
    await tx.rollback().catch(() => {});
    await closePool();
  }
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\nKết quả: ${results.length - failed}/${results.length} ca đạt. Dữ liệu thử đã được hoàn tác.`);
  if (failed) process.exitCode = 1;
}

main().catch(async (error) => {
  console.error(`Không chạy được kiểm thử: ${error.message}`);
  await closePool();
  process.exitCode = 1;
});
