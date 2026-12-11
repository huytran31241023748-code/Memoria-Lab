// Quyên: kiểm thử giỏ hàng với SQL Server THẬT trên database thử của máy cá nhân.
// Cách chạy (tại thư mục gốc repo): node --env-file=backend/.env backend/scripts/test-cart-local.js
// - Tự tạo dữ liệu thử (2 khách, file, mẫu, thiết kế, combo, trang kỷ niệm) trong MỘT transaction,
//   chạy các ca kiểm thử qua service giỏ hàng, rồi ROLLBACK: database không còn dữ liệu thử nào.
// - Không chạy trên Azure chung: chỉ cho phép SQL_SERVER là localhost/127.0.0.1.
// - Cần database đã chạy create-tables.sql, seed.sql (8 sản phẩm, lựa chọn, phụ thu)
//   và migration 009-cart-lines-without-design.sql (giỏ nhận dòng chưa có ảnh, SP7 chưa cần trang kỷ niệm).
const assert = require("node:assert/strict");
const { getPool, closePool, sql } = require("../src/config/database");
const { getCart } = require("../src/services/cart/read.service");
const { addCartItem, updateCartItem, removeCartItem } = require("../src/services/cart/items.service");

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
    console.log(`  LỖI   ${name}\n        ${error.message}`);
  }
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
  console.log(`Kiểm thử giỏ hàng trên database ${process.env.SQL_DATABASE} (toàn bộ dữ liệu thử sẽ được hoàn tác).`);
  try {
    const f = await createFixtures(tx);
    const A = { id: f.userA, role: "customer" };
    const B = { id: f.userB, role: "customer" };
    const add = (user, body) => addCartItem({ user, body, transaction: tx });
    const sp1Body = (extra = {}) => ({
      product_id: 1, quantity: 1, options: { material: "MATERIAL_GLOSSY" },
      design_id: f.sp1.designId, version_id: f.sp1.versionId, ...extra,
    });
    let sp1ItemId;
    let comboItemId;

    await check("Giỏ mới của khách A trống", async () => {
      const cart = await getCart({ user: A, transaction: tx });
      assert.equal(cart.items.length, 0);
      assert.equal(cart.subtotal, 0);
    });
    await check("Thêm SP1 (2 cái): giá 89.000đ lấy từ bảng sản phẩm, không nhận giá gửi lên", async () => {
      const result = await add(A, { ...sp1Body({ quantity: 2 }), price: 1000 });
      sp1ItemId = result.cart_item_id;
      const line = result.cart.items[0];
      assert.equal(line.unit_price, 89000);
      assert.equal(line.line_total, 178000);
      assert.equal(line.preview_file_id, f.sp1.preview);
    });
    await check("Thêm lại đúng SP1 đó (3 cái): cộng dồn thành 5, vẫn 1 dòng", async () => {
      const result = await add(A, sp1Body({ quantity: 3 }));
      assert.equal(result.merged, true);
      assert.equal(result.cart.items.length, 1);
      assert.equal(result.cart.items[0].quantity, 5);
    });
    await check("SP1 thiết kế khác thì thành dòng riêng", async () => {
      const result = await add(A, sp1Body({ design_id: f.sp1Other.designId, version_id: f.sp1Other.versionId }));
      assert.equal(result.cart.items.length, 2);
    });
    await check("SP1 cùng thiết kế nhưng khác ghi chú thì thành dòng riêng", async () => {
      const result = await add(A, sp1Body({ personal_note: "In đậm tên" }));
      assert.equal(result.cart.items.length, 3);
    });
    await check("SP5 phong bì kraft: (69.000 + 5.000) × 2 = 148.000đ", async () => {
      const result = await add(A, {
        product_id: 5, quantity: 2, options: { envelope: "CARD_ENVELOPE_KRAFT" },
        design_id: f.sp5.designId, version_id: f.sp5.versionId,
      });
      const line = result.cart.items.find((item) => item.product_id === 5);
      assert.equal(line.surcharge_per_unit, 5000);
      assert.equal(line.line_total, 148000);
    });
    await check("File in bị lỗi sau khi lưu thiết kế: vẫn vào giỏ nhưng dòng 'Kiểm tra lại', không được chọn thanh toán", async () => {
      const printOf = { v: [sql.Int, f.sp1Other.versionId] };
      await query(tx, "UPDATE files SET status = 'failed' WHERE file_id = (SELECT print_file_id FROM design_versions WHERE version_id = @v)", printOf);
      try {
        const cart = await getCart({ user: A, transaction: tx });
        const line = cart.items.find((item) => item.version_id === f.sp1Other.versionId);
        assert.equal(line.status, "invalid");
        assert.equal(line.checkout_eligible, false);
      } finally {
        await query(tx, "UPDATE files SET status = 'ready' WHERE file_id = (SELECT print_file_id FROM design_versions WHERE version_id = @v)", printOf);
      }
    });
    await check("Combo SP8 đảo thành phần (khung ở vị trí photostrip) bị từ chối", () =>
      expectError(add(A, {
        product_id: 8, quantity: 1, options: { gift_box: "COMBO_GIFTBOX_KRAFT" }, combo_group_id: f.comboGroupId,
        components: [
          { component_no: 1, design_id: f.comboFrame.designId, version_id: f.comboFrame.versionId },
          { component_no: 2, design_id: f.comboStrip.designId, version_id: f.comboStrip.versionId },
        ],
      }), 400, "CART_COMBO_COMPONENT_MISMATCH"));
    await check("Combo SP8 + hộp quà: 1 dòng, 2 thành phần, (249.000 + 20.000) × 1 = 269.000đ", async () => {
      const result = await add(A, {
        product_id: 8, quantity: 1, options: { gift_box: "COMBO_GIFTBOX_KRAFT" }, combo_group_id: f.comboGroupId,
        components: [
          { component_no: 1, design_id: f.comboStrip.designId, version_id: f.comboStrip.versionId },
          { component_no: 2, design_id: f.comboFrame.designId, version_id: f.comboFrame.versionId },
        ],
      });
      comboItemId = result.cart_item_id;
      const line = result.cart.items.find((item) => item.product_id === 8);
      assert.equal(line.line_total, 269000);
      assert.equal(line.components.length, 2);
    });
    await check("SP7 có trang kỷ niệm của đúng thiết kế thì thêm được", async () => {
      const result = await add(A, {
        product_id: 7, quantity: 1, design_id: f.sp7.designId, version_id: f.sp7.versionId, memory_id: f.memoryId,
      });
      assert.equal(result.cart.items.find((item) => item.product_id === 7).memory_id, f.memoryId);
    });
    await check("SP7 chưa có trang kỷ niệm vẫn lưu được vào giỏ (QR cấp khi tạo đơn) — cần migration 009", async () => {
      const result = await add(B, { product_id: 7, quantity: 1 });
      assert.equal(result.cart.items[0].memory_id, null);
      await removeCartItem({ user: B, params: { itemId: String(result.cart_item_id) }, transaction: tx });
    });
    await check("Thêm giỏ chưa có ảnh: dòng 'Chưa có ảnh', không được chọn thanh toán — cần migration 009", async () => {
      const result = await add(B, { product_id: 1, quantity: 1, options: { material: "MATERIAL_GLOSSY" } });
      const line = result.cart.items[0];
      assert.equal(line.design_id, null);
      assert.equal(line.status, "no_photos");
      assert.equal(line.checkout_eligible, false);
      await check("Cập nhật vào giỏ: gắn thiết kế cho dòng chưa có ảnh, không tạo dòng mới", async () => {
        const fOfB = { design_id: f.sp1OfB.designId, version_id: f.sp1OfB.versionId };
        const updated = await updateCartItem({ user: B, params: { itemId: String(result.cart_item_id) }, body: fOfB, transaction: tx });
        assert.equal(updated.cart.items.length, 1);
        assert.equal(updated.cart.items[0].design_id, f.sp1OfB.designId);
        assert.equal(updated.cart.items[0].checkout_eligible, true);
      });
      await removeCartItem({ user: B, params: { itemId: String(result.cart_item_id) }, transaction: tx });
    });
    await check("Dùng thiết kế của khách B để thêm vào giỏ khách A bị từ chối", () =>
      expectError(add(A, sp1Body({ design_id: f.sp1OfB.designId, version_id: f.sp1OfB.versionId })), 404, "CART_DESIGN_NOT_FOUND"));
    await check("Thiết kế chưa có file in: vào giỏ ở trạng thái 'Hoàn thiện', không được chọn thanh toán", async () => {
      const result = await add(A, { product_id: 6, quantity: 1, design_id: f.sp6NoPrint.designId, version_id: f.sp6NoPrint.versionId });
      const line = result.cart.items.find((item) => item.product_id === 6);
      assert.equal(line.status, "not_finalized");
      assert.equal(line.checkout_eligible, false);
      await removeCartItem({ user: A, params: { itemId: String(result.cart_item_id) }, transaction: tx });
    });
    await check("Lựa chọn không có trong bảng sản phẩm bị từ chối", () =>
      expectError(add(A, sp1Body({ options: { material: "VANG_24K" } })), 400, "CART_OPTION_INVALID"));
    await check("Số lượng 0 bị từ chối", () => expectError(add(A, sp1Body({ quantity: 0 })), 400, "CART_QUANTITY_INVALID"));
    await check("Đổi số lượng dòng SP1 thành 12 (không còn trần 10)", async () => {
      const result = await updateCartItem({ user: A, params: { itemId: String(sp1ItemId) }, body: { quantity: 12 }, transaction: tx });
      assert.equal(result.quantity, 12);
    });
    await check("Khách B không đổi được số lượng dòng của khách A", () =>
      expectError(updateCartItem({ user: B, params: { itemId: String(sp1ItemId) }, body: { quantity: 1 }, transaction: tx }), 404, "CART_ITEM_NOT_FOUND"));
    await check("Khách B không xóa được dòng của khách A", () =>
      expectError(removeCartItem({ user: B, params: { itemId: String(comboItemId) }, transaction: tx }), 404, "CART_ITEM_NOT_FOUND"));
    await check("Khách B đọc giỏ của mình thì không thấy dòng nào của khách A", async () => {
      const cart = await getCart({ user: B, transaction: tx });
      assert.equal(cart.items.length, 0);
    });
    await check("Xóa dòng combo: mất cả dòng và 2 thành phần trong cart_item_components", async () => {
      const result = await removeCartItem({ user: A, params: { itemId: String(comboItemId) }, transaction: tx });
      assert.equal(result.removed, true);
      const left = await query(tx, "SELECT COUNT(*) AS n FROM cart_item_components WHERE cart_item_id = @id", { id: [sql.Int, comboItemId] });
      assert.equal(left[0].n, 0);
    });
    await check("Đọc lại giỏ (như tải lại trang): còn 5 dòng, tạm tính đúng", async () => {
      const cart = await getCart({ user: A, transaction: tx });
      assert.equal(cart.items.length, 5);
      // SP1 12 cái + SP1 khác 1 + SP1 ghi chú 1 = 14 × 89.000; SP5 148.000; SP7 119.000
      assert.equal(cart.subtotal, 14 * 89000 + 148000 + 119000);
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
