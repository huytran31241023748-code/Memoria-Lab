const { AppError } = require("../../utils/app-error");
const fileModel = require("../../models/uploads/file.model");
const validator = require("../../validators/uploads/access.validator");
const storage = require("./r2-storage.service");

async function readPrivateFile(command) {
  const { fileId } = validator.readPrivateFile(command);
  const userId = command?.user?.id;
  if (!Number.isSafeInteger(userId) || userId < 1) {
    throw new AppError(401, "AUTH_REQUIRED", "Vui lòng đăng nhập để tiếp tục.");
  }
  const file = await fileModel.findOwnedFile({
    fileId,
    userId,
    purposes: ["source", "preview"],
    statuses: ["ready"],
  });
  if (!file) {
    throw new AppError(404, "FILE_NOT_FOUND", "Không tìm thấy file.");
  }
  try {
    const object = await storage.headObject({ storageKey: file.storage_key, maxBytes: 10_000_000 });
    if (object.contentLength !== Number(file.size_bytes)) {
      throw new AppError(422, "FILE_METADATA_INVALID", "KÃ­ch thÆ°á»›c file lÆ°u trá»¯ khÃ´ng khá»›p metadata.");
    }
    const signed = await storage.createReadUrl({ storageKey: file.storage_key });
    return {
      file_id: file.file_id,
      mime_type: file.mime_type,
      size_bytes: Number(file.size_bytes),
      url: signed.url,
      expires_at: signed.expiresAt,
    };
  } catch (error) {
    await fileModel.transitionFile({
      fileId: file.file_id,
      userId,
      purpose: file.purpose,
      from: "ready",
      to: "unavailable",
    }).catch(() => {});
    if (error instanceof AppError && error.code === "FILE_METADATA_INVALID") throw error;
    throw new AppError(503, "FILE_UNAVAILABLE", "File hiá»‡n khÃ´ng truy cáº­p Ä‘Æ°á»£c. Vui lÃ²ng thá»­ láº¡i sau.");
  }
}
module.exports = { readPrivateFile };
