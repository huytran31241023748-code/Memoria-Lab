const database = require("../../config/database");
const designModel = require("../../models/designs/design.model");
const versionModel = require("../../models/designs/version.model");
const fileModel = require("../../models/uploads/file.model");
const { validateSp7QrZone } = require("../../validators/designs/persistence.validator");
const validator = require("../../validators/designs/export.validator");
const { AppError } = require("../../utils/app-error");

const PRINT_DIMENSIONS = Object.freeze({
  "5x15": [591, 1772],
  "5x15cm": [591, 1772],
  "10x15": [1181, 1772],
  "10x15cm": [1181, 1772],
  A5: [1748, 2480],
});

// Chặn thao tác xuất nếu request không có ID người dùng hợp lệ.
function requireUserId(user) {
  if (!Number.isSafeInteger(user?.id) || user.id < 1) {
    throw new AppError(401, "AUTH_REQUIRED", "Vui lòng đăng nhập để tiếp tục.");
  }
  return user.id;
}

// Kiểm tra chủ sở hữu, mục đích, trạng thái, MIME, dung lượng và kích thước file.
function metadataIsValid(file, fileId, userId, purpose, dimensions) {
  const isOutput = purpose === "preview" || purpose === "print";
  const allowedTypes = isOutput
    ? new Set(["image/png"])
    : new Set(["image/jpeg", "image/png", "image/webp"]);
  const maxBytes = isOutput ? 20_971_520 : 10_000_000;
  if (!file || file.file_id !== fileId || file.user_id !== userId
    || file.purpose !== purpose || file.status !== "ready" || file.deleted_at !== null
    || !allowedTypes.has(file.mime_type)
    || !Number.isSafeInteger(Number(file.size_bytes))
    || Number(file.size_bytes) < 1 || Number(file.size_bytes) > maxBytes
    || !Number.isSafeInteger(file.width) || file.width < 1
    || !Number.isSafeInteger(file.height) || file.height < 1) {
    return false;
  }
  return !dimensions || (file.width === dimensions[0] && file.height === dimensions[1]);
}

function createExportService({
  db = database,
  designs = designModel,
  versions = versionModel,
  files = fileModel,
} = {}) {
  // Chỉ chấp nhận file đã sẵn sàng, thuộc người dùng và đúng mục đích sử dụng.
  async function requireOwnedFile({ fileId, userId, purpose, dimensions, transaction }) {
    const file = await files.findOwnedFile({
      fileId,
      userId,
      purposes: [purpose],
      statuses: ["ready"],
    }, transaction);
    if (!metadataIsValid(file, fileId, userId, purpose, dimensions)) {
      throw new AppError(422, "DESIGN_FILE_METADATA_INVALID", "Metadata file xuất không hợp lệ.");
    }
    return file;
  }

  // Gắn preview và PNG in vào phiên bản chưa có đơn hàng trong một transaction.
  async function exportDesign(command) {
    const userId = requireUserId(command.user);
    const input = validator.exportDesign(command);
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

      const version = await versions.findVersionByPair({
        designId: input.designId,
        versionId: input.versionId,
      }, transaction);
      if (!version) {
        throw new AppError(404, "DESIGN_VERSION_NOT_FOUND", "Phiên bản không thuộc thiết kế này.");
      }
      if (await versions.findOrderReferences({
        designId: input.designId,
        versionId: input.versionId,
      }, transaction)) {
        throw new AppError(
          409,
          "DESIGN_VERSION_ORDERED",
          "Phiên bản đã gắn với đơn hàng và không thể thay file; hãy tạo phiên bản mới.",
        );
      }

      let config;
      try {
        config = JSON.parse(version.canvas_config_json);
      } catch {
        throw new AppError(409, "DESIGN_CONFIG_INVALID", "Cấu hình phiên bản không thể dùng để xuất.");
      }
      if (design.product_id === 7) validateSp7QrZone(config?.qr_zone);
      const sourceFiles = await versions.listVersionSourceFiles({
        designId: input.designId,
        versionId: input.versionId,
        userId,
      }, transaction);
      // Đối chiếu từng ô với ảnh nguồn đã lưu đúng phiên bản. Tệp từ canvas gửi lên không thể thay thế liên kết ảnh nguồn trong SQL.
      const sourcesBySlot = new Map(sourceFiles.map((source) => [source.slot_index, source]));
      if (!Array.isArray(config.source_images)
        || config.source_images.length === 0
        || config.source_images.some((image) => !image
          || !Number.isSafeInteger(image.slot_index) || !sourcesBySlot.has(image.slot_index))) {
        throw new AppError(
          409,
          "DESIGN_SOURCES_INCOMPLETE",
          "Cần đồng bộ đầy đủ ảnh nguồn trước khi tạo bản thiết kế sẵn sàng cho giỏ hàng.",
        );
      }

      config.source_images = config.source_images.map((image) => {
        const source = sourcesBySlot.get(image.slot_index);
        return { ...image, file_id: source.file_id, filter: source.filter_name };
      });
      version.canvas_config_json = JSON.stringify(config);
      const sourceFileIds = [...new Set(sourceFiles.map((source) => source.file_id))];
      for (const fileId of sourceFileIds) {
        await requireOwnedFile({ fileId, userId, purpose: "source", transaction });
      }
      const dimensions = PRINT_DIMENSIONS[version.physical_size];
      if (!dimensions) {
        throw new AppError(422, "DESIGN_PRINT_SIZE_UNSUPPORTED", "Kích thước in của phiên bản chưa được hỗ trợ.");
      }
      const previewFile = await requireOwnedFile({
        fileId: input.previewFileId,
        userId,
        purpose: "preview",
        transaction,
      });
      const printFile = await requireOwnedFile({
        fileId: input.printFileId,
        userId,
        purpose: "print",
        dimensions,
        transaction,
      });
      if (previewFile.file_id === printFile.file_id) {
        throw new AppError(422, "DESIGN_FILE_METADATA_INVALID", "Preview và PNG in phải là hai file riêng.");
      }

      // Gửi lại đúng cặp tệp xem trước và tệp in là cùng một yêu cầu. Cặp khác phải tạo phiên bản mới để giữ bản đã xuất.
      if (version.preview_file_id != null || version.print_file_id != null) {
        if (version.preview_file_id === input.previewFileId
          && version.print_file_id === input.printFileId) {
          await transaction.commit();
          return responseDesign(design, version);
        }
        throw new AppError(
          409,
          "DESIGN_EXPORT_IMMUTABLE",
          "File đã gắn vào phiên bản không thể thay thế; hãy tạo phiên bản mới.",
        );
      }

      const attached = await versions.attachExportFiles({
        designId: input.designId,
        versionId: input.versionId,
        previewFileId: previewFile.file_id,
        printFileId: printFile.file_id,
      }, transaction);
      if (!attached) {
        const latest = await versions.findVersionByPair({
          designId: input.designId,
          versionId: input.versionId,
        }, transaction);
        if (latest?.preview_file_id === input.previewFileId
          && latest?.print_file_id === input.printFileId) {
          await transaction.commit();
          return responseDesign(design, latest);
        }
        throw new AppError(
          409,
          "DESIGN_EXPORT_IMMUTABLE",
          "Phiên bản đã được gắn file khác; hãy tạo phiên bản mới.",
        );
      }

      await transaction.commit();
      return responseDesign(design, attached);
    } catch (error) {
      if (started) {
        try {
          await transaction.rollback();
        } catch {
          console.error("DESIGN_EXPORT_TRANSACTION_ROLLBACK_FAILED");
        }
      }
      throw error;
    }
  }

  return { exportDesign };
}

function responseDesign(design, version) {
  // Giới hạn phản hồi ở dữ liệu thiết kế cần cho client, không trả khóa lưu trữ file.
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
    preview_file_id: version.preview_file_id,
    print_file_id: version.print_file_id,
    cart_ready: true,
    owner: {
      user_id: design.user_id,
      display_name: design.owner_name,
    },
  };
}

module.exports = { ...createExportService(), createExportService };
