const db = require("../payments/db-session.model");
const { notImplemented } = require("../../utils/app-error");

// Kim Anh: truy vấn tham số hóa; không nhận req/res.

async function findProductVariants({ productId }, transaction) {
  const request = await db.createRequest(transaction);

  request.input("productId", db.sql.Int, productId);

  const result = await request.query(`
    SELECT
      o.product_id,
      o.option_code,
      o.label AS option_label,
      v.value_code,
      v.label AS value_label,
      v.surcharge
    FROM dbo.product_options o
    INNER JOIN dbo.product_option_values v
      ON v.product_id = o.product_id
      AND v.option_code = o.option_code
    WHERE o.product_id = @productId
      AND o.is_active = 1
      AND v.is_active = 1
    ORDER BY o.option_code, v.value_code;
  `);

  return result.recordset;
}

async function saveProductVariant(data, transaction) {
  throw notImplemented("lưu lựa chọn sản phẩm");
}

module.exports = { findProductVariants, saveProductVariant };
