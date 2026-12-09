const database = require("../../config/database");
const designModel = require("../../models/designs/design.model");
const versionModel = require("../../models/designs/version.model");
const storage = require("./assets-storage.service");
const validator = require("../../validators/designs/persistence.validator");
const { AppError } = require("../../utils/app-error");

function requireUserId(user) {
  if (!Number.isSafeInteger(user?.id) || user.id < 1) {
    throw new AppError(401, "AUTH_REQUIRED", "Vui lòng đăng nhập để tiếp tục.");
  }
  return user.id;
}

function responseDesign(design, version) {
  return {
    design_id: design.design_id,
    user_id: design.user_id,
    product_id: design.product_id,
    template_id: design.template_id,
    version_id: version.version_id,
    version_number: version.version_no,
    canvas_json: version.canvas_json,
    preview_url: version.preview_url,
    png_url: version.png_url,
    owner: {
      user_id: design.user_id,
      display_name: design.owner_name,
    },
  };
}

function createPersistenceService({
  db = database,
  designs = designModel,
  versions = versionModel,
  assets = storage,
} = {}) {
  async function createDesign(command) {
    const userId = requireUserId(command.user);
    const input = validator.createDesign(command);
    const pool = await db.getPool();
    const transaction = new db.sql.Transaction(pool);
    let started = false;
    let staged;

    try {
      await transaction.begin();
      started = true;
      if (!(await designs.productExists({ productId: input.productId }, transaction))) {
        throw new AppError(404, "PRODUCT_NOT_FOUND", "Không tìm thấy sản phẩm.");
      }
      const design = await designs.insertDesign({
        userId,
        productId: input.productId,
        templateId: input.templateId,
      }, transaction);
      const versionNumber = 1;
      staged = await assets.stageAssets({
        designId: design.design_id,
        versionNumber,
        preview: input.preview,
        png: input.png,
      });
      const version = await versions.insertVersion({
        designId: design.design_id,
        versionNumber,
        canvasJson: input.canvasJson,
        previewUrl: staged.preview_url,
        pngUrl: staged.png_url,
      }, transaction);
      await staged.publish();
      await transaction.commit();
      return responseDesign(
        { ...design, user_id: userId, product_id: input.productId, template_id: input.templateId },
        { ...version, version_no: versionNumber, canvas_json: input.canvasJson,
          preview_url: staged.preview_url, png_url: staged.png_url },
      );
    } catch (error) {
      if (started) {
        try {
          await transaction.rollback();
        } catch {
          console.error("DESIGN_TRANSACTION_ROLLBACK_FAILED");
        }
      }
      if (staged) await staged.discard();
      throw error;
    }
  }

  async function updateDesign(command) {
    const userId = requireUserId(command.user);
    const input = validator.updateDesign(command);
    const pool = await db.getPool();
    const transaction = new db.sql.Transaction(pool);
    let started = false;
    let staged;

    try {
      await transaction.begin();
      started = true;
      const design = await designs.findOwnedDesignForUpdate({
        designId: input.designId,
        userId,
      }, transaction);
      if (!design) throw new AppError(404, "DESIGN_NOT_FOUND", "Không tìm thấy thiết kế.");

      const latest = await versions.findLatestVersion({ designId: input.designId }, transaction);
      if (!latest) {
        throw new AppError(409, "DESIGN_VERSION_MISSING", "Thiết kế chưa có phiên bản hợp lệ.");
      }
      if (latest.version_no >= 2147483647) {
        throw new AppError(409, "DESIGN_VERSION_LIMIT", "Không thể tạo thêm phiên bản thiết kế.");
      }
      const versionNumber = latest.version_no + 1;
      staged = await assets.stageAssets({
        designId: input.designId,
        versionNumber,
        preview: input.preview,
        png: input.png,
      });
      const version = await versions.insertVersion({
        designId: input.designId,
        versionNumber,
        canvasJson: input.canvasJson,
        previewUrl: staged.preview_url,
        pngUrl: staged.png_url,
      }, transaction);
      await designs.updateDesignTimestamp({ designId: input.designId }, transaction);
      await staged.publish();
      await transaction.commit();
      return responseDesign(
        design,
        { ...version, version_no: versionNumber, canvas_json: input.canvasJson,
          preview_url: staged.preview_url, png_url: staged.png_url },
      );
    } catch (error) {
      if (started) {
        try {
          await transaction.rollback();
        } catch {
          console.error("DESIGN_TRANSACTION_ROLLBACK_FAILED");
        }
      }
      if (staged) await staged.discard();
      throw error;
    }
  }

  async function getDesign(command) {
    const userId = requireUserId(command.user);
    const { designId } = validator.getDesign(command);
    const design = await designs.getOwnedDesign({ designId, userId });
    if (!design) throw new AppError(404, "DESIGN_NOT_FOUND", "Không tìm thấy thiết kế.");
    if (!design.version_id || design.version_no === null) {
      throw new AppError(409, "DESIGN_VERSION_MISSING", "Thiết kế chưa có phiên bản hợp lệ.");
    }
    return responseDesign(design, {
      version_id: design.version_id,
      version_no: design.version_no,
      canvas_json: design.canvas_json,
      preview_url: design.preview_url,
      png_url: design.png_url,
    });
  }

  async function getDesignAsset(command) {
    const userId = requireUserId(command.user);
    const input = validator.getDesignAsset(command);
    const version = await versions.findOwnedVersionAsset({
      designId: input.designId,
      userId,
      versionNumber: input.versionNumber,
    });
    if (!version) throw new AppError(404, "DESIGN_ASSET_NOT_FOUND", "Không tìm thấy ảnh thiết kế.");
    const column = input.kind === "preview" ? "preview_url" : "png_url";
    if (version[column] !== assets.urlFor(input.designId, input.versionNumber, input.kind)) {
      throw new AppError(404, "DESIGN_ASSET_NOT_FOUND", "Không tìm thấy ảnh thiết kế.");
    }
    return assets.readAsset(input);
  }

  return { createDesign, getDesign, updateDesign, getDesignAsset };
}

module.exports = { ...createPersistenceService(), createPersistenceService };
