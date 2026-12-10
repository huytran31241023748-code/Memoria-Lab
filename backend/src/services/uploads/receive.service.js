const { randomUUID } = require("node:crypto");
const fileModel = require("../../models/uploads/file.model");
const { AppError } = require("../../utils/app-error");
const validator = require("../../validators/uploads/receive.validator");
const storage = require("./r2-storage.service");
const contentValidator = require("./validation.service");

async function receiveUpload(command, { purpose = 'source' } = {}) {
  if (!['source', 'avatar'].includes(purpose)) throw new AppError(400, 'UPLOAD_PURPOSE_INVALID', 'Loại file không hợp lệ.');
  const input = validator.receiveUpload(command);
  const userId = command?.user?.id;
  if (!Number.isSafeInteger(userId) || userId < 1) {
    throw new AppError(401, "AUTH_REQUIRED", "Vui lòng đăng nhập để tiếp tục.");
  }
  const storageKey = `${purpose}/${randomUUID()}`;
  const upload = await storage.createUploadUrl({
    storageKey,
    contentType: input.mimeType,
  });
  const file = await fileModel.insertFileMetadata({
    userId,
    purpose,
    storageKey,
    mimeType: input.mimeType,
    sizeBytes: input.sizeBytes,
  });
  return {
    file_id: file.file_id,
    purpose: file.purpose,
    status: file.status,
    upload_url: upload.url,
    upload_method: "PUT",
    upload_headers: { "Content-Type": input.mimeType },
    expires_at: upload.expiresAt,
  };
}

async function completeUpload(command, { purpose = 'source' } = {}) {
  if (!['source', 'avatar'].includes(purpose)) throw new AppError(400, 'UPLOAD_PURPOSE_INVALID', 'Loại file không hợp lệ.');
  const input = validator.completeUpload(command);
  const userId = command?.user?.id;
  if (!Number.isSafeInteger(userId) || userId < 1) {
    throw new AppError(401, "AUTH_REQUIRED", "Vui lòng đăng nhập để tiếp tục.");
  }
  const file = await fileModel.findOwnedFile({
    fileId: input.fileId,
    userId,
    purposes: [purpose],
  });
  if (!file || file.status === "deleted" || file.status === "failed") {
    throw new AppError(404, "FILE_NOT_FOUND", "Không tìm thấy file.");
  }
  if (file.status === "ready") {
    return {
      file_id: file.file_id,
      purpose: file.purpose,
      mime_type: file.mime_type,
      size_bytes: Number(file.size_bytes),
      width: file.width,
      height: file.height,
      status: file.status,
    };
  }
  let buffer;
  try {
    buffer = await storage.readObject({
      storageKey: file.storage_key,
      maxBytes: 10_000_000,
    });
  } catch (error) {
    if (error.status === 413 || error.status === 422) {
      await fileModel.markFileFailed({ fileId: file.file_id, userId, purpose });
      await storage.deleteObject({ storageKey: file.storage_key });
    }
    throw error;
  }
  let verified;
  try {
    verified = await contentValidator.validateFileContent({
      buffer,
      expectedMimeType: file.mime_type,
      purpose: file.purpose,
    });
    if (verified.sizeBytes !== Number(file.size_bytes)) {
      throw new AppError(400, "UPLOAD_SIZE_MISMATCH", "Kích thước ảnh không khớp với yêu cầu tải lên.");
    }
  } catch (error) {
    if (error.status >= 400 && error.status < 500) {
      await fileModel.markFileFailed({ fileId: file.file_id, userId, purpose });
      await storage.deleteObject({ storageKey: file.storage_key });
    }
    throw error;
  }
  let ready = await fileModel.markFileReady({
    purpose,
    fileId: file.file_id,
    userId,
    mimeType: verified.mimeType,
    sizeBytes: verified.sizeBytes,
    width: verified.width,
    height: verified.height,
  });
  if (!ready) {
    ready = await fileModel.findOwnedFile({
      fileId: file.file_id,
      userId,
      purposes: [purpose],
      statuses: ["ready"],
    });
  }
  if (!ready) {
    throw new AppError(409, "UPLOAD_STATE_CHANGED", "Trạng thái file đã thay đổi; hãy thử lại.");
  }
  return {
    file_id: ready.file_id,
    purpose: ready.purpose,
    mime_type: ready.mime_type,
    size_bytes: Number(ready.size_bytes),
    width: ready.width,
    height: ready.height,
    status: ready.status,
  };
}
module.exports = { receiveUpload, completeUpload };
