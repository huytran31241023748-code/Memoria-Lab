const db = require("../payments/db-session.model");
// Quyên: đọc giỏ của một tài khoản và tra dữ liệu tham chiếu khi thêm vào giỏ.
// Chỉ đọc (SELECT) các bảng của module khác: products/product_options (Kim Anh), designs/design_versions/
// combo_groups (Vanh), memories (Huy), files (Yến). Không ghi vào các bảng đó.

const sql = db.sql;

async function findProduct({ productId }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("productId", sql.Int, productId);
  const result = await request.query(`
    SELECT product_id, name, base_price, is_active FROM products WHERE product_id = @productId`);
  return result.recordset[0] || null;
}

// Toàn bộ lựa chọn và giá trị của một sản phẩm (kể cả đã tắt) để service tự quyết định hợp lệ hay không.
async function findProductOptions({ productId }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("productId", sql.Int, productId);
  const result = await request.query(`
    SELECT o.product_id, o.option_code, o.label AS option_label, o.is_active AS option_active,
           v.value_code, v.label AS value_label, v.surcharge, v.is_active AS value_active
    FROM product_options o
    LEFT JOIN product_option_values v ON v.product_id = o.product_id AND v.option_code = o.option_code
    WHERE o.product_id = @productId`);
  return result.recordset;
}

// Thiết kế + phiên bản thuộc đúng khách và đúng sản phẩm, kèm thông tin hai file (xem trước, in)
// và thành phần mà mẫu (template) của phiên bản được gắn trong template_products.
// Trả dữ liệu thô; service quyết định file có dùng được không (đúng loại, ready, đúng chủ, chưa xóa).
async function findOwnedDesignVersion(data, transaction) {
  const request = await db.createRequest(transaction);
  request.input("userId", sql.Int, data.userId);
  request.input("productId", sql.Int, data.productId);
  request.input("designId", sql.Int, data.designId);
  request.input("versionId", sql.Int, data.versionId);
  const result = await request.query(`
    SELECT d.design_id, d.product_id, d.combo_group_id, v.version_id, v.template_id, v.physical_size,
           v.preview_file_id, pf.purpose AS preview_purpose, pf.status AS preview_status,
           pf.user_id AS preview_owner, pf.deleted_at AS preview_deleted_at,
           v.print_file_id, rf.purpose AS print_purpose, rf.status AS print_status,
           rf.user_id AS print_owner, rf.deleted_at AS print_deleted_at,
           tp.component_nos
    FROM designs d
    JOIN design_versions v ON v.design_id = d.design_id
    LEFT JOIN files pf ON pf.file_id = v.preview_file_id
    LEFT JOIN files rf ON rf.file_id = v.print_file_id
    OUTER APPLY (
      SELECT STRING_AGG(CAST(t.component_no AS VARCHAR(3)), ',') AS component_nos
      FROM template_products t
      WHERE t.template_id = v.template_id AND t.product_id = d.product_id
    ) tp
    WHERE d.design_id = @designId AND v.version_id = @versionId
      AND d.user_id = @userId AND d.product_id = @productId`);
  return result.recordset[0] || null;
}

// Quy cách từng thành phần của sản phẩm (SP8: 1 = photostrip 5x15cm, 2 = ảnh khung 10x15cm).
async function findProductComponents({ productId }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("productId", sql.Int, productId);
  const result = await request.query(`
    SELECT component_no, name, physical_size FROM product_components WHERE product_id = @productId ORDER BY component_no`);
  return result.recordset;
}

async function findOwnedComboGroup({ userId, comboGroupId }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("userId", sql.Int, userId);
  request.input("comboGroupId", sql.Int, comboGroupId);
  const result = await request.query(`
    SELECT combo_group_id FROM combo_groups WHERE combo_group_id = @comboGroupId AND user_id = @userId`);
  return result.recordset[0] || null;
}

async function findOwnedMemory({ userId, memoryId }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("userId", sql.Int, userId);
  request.input("memoryId", sql.Int, memoryId);
  const result = await request.query(`
    SELECT memory_id, design_id, share_status, locked_reason
    FROM memories WHERE memory_id = @memoryId AND owner_user_id = @userId`);
  return result.recordset[0] || null;
}

// Các dòng giỏ của khách, kèm tên/giá/thông số hiện hành, ảnh chính của sản phẩm và tình trạng hai file
// (xem trước, in) của phiên bản thiết kế đang gắn để giỏ biết dòng đã hoàn thiện chưa (QUY TẮC 8.2).
// lock = true (lúc tạo đơn): khóa các dòng giỏ tới hết transaction để hai lần bấm đặt hàng không cùng dùng một giỏ.
const FILE_COLUMNS = (alias, prefix) => `
           ${alias}.purpose AS ${prefix}_purpose, ${alias}.status AS ${prefix}_status,
           ${alias}.user_id AS ${prefix}_owner, ${alias}.deleted_at AS ${prefix}_deleted_at`;

async function findOwnedCart({ userId, lock = false }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("userId", sql.Int, userId);
  const hint = lock ? "WITH (UPDLOCK, HOLDLOCK)" : "";
  const result = await request.query(`
    DECLARE @price_at DATETIME2(7) = SYSUTCDATETIME();
    SELECT c.cart_item_id, c.product_id, p.name AS product_name, p.base_price, p.is_active AS product_active,
           sale.sale_price, sale.campaign_id,
           p.specs_json, c.options_json, c.quantity, c.design_id, c.version_id, c.combo_group_id, c.preview_file_id,
           c.memory_id, c.personal_note, c.created_at, c.updated_at, img.image_path,
           v.preview_file_id AS version_preview_file_id, v.print_file_id, ${FILE_COLUMNS("pf", "preview")},
           ${FILE_COLUMNS("rf", "print")}
    FROM cart_items c ${hint}
    JOIN products p ON p.product_id = c.product_id
    OUTER APPLY dbo.memoria_product_sale(p.product_id, p.base_price, @price_at) sale
    LEFT JOIN design_versions v ON v.design_id = c.design_id AND v.version_id = c.version_id
    LEFT JOIN files pf ON pf.file_id = v.preview_file_id
    LEFT JOIN files rf ON rf.file_id = v.print_file_id
    OUTER APPLY (
      SELECT TOP (1) i.image_path FROM product_images i
      WHERE i.product_id = c.product_id AND i.role = 'main' ORDER BY i.sort_no
    ) img
    WHERE c.user_id = @userId
    ORDER BY c.created_at, c.cart_item_id`);
  return result.recordset;
}

async function findOwnedCartComponents({ userId }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("userId", sql.Int, userId);
  const result = await request.query(`
    SELECT k.cart_item_id, k.component_no, k.design_id, k.version_id, v.preview_file_id, v.print_file_id,
           ${FILE_COLUMNS("pf", "preview")}, ${FILE_COLUMNS("rf", "print")}
    FROM cart_item_components k
    JOIN cart_items c ON c.cart_item_id = k.cart_item_id
    JOIN design_versions v ON v.design_id = k.design_id AND v.version_id = k.version_id
    LEFT JOIN files pf ON pf.file_id = v.preview_file_id
    LEFT JOIN files rf ON rf.file_id = v.print_file_id
    WHERE c.user_id = @userId
    ORDER BY k.cart_item_id, k.component_no`);
  return result.recordset;
}

// Lựa chọn của các sản phẩm đang có trong giỏ, để tính phụ thu theo giá hiện hành.
async function findOptionsForCart({ userId }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("userId", sql.Int, userId);
  const result = await request.query(`
    SELECT o.product_id, o.option_code, o.label AS option_label, o.is_active AS option_active,
           v.value_code, v.label AS value_label, v.surcharge, v.is_active AS value_active
    FROM product_options o
    LEFT JOIN product_option_values v ON v.product_id = o.product_id AND v.option_code = o.option_code
    WHERE o.product_id IN (SELECT DISTINCT product_id FROM cart_items WHERE user_id = @userId)`);
  return result.recordset;
}

module.exports = {
  findProduct,
  findProductOptions,
  findOwnedDesignVersion,
  findProductComponents,
  findOwnedComboGroup,
  findOwnedMemory,
  findOwnedCart,
  findOwnedCartComponents,
  findOptionsForCart,
};
