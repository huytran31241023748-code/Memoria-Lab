// Quyên: kiểm thử tạo/đọc đơn COD với SQL Server THẬT trên database thử của máy cá nhân.
// Cách chạy (tại thư mục gốc repo): node --env-file=backend/.env backend/scripts/test-order-local.js
// - Tự tạo dữ liệu thử (2 khách, thiết kế, combo) trong MỘT transaction, thêm vào giỏ, tạo đơn qua service thật,
//   kiểm tra trong các bảng, rồi ROLLBACK: database không còn dữ liệu thử nào.
// - Có ca cố tình gây lỗi giữa quá trình tạo đơn để kiểm tra hoàn tác (không còn đơn dở, giỏ còn nguyên).
// - Không chạy trên Azure chung: chỉ cho phép SQL_SERVER là localhost/127.0.0.1.
const assert = require("node:assert/strict");
const { getPool, closePool, sql } = require("../src/config/database");
const { addCartItem } = require("../src/services/cart/items.service");
const { getCart } = require("../src/services/cart/read.service");
const { createOrder } = require("../src/services/orders/checkout.service");
const { calculateOrderTotal } = require("../src/services/orders/pricing.service");
const { listOrders, getOrder } = require("../src/services/orders/query.service");
const codPayments = require("../src/services/payments/cod.service");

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
  const comboGroupId = await insertId(tx, `
    INSERT INTO combo_groups (user_id) OUTPUT INSERTED.combo_group_id VALUES (@userId)`, { userId: [sql.Int, userA] });

  async function design(userId, productId, { comboGroup = null, printFile = true } = {}) {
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
      VALUES (@designId, 1, @templateId, '5x15', '{}', @preview, @print)`, {
      designId: [sql.Int, designId], templateId: [sql.Int, templateId], preview: [sql.Int, preview], print: [sql.Int, print],
    });
    return { designId, versionId, preview };
  }

  const sp1 = await design(userA, 1);
  const sp1Other = await design(userA, 1);
  const sp5 = await design(userA, 5);
  const sp6NoPrint = await design(userA, 6, { printFile: false });
  const sp7 = await design(userA, 7);
  const comboStrip = await design(userA, 8, { comboGroup: comboGroupId });
  const comboFrame = await design(userA, 8, { comboGroup: comboGroupId });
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
  console.log(`Kiểm thử tạo/đọc đơn COD trên database ${process.env.SQL_DATABASE} (toàn bộ dữ liệu thử sẽ được hoàn tác).`);
  try {
    const f = await createFixtures(tx);
    const A = { id: f.userA, role: "customer" };
    const B = { id: f.userB, role: "customer" };
    const userParam = (id) => ({ u: [sql.Int, id] });
    const add = (body) => addCartItem({ user: A, body, transaction: tx });
    const place = (body) => createOrder({ user: A, body, transaction: tx });
    const address = (extra = {}) => ({
      recipient_name: "Khách Thử A", recipient_phone: "0901234567", province_code: "79",
      ward: "Phường Bến Thành", address_detail: "12 Đường Số 1", payment_method: "COD", ...extra,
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

    await check("Xem trước tổng tiền TP.HCM: 178.000 + 74.000 + phí 20.000 = 272.000đ", async () => {
      const quote = await calculateOrderTotal({ user: A, body: { province_code: "79" }, transaction: tx });
      assert.equal(quote.subtotal, 252000);
      assert.equal(quote.shipping_fee, 20000);
      assert.equal(quote.grand_total, 272000);
    });

    await check("Tổng khách gửi lên sai (sửa giá từ trình duyệt) thì dừng PRICE_CHANGED, không ghi gì", async () => {
      await expectError(place(address({ expected_total: 1000, subtotal: 1000, price: 1 })), 409, "PRICE_CHANGED");
      assert.equal(await ordersOfA(), 0);
      assert.equal(await cartOfA(), 2);
    });

    await check("Số điện thoại sai bị từ chối", () =>
      expectError(place(address({ recipient_phone: "12345", expected_total: 272000 })), 400, "ORDER_PHONE_INVALID"));

    await check("Lỗi giữa quá trình (sau khi đã ghi đơn, dòng đơn, vận chuyển) → hoàn tác toàn bộ", async () => {
      const original = codPayments.createCodCollection;
      codPayments.createCodCollection = async () => { throw new Error("Giả lập lỗi ở bước tạo thu COD"); };
      try {
        await assert.rejects(place(address({ expected_total: 272000 })), /Giả lập lỗi/);
      } finally {
        codPayments.createCodCollection = original;
      }
      assert.equal(await ordersOfA(), 0, "không còn đơn dở");
      assert.equal(await cartOfA(), 2, "giỏ còn nguyên");
      assert.equal(await count(tx, `SELECT COUNT(*) AS n FROM shipments s JOIN orders o ON o.order_id = s.order_id WHERE o.user_id = @u`, userParam(f.userA)), 0);
    });

    await check("Đặt đơn COD thành công: đúng số tiền, chờ duyệt, chưa thu", async () => {
      firstOrder = await place(address({ expected_total: 272000, delivery_note: "Gọi trước khi giao", customer_note: "Gói quà giúp mình" }));
      assert.match(firstOrder.order_code, /^ML\d{8}-\d{6}$/);
      assert.equal(firstOrder.order_status, "pending_review");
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
      assert.ok(rows.every((row) => row.design_status === "pending_review"));
      assert.equal(await cartOfA(), 0);
    });

    await check("Trong SQL: có vận chuyển not_ready, thu COD not_collected, lịch sử đầu tiên, thư xác nhận chờ gửi", async () => {
      const o = { o: [sql.Int, firstOrder.order_id] };
      assert.equal((await query(tx, "SELECT status FROM shipments WHERE order_id = @o", o))[0].status, "not_ready");
      assert.equal((await query(tx, "SELECT collection_status FROM cod_collections WHERE order_id = @o", o))[0].collection_status, "not_collected");
      const history = await query(tx, "SELECT to_status, actor_type FROM order_status_history WHERE order_id = @o", o);
      assert.deepEqual([history.length, history[0].to_status, history[0].actor_type], [1, "pending_review", "customer"]);
      const mail = await query(tx, "SELECT kind, status, event_key FROM email_outbox WHERE order_id = @o", o);
      assert.deepEqual([mail.length, mail[0].kind, mail[0].status], [1, "order_confirmation", "pending"]);
      assert.equal(mail[0].event_key, `order:${firstOrder.order_code}:confirmation`);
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
      assert.deepEqual(combo.components.map((c) => c.design_status), ["pending_review", "pending_review"]);
    });

    await check("Đơn có mã voucher: hiện dừng vì voucher của Cường chưa triển khai, không tạo đơn dở", async () => {
      await add({ product_id: 1, quantity: 3, options: { material: "MATERIAL_GLOSSY" }, design_id: f.sp1.designId, version_id: f.sp1.versionId });
      const before = await ordersOfA();
      try {
        await place(address({ voucher_code: "MEMORIA10", expected_total: 0 }));
      } catch (error) {
        assert.ok(["NOT_IMPLEMENTED", "PRICE_CHANGED"].includes(error.code), error.code);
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
