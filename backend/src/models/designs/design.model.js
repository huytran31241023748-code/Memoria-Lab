const database = require("../../config/database");
const { AppError } = require("../../utils/app-error");

async function queryDesign(bind, text, transaction) {
  try {
    const request = transaction
      ? new database.sql.Request(transaction)
      : (await database.getPool()).request();
    bind(request);
    return await request.query(text);
  } catch {
    throw new AppError(
      503,
      "DESIGN_STORAGE_UNAVAILABLE",
      "Dữ liệu thiết kế chưa sẵn sàng. Vui lòng thử lại.",
    );
  }
}

async function productExists({ productId }, transaction) {
  const result = await queryDesign(
    (request) => request.input("product_id", database.sql.Int, productId),
    "SELECT TOP (1) product_id FROM dbo.products WHERE product_id = @product_id;",
    transaction,
  );
  return result.recordset.length > 0;
}

async function insertDesign({ userId, productId, templateId }, transaction) {
  const result = await queryDesign((request) => {
    request.input("user_id", database.sql.Int, userId);
    request.input("product_id", database.sql.Int, productId);
    request.input("template_id", database.sql.VarChar(50), templateId);
  }, `
    INSERT INTO dbo.designs (user_id, product_id, template_id)
    OUTPUT INSERTED.design_id
    VALUES (@user_id, @product_id, @template_id);
  `, transaction);
  return result.recordset[0];
}

async function findOwnedDesignForUpdate({ designId, userId }, transaction) {
  const result = await queryDesign((request) => {
    request.input("design_id", database.sql.Int, designId);
    request.input("user_id", database.sql.Int, userId);
  }, `
    SELECT d.design_id, d.user_id, d.product_id, d.template_id,
      d.combo_group_id, u.display_name AS owner_name
    FROM dbo.designs AS d WITH (UPDLOCK, HOLDLOCK)
    JOIN dbo.users AS u ON u.user_id = d.user_id
    WHERE d.design_id = @design_id AND d.user_id = @user_id;
  `, transaction);
  return result.recordset[0] || null;
}

async function updateDesignTimestamp({ designId }, transaction) {
  await queryDesign((request) => {
    request.input("design_id", database.sql.Int, designId);
  }, `
    UPDATE dbo.designs
    SET updated_at = SYSUTCDATETIME()
    WHERE design_id = @design_id;
  `, transaction);
}

async function getOwnedDesign({ designId, userId }) {
  const result = await queryDesign((request) => {
    request.input("design_id", database.sql.Int, designId);
    request.input("user_id", database.sql.Int, userId);
  }, `
    SELECT
      d.design_id, d.user_id, d.product_id, d.template_id,
      u.display_name AS owner_name,
      v.version_id, v.version_no, v.canvas_json, v.preview_url, v.png_url
    FROM dbo.designs AS d
    JOIN dbo.users AS u ON u.user_id = d.user_id
    OUTER APPLY (
      SELECT TOP (1) version_id, version_no, canvas_json, preview_url, png_url
      FROM dbo.design_versions
      WHERE design_id = d.design_id
      ORDER BY version_no DESC
    ) AS v
    WHERE d.design_id = @design_id AND d.user_id = @user_id;
  `);
  return result.recordset[0] || null;
}

module.exports = {
  productExists,
  insertDesign,
  findOwnedDesignForUpdate,
  updateDesignTimestamp,
  getOwnedDesign,
};
