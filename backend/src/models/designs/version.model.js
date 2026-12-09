const database = require("../../config/database");
const { AppError } = require("../../utils/app-error");

async function queryVersion(bind, text, transaction) {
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
      "Dữ liệu phiên bản thiết kế chưa sẵn sàng. Vui lòng thử lại.",
    );
  }
}

async function insertVersion({
  designId,
  versionNumber,
  canvasJson,
  previewUrl,
  pngUrl,
}, transaction) {
  const result = await queryVersion((request) => {
    request.input("design_id", database.sql.Int, designId);
    request.input("version_no", database.sql.Int, versionNumber);
    request.input("canvas_json", database.sql.NVarChar(database.sql.MAX), canvasJson);
    request.input("preview_url", database.sql.VarChar(255), previewUrl);
    request.input("png_url", database.sql.VarChar(255), pngUrl);
  }, `
    INSERT INTO dbo.design_versions (
      design_id, version_no, canvas_json, preview_url, png_url
    )
    OUTPUT INSERTED.version_id
    VALUES (@design_id, @version_no, @canvas_json, @preview_url, @png_url);
  `, transaction);
  return result.recordset[0];
}

async function findLatestVersion({ designId }, transaction) {
  const result = await queryVersion((request) => {
    request.input("design_id", database.sql.Int, designId);
  }, `
    SELECT TOP (1) version_id, version_no, canvas_json, preview_url, png_url
    FROM dbo.design_versions WITH (UPDLOCK, HOLDLOCK)
    WHERE design_id = @design_id
    ORDER BY version_no DESC;
  `, transaction);
  return result.recordset[0] || null;
}

async function findOwnedVersionAsset({ designId, userId, versionNumber }) {
  const result = await queryVersion((request) => {
    request.input("design_id", database.sql.Int, designId);
    request.input("user_id", database.sql.Int, userId);
    request.input("version_no", database.sql.Int, versionNumber);
  }, `
    SELECT v.version_no, v.preview_url, v.png_url
    FROM dbo.design_versions AS v
    JOIN dbo.designs AS d ON d.design_id = v.design_id
    WHERE d.design_id = @design_id
      AND d.user_id = @user_id
      AND v.version_no = @version_no;
  `);
  return result.recordset[0] || null;
}

module.exports = { insertVersion, findLatestVersion, findOwnedVersionAsset };
