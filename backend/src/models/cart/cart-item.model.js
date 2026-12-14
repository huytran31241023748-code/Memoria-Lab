const db = require("../payments/db-session.model");
// Quyên: truy vấn tham số hóa trên cart_items / cart_item_components. Không nhận req/res.
// Dùng chung bộ tạo request của Vũ Huy (pool/transaction từ lớp kết nối của Yến), không tạo pool riêng.
// Mọi câu lệnh sửa/xóa đều lọc theo user_id để khách chỉ đụng được dòng giỏ của mình.

const sql = db.sql;

// Tìm dòng giỏ trùng khóa nhận diện và khóa dòng đó cho tới hết transaction.
// SP1–SP7: user + sản phẩm + thiết kế + phiên bản + hash(lựa chọn, ghi chú).
// SP8: user + sản phẩm + nhóm combo + hash. Khớp 2 chỉ mục UNIQUE trong create-tables.sql.
// Dòng chưa có ảnh (không thiết kế, không nhóm combo) so bằng IS NULL, khớp chỉ mục UX_cart_single_identity.
async function findSameCartLine(data, transaction) {
  const request = await db.createRequest(transaction);
  request.input("userId", sql.Int, data.userId);
  request.input("productId", sql.Int, data.productId);
  request.input("hash", sql.Binary(32), data.customizationHash);
  let where;
  if (data.comboGroupId) {
    request.input("comboGroupId", sql.Int, data.comboGroupId);
    where = "combo_group_id = @comboGroupId";
  } else if (data.designId) {
    request.input("designId", sql.Int, data.designId);
    request.input("versionId", sql.Int, data.versionId);
    where = "combo_group_id IS NULL AND design_id = @designId AND version_id = @versionId";
  } else {
    where = "combo_group_id IS NULL AND design_id IS NULL AND version_id IS NULL";
  }
  const result = await request.query(`
    SELECT cart_item_id, quantity, memory_id
    FROM cart_items WITH (UPDLOCK, HOLDLOCK)
    WHERE user_id = @userId AND product_id = @productId AND customization_hash = @hash AND ${where}`);
  return result.recordset[0] || null;
}

// Đọc một dòng giỏ thuộc đúng khách và khóa tới hết transaction (dùng khi "Cập nhật vào giỏ").
async function findOwnedLine({ userId, cartItemId }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("userId", sql.Int, userId);
  request.input("cartItemId", sql.Int, cartItemId);
  const result = await request.query(`
    SELECT cart_item_id, product_id, options_json, customization_hash, quantity, design_id, version_id,
           combo_group_id, memory_id, personal_note
    FROM cart_items WITH (UPDLOCK, HOLDLOCK)
    WHERE cart_item_id = @cartItemId AND user_id = @userId`);
  return result.recordset[0] || null;
}

// Gắn thiết kế mới cho đúng dòng giỏ (thêm ảnh cho dòng chưa có ảnh, hoặc thay phiên bản sau khi sửa).
// Chỉ đổi khi khách bấm "Cập nhật vào giỏ" thành công; thoát giữa chừng thì dòng giữ bản cũ (QUY TẮC 8.4).
async function setLineDesign(data, transaction) {
  const request = await db.createRequest(transaction);
  request.input("userId", sql.Int, data.userId);
  request.input("cartItemId", sql.Int, data.cartItemId);
  request.input("designId", sql.Int, data.designId);
  request.input("versionId", sql.Int, data.versionId);
  request.input("comboGroupId", sql.Int, data.comboGroupId);
  request.input("previewFileId", sql.Int, data.previewFileId);
  request.input("memoryId", sql.Int, data.memoryId);
  const result = await request.query(`
    UPDATE cart_items
    SET design_id = @designId, version_id = @versionId, combo_group_id = @comboGroupId,
        preview_file_id = @previewFileId, memory_id = @memoryId, updated_at = SYSUTCDATETIME()
    OUTPUT INSERTED.cart_item_id, INSERTED.quantity
    WHERE cart_item_id = @cartItemId AND user_id = @userId`);
  return result.recordset[0] || null;
}

// Xóa toàn bộ thành phần combo của một dòng (trước khi ghi lại thành phần mới).
async function deleteComponentsOfLine({ cartItemId }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("cartItemId", sql.Int, cartItemId);
  await request.query("DELETE FROM cart_item_components WHERE cart_item_id = @cartItemId");
}

async function findComponentsOfLine({ cartItemId }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("cartItemId", sql.Int, cartItemId);
  const result = await request.query(`
    SELECT component_no, design_id, version_id
    FROM cart_item_components
    WHERE cart_item_id = @cartItemId
    ORDER BY component_no`);
  return result.recordset;
}

async function insertCartItem(data, transaction) {
  const request = await db.createRequest(transaction);
  request.input("userId", sql.Int, data.userId);
  request.input("productId", sql.Int, data.productId);
  request.input("optionsJson", sql.NVarChar(sql.MAX), data.optionsJson);
  request.input("hash", sql.Binary(32), data.customizationHash);
  request.input("quantity", sql.Int, data.quantity);
  request.input("designId", sql.Int, data.designId);
  request.input("versionId", sql.Int, data.versionId);
  request.input("comboGroupId", sql.Int, data.comboGroupId);
  request.input("previewFileId", sql.Int, data.previewFileId);
  request.input("memoryId", sql.Int, data.memoryId);
  request.input("personalNote", sql.NVarChar(1000), data.personalNote);
  const result = await request.query(`
    INSERT INTO cart_items (user_id, product_id, options_json, customization_hash, quantity, design_id, version_id,
                            combo_group_id, preview_file_id, memory_id, personal_note, created_at, updated_at)
    OUTPUT INSERTED.cart_item_id, INSERTED.quantity
    VALUES (@userId, @productId, @optionsJson, @hash, @quantity, @designId, @versionId,
            @comboGroupId, @previewFileId, @memoryId, @personalNote, SYSUTCDATETIME(), SYSUTCDATETIME())`);
  return result.recordset[0];
}

async function insertCartItemComponent(data, transaction) {
  const request = await db.createRequest(transaction);
  request.input("cartItemId", sql.Int, data.cartItemId);
  request.input("componentNo", sql.TinyInt, data.componentNo);
  request.input("designId", sql.Int, data.designId);
  request.input("versionId", sql.Int, data.versionId);
  await request.query(`
    INSERT INTO cart_item_components (cart_item_id, component_no, design_id, version_id)
    VALUES (@cartItemId, @componentNo, @designId, @versionId)`);
}

// Cộng dồn số lượng khi thêm trùng dòng. Không cộng nếu vượt giới hạn kiểu INT (trả null).
async function addQuantity(data, transaction) {
  const request = await db.createRequest(transaction);
  request.input("userId", sql.Int, data.userId);
  request.input("cartItemId", sql.Int, data.cartItemId);
  request.input("add", sql.Int, data.add);
  // Không cộng vượt mức tối đa của một dòng (mặc định 99); vượt thì trả null để service báo lỗi.
  request.input("max", sql.Int, data.max ?? 99);
  const result = await request.query(`
    UPDATE cart_items
    SET quantity = quantity + @add, updated_at = SYSUTCDATETIME()
    OUTPUT INSERTED.cart_item_id, INSERTED.quantity
    WHERE cart_item_id = @cartItemId AND user_id = @userId AND quantity <= @max - @add`);
  return result.recordset[0] || null;
}

// Đổi số lượng của dòng thuộc đúng khách. Trả null nếu không có dòng (không phân biệt "không có" và "của người khác").
async function updateOwnedCartItem(data, transaction) {
  const request = await db.createRequest(transaction);
  request.input("userId", sql.Int, data.userId);
  request.input("cartItemId", sql.Int, data.cartItemId);
  request.input("quantity", sql.Int, data.quantity);
  request.input("optionsJson", sql.NVarChar(sql.MAX), data.optionsJson ?? null);
  request.input("customizationHash", sql.Binary(32), data.customizationHash ?? null);
  request.input("personalNote", sql.NVarChar(1000), data.personalNote ?? null);
  const result = await request.query(`
    UPDATE cart_items
    SET quantity = COALESCE(@quantity, quantity),
        options_json = COALESCE(@optionsJson, options_json),
        customization_hash = COALESCE(@customizationHash, customization_hash),
        personal_note = COALESCE(@personalNote, personal_note),
        updated_at = SYSUTCDATETIME()
    OUTPUT INSERTED.cart_item_id, INSERTED.quantity
    WHERE cart_item_id = @cartItemId AND user_id = @userId`);
  return result.recordset[0] || null;
}

// Xóa dòng thuộc đúng khách cùng thành phần combo (nếu có). Trả số dòng giỏ đã xóa (0 hoặc 1).
async function deleteOwnedCartItem(data, transaction) {
  const request = await db.createRequest(transaction);
  request.input("userId", sql.Int, data.userId);
  request.input("cartItemId", sql.Int, data.cartItemId);
  const result = await request.query(`
    DELETE k FROM cart_item_components k
    JOIN cart_items c WITH (UPDLOCK, HOLDLOCK) ON c.cart_item_id = k.cart_item_id
    WHERE c.cart_item_id = @cartItemId AND c.user_id = @userId;
    DELETE FROM cart_items WHERE cart_item_id = @cartItemId AND user_id = @userId;`);
  const affected = result.rowsAffected;
  return affected[affected.length - 1] || 0;
}

// Xóa các dòng giỏ vừa đặt hàng (kèm thành phần combo) trong transaction tạo đơn.
async function deleteCartLines({ userId, cartItemIds }, transaction) {
  let removed = 0;
  for (const cartItemId of cartItemIds) {
    removed += await deleteOwnedCartItem({ userId, cartItemId }, transaction);
  }
  return removed;
}

module.exports = {
  deleteCartLines,
  findOwnedLine,
  setLineDesign,
  deleteComponentsOfLine,
  findSameCartLine,
  findComponentsOfLine,
  insertCartItem,
  insertCartItemComponent,
  addQuantity,
  updateOwnedCartItem,
  deleteOwnedCartItem,
};
