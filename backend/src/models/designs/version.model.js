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
  versionNo,
  templateId,
  physicalSize,
  canvasConfigJson,
  previewFileId,
  printFileId,
}, transaction) {
  const result = await queryVersion((request) => {
    request.input("design_id", database.sql.Int, designId);
    request.input("version_no", database.sql.Int, versionNo);
    request.input("template_id", database.sql.Int, templateId);
    request.input("physical_size", database.sql.VarChar(20), physicalSize);
    request.input("canvas_config_json", database.sql.NVarChar(database.sql.MAX), canvasConfigJson);
    request.input("preview_file_id", database.sql.Int, previewFileId);
    request.input("print_file_id", database.sql.Int, printFileId);
  }, `
    INSERT INTO dbo.design_versions (
      design_id, version_no, template_id, physical_size,
      canvas_config_json, preview_file_id, print_file_id
    )
    OUTPUT INSERTED.version_id, INSERTED.created_at
    VALUES (
      @design_id, @version_no, @template_id, @physical_size,
      @canvas_config_json, @preview_file_id, @print_file_id
    );
  `, transaction);
  return result.recordset[0];
}

async function findLatestVersion({ designId }, transaction) {
  const result = await queryVersion((request) => {
    request.input("design_id", database.sql.Int, designId);
  }, `
    SELECT TOP (1) version_id, version_no, template_id, physical_size,
      canvas_config_json, preview_file_id, print_file_id
    FROM dbo.design_versions WITH (UPDLOCK, HOLDLOCK)
    WHERE design_id = @design_id
    ORDER BY version_no DESC;
  `, transaction);
  return result.recordset[0] || null;
}

async function findVersionByPair({ designId, versionId }, transaction) {
  const result = await queryVersion((request) => {
    request.input("design_id", database.sql.Int, designId);
    request.input("version_id", database.sql.Int, versionId);
  }, `
    SELECT TOP (1) version_id, version_no
    FROM dbo.design_versions WITH (UPDLOCK, HOLDLOCK)
    WHERE design_id = @design_id AND version_id = @version_id;
  `, transaction);
  return result.recordset[0] || null;
}

module.exports = { insertVersion, findLatestVersion, findVersionByPair };
