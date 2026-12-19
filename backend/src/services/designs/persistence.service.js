const { isConfirmedObjectFailure } = require("../uploads/r2-storage.service");
const database = require("../../config/database");
const designModel = require("../../models/designs/design.model");
const versionModel = require("../../models/designs/version.model");
const fileModel = require("../../models/uploads/file.model");
const validator = require("../../validators/designs/persistence.validator");
const storage = require("../uploads/r2-storage.service");
const { AppError } = require("../../utils/app-error");

function requireUserId(user) {
  if (!Number.isSafeInteger(user?.id) || user.id < 1) {
    throw new AppError(401, "AUTH_REQUIRED", "Vui lòng đăng nhập để tiếp tục.");
  }
  return user.id;
}

// Chuẩn hóa dữ liệu thiết kế và phiên bản thành cấu trúc phản hồi API.
function responseDesign(design, version) {
  return {
    design_id: design.design_id,
    user_id: design.user_id,
    product_id: design.product_id,
    combo_group_id: design.combo_group_id ?? null,
    created_at: design.created_at,
    version_id: version.version_id,
    version_no: version.version_no,
    template_id: version.template_id,
    physical_size: version.physical_size,
    canvas_config_json: version.canvas_config_json,
    preview_file_id: version.preview_file_id ?? null,
    print_file_id: version.print_file_id ?? null,
    cart_ready: design.cart_ready ?? Boolean(version.preview_file_id && version.print_file_id),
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
  files = fileModel,
  fileStorage = storage,
} = {}) {
  // Phân biệt tệp ảnh nguồn, xem trước và in để kiểm tra đúng quyền và mục đích khi lưu thiết kế.
  async function validateFileReferences(input, userId, transaction) {
    const references = [
      [input.previewFileId, "preview"],
      [input.printFileId, "print"],
      ...JSON.parse(input.canvasConfigJson).source_images
        .filter((image) => image.file_id !== null)
        .map((image) => [image.file_id, "source"]),
    ];
    const seen = new Set();
    for (const [fileId, purpose] of references) {
      if (fileId === null) continue;
      const key = `${fileId}:${purpose}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const file = await files.findOwnedFile({
        fileId,
        userId,
        purposes: [purpose],
        statuses: ["ready"],
      }, transaction);
      if (!file) {
        throw new AppError(404, "DESIGN_FILE_NOT_FOUND", "Không tìm thấy file thiết kế hợp lệ.");
      }
    }
  }

  // Tạo thiết kế và phiên bản đầu tiên sau khi kiểm tra sản phẩm, mẫu và các file được tham chiếu.
  async function createDesign(command) {
    const userId = requireUserId(command.user);
    const input = validator.createDesign(command);
    const pool = await db.getPool();
    const transaction = new db.sql.Transaction(pool);
    let started = false;

    try {
      await transaction.begin();
      started = true;
      if (!(await designs.productExists({ productId: input.productId }, transaction))) {
        throw new AppError(404, "PRODUCT_NOT_FOUND", "Không tìm thấy sản phẩm.");
      }

      const template = await designs.findTemplateForProduct({
        templateId: input.templateId,
        templateCode: input.templateCode,
        productId: input.productId,
      }, transaction);
      if (!template) {
        throw new AppError(404, "TEMPLATE_NOT_FOUND", "Mẫu không tồn tại hoặc không áp dụng cho sản phẩm.");
      }
      await validateFileReferences(input, userId, transaction);

      let comboGroupId = input.comboGroupId;
      if (input.productId === 8) {
        if (comboGroupId === null) {
          const combo = await designs.insertComboGroup({ userId }, transaction);
          comboGroupId = combo.combo_group_id;
        } else if (!(await designs.ownsComboGroup({ comboGroupId, userId }, transaction))) {
          throw new AppError(404, "COMBO_GROUP_NOT_FOUND", "Không tìm thấy nhóm combo.");
        }
      }

      const design = await designs.insertDesign({
        userId,
        productId: input.productId,
        comboGroupId,
      }, transaction);
      const versionNo = 1;
      const version = await versions.insertVersion({
        designId: design.design_id,
        userId,
        versionNo,
        templateId: template.template_id,
        physicalSize: template.physical_size,
        canvasConfigJson: input.canvasConfigJson,
        previewFileId: input.previewFileId,
        printFileId: input.printFileId,
      }, transaction);

      await transaction.commit();
      return responseDesign({
        ...design,
        user_id: userId,
        product_id: input.productId,
        combo_group_id: comboGroupId,
        owner_name: command.user.display_name ?? null,
      }, {
        ...version,
        version_no: versionNo,
        template_id: template.template_id,
        physical_size: template.physical_size,
        canvas_config_json: input.canvasConfigJson,
        preview_file_id: input.previewFileId,
        print_file_id: input.printFileId,
      });
    } catch (error) {
      if (started) {
        try {
          await transaction.rollback();
        } catch {
          console.error("DESIGN_TRANSACTION_ROLLBACK_FAILED");
        }
      }
      throw error;
    }
  }

  // Tạo phiên bản kế tiếp từ phiên bản mới nhất để tránh ghi đè thay đổi đồng thời.
  async function updateDesign(command) {
    const userId = requireUserId(command.user);
    const input = validator.updateDesign(command);
    const pool = await db.getPool();
    const transaction = new db.sql.Transaction(pool);
    let started = false;

    try {
      await transaction.begin();
      started = true;
      const design = await designs.findOwnedDesignForUpdate({
        designId: input.designId,
        userId,
      }, transaction);
      if (!design) throw new AppError(404, "DESIGN_NOT_FOUND", "Không tìm thấy thiết kế.");

      // Ràng buộc phiên bản gốc với đúng thiết kế trước khi ghi bản chỉnh sửa.
      const baseVersion = await versions.findVersionByPair({
        designId: input.designId,
        versionId: input.versionId,
      }, transaction);
      if (!baseVersion) {
        throw new AppError(404, "DESIGN_VERSION_NOT_FOUND", "Phiên bản không thuộc thiết kế này.");
      }

      const latest = await versions.findLatestVersion({ designId: input.designId }, transaction);
      if (!latest) {
        throw new AppError(409, "DESIGN_VERSION_MISSING", "Thiết kế chưa có phiên bản hợp lệ.");
      }
      if (latest.version_id !== input.versionId) {
        throw new AppError(409, "DESIGN_VERSION_CONFLICT", "Thiết kế đã có phiên bản mới hơn.");
      }
      if (latest.version_no >= 2147483647) {
        throw new AppError(409, "DESIGN_VERSION_LIMIT", "Không thể tạo thêm phiên bản thiết kế.");
      }

      const template = await designs.findTemplateForProduct({
        templateId: input.templateId,
        templateCode: input.templateCode,
        productId: design.product_id,
        savedTemplateId: baseVersion.template_id,
      }, transaction);
      if (!template) {
        throw new AppError(404, "TEMPLATE_NOT_FOUND", "Mẫu không tồn tại hoặc không áp dụng cho sản phẩm.");
      }
      const keepsTemplate = template.template_id === baseVersion.template_id;
      const savedConfig = keepsTemplate ? JSON.parse(baseVersion.canvas_config_json || "{}") : null;
      const canvasConfigJson = validator.validateCanvasConfig(input.canvasConfigJson, design.product_id, savedConfig?.source_images?.length);
      const physicalSize = keepsTemplate ? baseVersion.physical_size : template.physical_size;
      await validateFileReferences({ ...input, canvasConfigJson }, userId, transaction);

      // Cấp số phiên bản kế tiếp từ bản mới nhất để mỗi lần chỉnh sửa vẫn giữ được các bản đã lưu trước đó.
      const versionNo = latest.version_no + 1;
      const version = await versions.insertVersion({
        designId: input.designId,
        userId,
        versionNo,
        templateId: template.template_id,
        physicalSize,
        canvasConfigJson,
        previewFileId: input.previewFileId,
        printFileId: input.printFileId,
      }, transaction);

      await transaction.commit();
      return responseDesign(design, {
        ...version,
        version_no: versionNo,
        template_id: template.template_id,
        physical_size: physicalSize,
        canvas_config_json: canvasConfigJson,
        preview_file_id: input.previewFileId,
        print_file_id: input.printFileId,
      });
    } catch (error) {
      if (started) {
        try {
          await transaction.rollback();
        } catch {
          console.error("DESIGN_TRANSACTION_ROLLBACK_FAILED");
        }
      }
      throw error;
    }
  }

  // Trả phiên bản yêu cầu cùng metadata mẫu sau khi xác nhận thiết kế thuộc người gọi.
  async function getDesign(command) {
    const userId = requireUserId(command.user);
    const { designId, versionId } = validator.getDesign(command);
    const design = await designs.getOwnedDesign({ designId, userId, versionId });
    if (!design) throw new AppError(404, "DESIGN_NOT_FOUND", "Không tìm thấy thiết kế.");
    if (!design.version_id || design.version_no === null) {
      throw new AppError(404, "DESIGN_VERSION_NOT_FOUND", "Không tìm thấy phiên bản của thiết kế.");
    }
    return {
      ...responseDesign(design, design),
      template_code: design.template_code ?? null,
      template_version: design.template_version ?? null,
      template_config_json: design.template_config_json ?? null,
    };
  }

  // Trả danh sách rút gọn các thiết kế có phiên bản của người dùng hiện tại.
  async function listDesigns(command) {
    const userId = requireUserId(command.user);
    const designsList = await designs.listOwnedDesigns({ userId });
    return designsList.map((design) => ({
      design_id: design.design_id,
      product_id: design.product_id,
      ...(design.combo_group_id ? { combo_group_id: design.combo_group_id } : {}),
      created_at: design.created_at,
      version_id: design.version_id,
      version_no: design.version_no,
      physical_size: design.physical_size,
      cart_ready: design.cart_ready === true,
    }));
  }

  // Kiểm tra chủ sở hữu thiết kế và phiên bản được yêu cầu trước khi trả tệp.
  async function getDesignAsset(command) {
    const userId = requireUserId(command.user);
    const input = validator.getDesignAsset(command);
    const design = await designs.getOwnedDesign({
      designId: input.designId,
      userId,
      versionId: input.versionId,
    });
    if (!design || !design.version_id) {
      throw new AppError(404, "DESIGN_VERSION_NOT_FOUND", "Không tìm thấy phiên bản thiết kế.");
    }
    if (input.kind === 'print' && !await versions.findPaidOrderReference({ designId: input.designId, versionId: input.versionId, userId })) {
      throw new AppError(403, 'DESIGN_DOWNLOAD_NOT_PAID', 'Chỉ tải ảnh thành phẩm của phiên bản đã thanh toán.');
    }
    if (input.kind === 'print' && design.product_id === 7) {
      throw new AppError(409, 'DESIGN_QR_PRINT_NOT_READY', 'Bản in có QR chưa được xác nhận sẵn sàng.');
    }
    const fileId = input.kind === "preview" ? design.preview_file_id : design.print_file_id;
    if (!fileId) throw new AppError(404, "DESIGN_FILE_NOT_FOUND", "Không tìm thấy file thiết kế.");
    const file = await files.findOwnedFile({
      fileId,
      userId,
      purposes: [input.kind],
      statuses: ["ready", "unavailable"],
    });
    if (!file || file.file_id !== fileId || file.user_id !== userId
      || file.purpose !== input.kind || !["ready", "unavailable"].includes(file.status) || file.deleted_at !== null
      || file.mime_type !== "image/png"
      || !Number.isSafeInteger(file.width) || file.width < 1
      || !Number.isSafeInteger(file.height) || file.height < 1
      || !Number.isSafeInteger(Number(file.size_bytes))
      || Number(file.size_bytes) < 1 || Number(file.size_bytes) > 20_971_520) {
      throw new AppError(404, "DESIGN_FILE_NOT_FOUND", "Không tìm thấy file thiết kế.");
    }
    let stream;
    try {
      stream = await fileStorage.readObjectStream({
        storageKey: file.storage_key,
        maxBytes: 20_971_520,
      });
    } catch (error) {
      if (isConfirmedObjectFailure(error) && files.transitionFile) {
        await files.transitionFile({ fileId: file.file_id, userId, purpose: file.purpose, from: "ready", to: "unavailable" }).catch(() => {});
      }
      throw new AppError(503, "FILE_UNAVAILABLE", "File hiện không truy cập được. Vui lòng thử lại sau.");
    }
    if (stream.contentLength !== Number(file.size_bytes)) {
      stream.body.destroy?.();
      throw new AppError(422, "DESIGN_FILE_METADATA_INVALID", "Kích thước file lưu trữ không khớp metadata.");
    }
    if (file.status === "unavailable" && files.transitionFile) {
      await files.transitionFile({ fileId, userId, purpose: input.kind, from: "unavailable", to: "ready" });
    }
    return {
      body: stream.body,
      contentLength: stream.contentLength,
      mimeType: file.mime_type,
    };
  }

  return { createDesign, getDesign, updateDesign, listDesigns, getDesignAsset };
}

module.exports = { ...createPersistenceService(), createPersistenceService };
