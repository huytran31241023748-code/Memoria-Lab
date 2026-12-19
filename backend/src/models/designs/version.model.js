const database = require("../../config/database");
const { AppError } = require("../../utils/app-error");
// Các marker canvas cũ dùng ID có dấu gạch nối; chỉ chuẩn hóa alias của seed đã biết.
// Giữ nguyên mã danh mục tùy chỉnh và cấu hình canvas JSON đã lưu.
const seededStickerAliases = new Map(require('../../../../assets/studio/manifest.json').assets
  .filter(asset => asset.type === 'sticker' && asset.code.startsWith('stk_'))
  .map(asset => [asset.code.slice(4).replaceAll('_', '-'), asset.code]));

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

async function linkBackground(background, versionId, transaction) {
  const url = background.value;
  const upload = /^\/api\/assets\/asset\/([1-9]\d{0,9})\/media$/.exec(url);
  const isStatic = /^\/assets\/studio\/(?:[\w-]+\/)*[\w.-]+\.(?:png|jpe?g|webp|svg)$/i.test(url);
  const assetId = upload ? Number(upload[1]) : null;
  if ((!upload && !isStatic) || assetId > 2147483647) {
    throw new AppError(400, "BACKGROUND_INVALID", "Đường dẫn ảnh nền không hợp lệ.");
  }

  const linked = await queryVersion(request => {
    request.input("version_id", database.sql.Int, versionId);
    request.input("asset_id", database.sql.Int, assetId);
    request.input("path", database.sql.NVarChar(512), isStatic ? url.slice(1) : null);
  }, `
    WITH candidates AS (
      SELECT a.*, COUNT(*) OVER () AS matches
      FROM dbo.assets a WITH (UPDLOCK,HOLDLOCK)
      WHERE a.type='background' AND
        ((a.asset_id=@asset_id AND a.file_id IS NOT NULL) OR
         (a.file_id IS NULL AND a.public_path COLLATE Latin1_General_100_BIN2=@path))
    )
    INSERT INTO dbo.design_version_assets(version_id,asset_id)
    OUTPUT INSERTED.asset_id
    SELECT @version_id,a.asset_id FROM candidates a
    JOIN dbo.design_versions v ON v.version_id=@version_id
    JOIN dbo.designs d ON d.design_id=v.design_id
    WHERE a.matches=1 AND a.is_active=1 AND a.license_status='confirmed'
      AND (a.file_id IS NULL OR EXISTS (
        SELECT 1 FROM dbo.files f WITH (HOLDLOCK)
        WHERE f.file_id=a.file_id AND f.purpose='studio_asset' AND f.status='ready'
          AND f.deleted_at IS NULL AND f.size_bytes>0 AND f.mime_type IN ('image/png','image/jpeg','image/webp')
      ))
      AND (NOT EXISTS (SELECT 1 FROM dbo.asset_products m WITH (HOLDLOCK) WHERE m.asset_id=a.asset_id)
        OR EXISTS (
          SELECT 1 FROM dbo.asset_products m WITH (HOLDLOCK)
          JOIN dbo.template_products tp ON tp.template_id=v.template_id
            AND tp.product_id=m.product_id AND tp.component_no=m.component_no
          WHERE m.asset_id=a.asset_id AND m.product_id=d.product_id
        ));
  `, transaction);
  if (linked.recordset.length !== 1) {
    throw new AppError(409, "BACKGROUND_UNAVAILABLE", "Nền không còn khả dụng cho sản phẩm này. Vui lòng chọn nền khác.");
  }
}

function uploadedFonts(layers = []) {
  const fonts = [];
  for (const family of new Set(layers.map(layer => layer.font_family))) {
    if (!family?.startsWith("MLFont_")) continue;
    const match = /^MLFont_([1-9]\d{0,9})_([1-9]\d{0,9})$/.exec(family);
    if (!match || Number(match[1]) > 2147483647 || Number(match[2]) > 2147483647) {
      throw new AppError(400, "FONT_INVALID", "Tham chiếu phông chữ không hợp lệ.");
    }
    fonts.push({ asset_id: Number(match[1]), file_id: Number(match[2]) });
  }
  return fonts;
}

async function linkFonts(fonts, versionId, transaction) {
  const result = await queryVersion(request => {
    request.input("version_id", database.sql.Int, versionId);
    request.input("fonts", database.sql.NVarChar(database.sql.MAX), JSON.stringify(fonts));
  }, `
    INSERT INTO dbo.design_version_assets(version_id,asset_id)
    OUTPUT INSERTED.asset_id
    SELECT @version_id,a.asset_id
    FROM OPENJSON(@fonts) WITH (asset_id int, file_id int) ref
    JOIN dbo.assets a WITH (UPDLOCK,HOLDLOCK) ON a.asset_id=ref.asset_id AND a.file_id=ref.file_id
    JOIN dbo.files f WITH (HOLDLOCK) ON f.file_id=a.file_id
    JOIN dbo.design_versions v ON v.version_id=@version_id
    JOIN dbo.designs d ON d.design_id=v.design_id
    WHERE a.type='font' AND a.license_status='confirmed'
      AND f.purpose='studio_asset' AND f.status='ready' AND f.deleted_at IS NULL
      AND f.size_bytes>0 AND f.mime_type IN ('font/ttf','font/otf')
      AND (a.is_active=1 OR EXISTS (
        SELECT 1 FROM dbo.design_version_assets h
        JOIN dbo.design_versions old ON old.version_id=h.version_id
        WHERE h.asset_id=a.asset_id AND old.design_id=v.design_id AND old.version_no<v.version_no
      ))
      AND (NOT EXISTS (SELECT 1 FROM dbo.asset_products m WITH (HOLDLOCK) WHERE m.asset_id=a.asset_id)
        OR EXISTS (
          SELECT 1 FROM dbo.asset_products m WITH (HOLDLOCK)
          JOIN dbo.template_products tp ON tp.template_id=v.template_id
            AND tp.product_id=m.product_id AND tp.component_no=m.component_no
          WHERE m.asset_id=a.asset_id AND m.product_id=d.product_id
        ));
  `, transaction);
  if (result.recordset.length !== fonts.length) {
    throw new AppError(409, "FONT_UNAVAILABLE", "Phông chữ đã thay đổi hoặc không còn khả dụng. Hãy chọn lại phông chữ.");
  }
}

async function insertVersion({
  designId,
  userId,
  versionNo,
  templateId,
  physicalSize,
  canvasConfigJson,
  previewFileId,
  printFileId,
}, transaction) {
  const config = JSON.parse(canvasConfigJson);
  const fonts = uploadedFonts(config.text_layers);
  if ((fonts.length || config.background?.type === "image") && !transaction) {
    throw new AppError(500, "TRANSACTION_REQUIRED", "Lưu tài nguyên thiết kế cần giao dịch.");
  }
  const result = await queryVersion((request) => {
    request.input("design_id", database.sql.Int, designId);
    request.input("user_id", database.sql.Int, userId);
    request.input("version_no", database.sql.Int, versionNo);
    request.input("template_id", database.sql.Int, templateId);
    request.input("physical_size", database.sql.VarChar(20), physicalSize);
    request.input("canvas_config_json", database.sql.NVarChar(database.sql.MAX), canvasConfigJson);
    request.input("preview_file_id", database.sql.Int, previewFileId);
    request.input("print_file_id", database.sql.Int, printFileId);
  }, `
    INSERT INTO dbo.design_versions (
      design_id, user_id, version_no, template_id, physical_size,
      canvas_config_json, preview_file_id, print_file_id
    )
    OUTPUT INSERTED.version_id, INSERTED.created_at
    VALUES (
      @design_id, @user_id, @version_no, @template_id, @physical_size,
      @canvas_config_json, @preview_file_id, @print_file_id
    );
  `, transaction);
  const version = result.recordset[0];
  for (const source of (config.source_images || []).filter((image) => image.file_id !== null)) {
    await queryVersion((request) => {
      request.input("design_id", database.sql.Int, designId);
      request.input("user_id", database.sql.Int, userId);
      request.input("version_id", database.sql.Int, version.version_id);
      request.input("file_id", database.sql.Int, source.file_id);
      request.input("slot_index", database.sql.Int, source.slot_index);
      request.input("filter_name", database.sql.VarChar(30), source.filter);
    }, `INSERT INTO dbo.design_version_files(design_id,version_id,user_id,file_id,slot_index,filter_name)
      VALUES(@design_id,@version_id,@user_id,@file_id,@slot_index,@filter_name)`, transaction);
  }
  const stickerCodes = [...new Set((config.text_layers || [])
    .map(layer => /^\[\[sticker:([A-Za-z0-9_-]{2,64})\]\]$/.exec(layer.content || '')?.[1])
    .filter(Boolean).map(code => seededStickerAliases.get(code) || code))];
  const stickerIds = [...new Set((config.sticker_layers || []).map(layer => layer.asset_id))];
  if (stickerCodes.length || stickerIds.length) {
    await queryVersion(request => {
      request.input('version_id', database.sql.Int, version.version_id);
      request.input('codes', database.sql.NVarChar(database.sql.MAX), JSON.stringify(stickerCodes));
      request.input('ids', database.sql.NVarChar(database.sql.MAX), JSON.stringify(stickerIds));
    }, `INSERT INTO dbo.design_version_assets(version_id,asset_id)
      SELECT @version_id,a.asset_id FROM dbo.assets a WITH (UPDLOCK,HOLDLOCK)
      WHERE a.type='sticker' AND a.is_active=1 AND a.license_status='confirmed'
        AND (a.code IN (SELECT value FROM OPENJSON(@codes))
          OR a.asset_id IN (SELECT TRY_CONVERT(INT,value) FROM OPENJSON(@ids)));`, transaction);
  }
  if (config.background?.type === "image") {
    await linkBackground(config.background, version.version_id, transaction);
  }
  if (fonts.length) await linkFonts(fonts, version.version_id, transaction);
  return version;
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
    SELECT TOP (1) version_id, version_no, template_id, physical_size,
      canvas_config_json, preview_file_id, print_file_id
    FROM dbo.design_versions WITH (UPDLOCK, HOLDLOCK)
    WHERE design_id = @design_id AND version_id = @version_id;
  `, transaction);
  return result.recordset[0] || null;
}

async function listVersionSourceFiles({ designId, versionId, userId }, transaction) {
  const result = await queryVersion((request) => {
    request.input("design_id", database.sql.Int, designId);
    request.input("version_id", database.sql.Int, versionId);
    request.input("user_id", database.sql.Int, userId);
  }, `
    SELECT svf.slot_index, svf.file_id, svf.filter_name
    FROM dbo.design_version_files AS svf
    JOIN dbo.files AS f ON f.file_id = svf.file_id AND f.user_id = @user_id
    WHERE svf.design_id = @design_id AND svf.version_id = @version_id
      AND svf.user_id = @user_id AND f.purpose = 'source' AND f.deleted_at IS NULL
    ORDER BY svf.slot_index;
  `, transaction);
  return result.recordset;
}

async function findOrderReferences({ designId, versionId }, transaction) {
  const result = await queryVersion((request) => {
    request.input("design_id", database.sql.Int, designId);
    request.input("version_id", database.sql.Int, versionId);
  }, `
    SELECT TOP (1) refs.order_item_id
    FROM (
      SELECT oi.order_item_id
      FROM dbo.order_items AS oi WITH (UPDLOCK, HOLDLOCK)
      WHERE oi.design_id = @design_id AND oi.version_id = @version_id
      UNION ALL
      SELECT component.order_item_id
      FROM dbo.order_item_components AS component WITH (UPDLOCK, HOLDLOCK)
      WHERE component.design_id = @design_id AND component.version_id = @version_id
      UNION ALL
      SELECT history.order_item_id
      FROM dbo.order_item_version_history AS history WITH (UPDLOCK, HOLDLOCK)
      JOIN dbo.order_items AS oi ON oi.order_item_id = history.order_item_id
      WHERE oi.design_id = @design_id
        AND (history.old_version_id = @version_id OR history.new_version_id = @version_id)
    ) AS refs;
  `, transaction);
  return result.recordset.length > 0;
}

async function attachExportFiles({
  designId,
  versionId,
  previewFileId,
  printFileId,
}, transaction) {
  const result = await queryVersion((request) => {
    request.input("design_id", database.sql.Int, designId);
    request.input("version_id", database.sql.Int, versionId);
    request.input("preview_file_id", database.sql.Int, previewFileId);
    request.input("print_file_id", database.sql.Int, printFileId);
  }, `
    UPDATE dbo.design_versions
    SET preview_file_id = @preview_file_id, print_file_id = @print_file_id
    OUTPUT INSERTED.version_id, INSERTED.version_no, INSERTED.template_id,
      INSERTED.physical_size, INSERTED.canvas_config_json,
      INSERTED.preview_file_id, INSERTED.print_file_id
    WHERE design_id = @design_id AND version_id = @version_id
      AND preview_file_id IS NULL AND print_file_id IS NULL;
  `, transaction);
  return result.recordset[0] || null;
}

async function findPaidOrderReference({ designId, versionId, userId }) {
  const result = await queryVersion(request => {
    request.input('design_id', database.sql.Int, designId);
    request.input('version_id', database.sql.Int, versionId);
    request.input('user_id', database.sql.Int, userId);
  }, `SELECT TOP (1) oi.order_item_id FROM dbo.order_items oi
      JOIN dbo.orders o ON o.order_id=oi.order_id
      WHERE o.user_id=@user_id AND o.payment_status='paid' AND (
        (oi.design_id=@design_id AND oi.version_id=@version_id)
        OR EXISTS (SELECT 1 FROM dbo.order_item_components c WHERE c.order_item_id=oi.order_item_id
          AND c.design_id=@design_id AND c.version_id=@version_id));`);
  return result.recordset.length > 0;
}

module.exports = {
  findPaidOrderReference,
  insertVersion,
  findLatestVersion,
  findVersionByPair,
  listVersionSourceFiles,
  findOrderReferences,
  attachExportFiles,
};
