const { AppError } = require("../../utils/app-error");
const fileModel = require("../../models/uploads/file.model");
const validator = require("../../validators/uploads/access.validator");
const { MAX_SOURCE_BYTES, MAX_PRINT_BYTES } = require("./upload-policy");
const storage = require("./r2-storage.service");

// Kiểm tra quyền sở hữu và tạo liên kết truy cập tệp riêng tư.
async function readPrivateFile(command) {
  const { fileId } = validator.readPrivateFile(command);
  const userId = command?.user?.id;
  // Yêu cầu người dùng đăng nhập hợp lệ.
  if (!Number.isSafeInteger(userId) || userId < 1) {
    throw new AppError(401, "AUTH_REQUIRED", "Vui lòng đăng nhập để tiếp tục.");
  }
  // Chỉ tìm tệp thuộc người dùng với mục đích và trạng thái được phép.
  const file = await fileModel.findOwnedFile({
    fileId,
    userId,
    purposes: ["source", "preview"],
    statuses: ["ready", "unavailable"],
  });
  if (!file || (file.status === "unavailable" && !file.width)) {
    throw new AppError(404, "FILE_NOT_FOUND", "Không tìm thấy file.");
  }
  // Kiểm tra tệp trên R2 và giới hạn dung lượng theo mục đích sử dụng.
  try {
    const object = await storage.headObject({ storageKey: file.storage_key, maxBytes: file.purpose === "preview" ? MAX_PRINT_BYTES : MAX_SOURCE_BYTES });
    if (object.contentLength !== Number(file.size_bytes)) {
      throw new AppError(422, "FILE_METADATA_INVALID", "Kích thước file lưu trữ không khớp metadata.");
    }
    const signed = await storage.createReadUrl({ storageKey: file.storage_key });
    // Khôi phục trạng thái ready nếu tệp unavailable nhưng đã truy cập lại được.
    if (file.status === "unavailable") await fileModel.transitionFile({ fileId, userId, purpose: file.purpose, from: "unavailable", to: "ready" });
    return {
      file_id: file.file_id,
      mime_type: file.mime_type,
      size_bytes: Number(file.size_bytes),
      url: signed.url,
      expires_at: signed.expiresAt,
    };
  } catch (error) {
    // Chuyển trạng thái tệp sang unavailable khi xác nhận đối tượng trên R2 gặp lỗi.
    if (storage.isConfirmedObjectFailure(error)) await fileModel.transitionFile({
      fileId: file.file_id,
      userId,
      purpose: file.purpose,
      from: "ready",
      to: "unavailable",
    }).catch(() => {});
    if (error instanceof AppError && error.code === "FILE_METADATA_INVALID") throw error;
    throw new AppError(503, "FILE_UNAVAILABLE", "File hiện không truy cập được. Vui lòng thử lại sau.");
  }
}
module.exports = { readPrivateFile };
