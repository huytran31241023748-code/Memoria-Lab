const { randomUUID } = require("node:crypto");
const fileModel = require("../../models/uploads/file.model");
const { AppError } = require("../../utils/app-error");
const validator = require("../../validators/uploads/receive.validator");
const storage = require("./r2-storage.service");
const contentValidator = require("./validation.service");
const { MAX_SOURCE_BYTES, MAX_PRINT_BYTES, memoryPhotoPrefix } = require("./upload-policy");

function checkPurpose(purpose, memoryId) {
  if (purpose === undefined || ["source", "avatar"].includes(purpose)) return;
  if (purpose === "share_copy" && Number.isInteger(memoryId) && memoryId > 0) return;
  throw new AppError(400, "UPLOAD_PURPOSE_INVALID", "Loại file không hợp lệ.");
}

async function receiveUpload(command, { purpose, memoryId } = {}) {
  checkPurpose(purpose, memoryId);
  const input = validator.receiveUpload(command, { allowShareCopy: purpose === "share_copy" });
  const userId = command?.user?.id;
  if (!Number.isSafeInteger(userId) || userId < 1) {
    throw new AppError(401, "AUTH_REQUIRED", "Vui lòng đăng nhập để tiếp tục.");
  }
  const selectedPurpose = purpose || input.purpose;
  const prefix = selectedPurpose === "share_copy" ? memoryPhotoPrefix(memoryId, true) : `${selectedPurpose}/staging/`;
  const storageKey = `${prefix}${randomUUID()}`;
  const upload = await storage.createUploadUrl({
    storageKey,
    contentType: input.mimeType,
  });
  const file = await fileModel.insertFileMetadata({
    userId,
    purpose: selectedPurpose,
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

async function completeUpload(command, { purpose, memoryId } = {}) {
  checkPurpose(purpose, memoryId);
  const input = validator.completeUpload(command);
  const userId = command?.user?.id;
  if (!Number.isSafeInteger(userId) || userId < 1) {
    throw new AppError(401, "AUTH_REQUIRED", "Vui lòng đăng nhập để tiếp tục.");
  }
  const file = await fileModel.findOwnedFile({
    fileId: input.fileId,
    userId,
    purposes: purpose ? [purpose] : ["source", "preview", "print"],
  });
  if (!file || file.status === "deleted" || file.status === "failed") {
    throw new AppError(404, "FILE_NOT_FOUND", "Không tìm thấy file.");
  }
  if (purpose === "share_copy" && !file.storage_key.startsWith(memoryPhotoPrefix(memoryId, file.status !== "ready"))) {
    throw new AppError(404, "FILE_NOT_FOUND", "Không tìm thấy file.");
  }
  if (file.status === "ready") {
    return responseFile(file);
  }
  // Giành quyền xác minh trước khi sao chép tệp. Yêu cầu gửi lại có thể đọc kết quả sẵn sàng, nhưng không được xử lý song song lượt đang giữ quyền.
  const verificationToken = randomUUID();
  const claimed = await fileModel.claimFileVerification({ fileId: file.file_id, userId, purpose: file.purpose, verificationToken });
  if (!claimed) throw new AppError(409, "UPLOAD_IN_PROGRESS", "File đang được xác minh; hãy thử lại sau.");
  const maxBytes = ["source", "avatar", "share_copy"].includes(file.purpose) ? MAX_SOURCE_BYTES : MAX_PRINT_BYTES;
  const finalPrefix = purpose === "share_copy" ? memoryPhotoPrefix(memoryId) : `${file.purpose}/`;
  const finalStorageKey = `${finalPrefix}${randomUUID()}`;
  try {
    await storage.promoteObject({
      sourceKey: file.storage_key,
      destinationKey: finalStorageKey,
    });
  } catch (error) {
    const alreadyReady = await fileModel.findOwnedFile({
      fileId: file.file_id,
      userId,
      purposes: [file.purpose],
      statuses: ["ready"],
    });
    if (alreadyReady) return responseFile(alreadyReady);
    await fileModel.transitionFile({ fileId: file.file_id, userId, purpose: file.purpose, from: "verifying", verificationToken, to: "unavailable" }).catch(() => {});
    await deleteObjectWithLog(finalStorageKey, "UPLOAD_ORPHAN_OBJECT_DELETE_FAILED");
    throw error;
  }

  let buffer;
  try {
    buffer = await storage.readObject({
      storageKey: finalStorageKey,
      maxBytes,
    });
  } catch (error) {
    if (error.status === 413 || error.status === 422) {
      if (await fileModel.markFileFailed({ fileId: file.file_id, userId, purpose: file.purpose, verificationToken })) {
        await deleteObjectWithLog(file.storage_key, "UPLOAD_STAGING_OBJECT_DELETE_FAILED");
      }
    } else {
      await fileModel.transitionFile({ fileId: file.file_id, userId, purpose: file.purpose, from: "verifying", verificationToken, to: "unavailable" }).catch(() => {});
    }
    await deleteObjectWithLog(finalStorageKey, "UPLOAD_ORPHAN_OBJECT_DELETE_FAILED");
    throw error;
  }
  // Đọc và kiểm tra nội dung từ bản đích. Chỉ cập nhật trạng thái sẵn sàng khi mục đích, kiểu và kích thước khớp dữ liệu khai báo.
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
      if (await fileModel.markFileFailed({ fileId: file.file_id, userId, purpose: file.purpose, verificationToken })) {
        await deleteObjectWithLog(file.storage_key, "UPLOAD_STAGING_OBJECT_DELETE_FAILED");
      }
    } else {
      await fileModel.transitionFile({ fileId: file.file_id, userId, purpose: file.purpose, from: "verifying", verificationToken, to: "unavailable" }).catch(() => {});
    }
    await deleteObjectWithLog(finalStorageKey, "UPLOAD_ORPHAN_OBJECT_DELETE_FAILED");
    throw error;
  }
  let ready;
  try {
    ready = await fileModel.markFileReady({
      fileId: file.file_id,
      userId,
      mimeType: verified.mimeType,
      purpose: file.purpose,
      storageKey: finalStorageKey,
      verificationToken,
      sizeBytes: verified.sizeBytes,
      width: verified.width,
      height: verified.height,
    });
  } catch (error) {
    // SQL có thể đã commit trước khi kết nối mất. Lượt sau kiểm tra lại trạng thái.
    throw error;
  }
  if (!ready) {
    ready = await fileModel.findOwnedFile({
      fileId: file.file_id,
      userId,
      purposes: [file.purpose],
      statuses: ["ready"],
    });
  }
  if (!ready) {
    await deleteObjectWithLog(finalStorageKey, "UPLOAD_ORPHAN_OBJECT_DELETE_FAILED");
    throw new AppError(409, "UPLOAD_STATE_CHANGED", "Trạng thái file đã thay đổi; hãy thử lại.");
  }
  await deleteObjectWithLog(file.storage_key, "UPLOAD_STAGING_OBJECT_DELETE_FAILED");
  // Nếu lượt hiện tại không sở hữu bản đích cuối cùng, dọn bản sao của lượt này và giữ tệp sẵn sàng mà SQL đã chọn.
  if (ready.storage_key !== finalStorageKey) {
    await deleteObjectWithLog(finalStorageKey, "UPLOAD_ORPHAN_OBJECT_DELETE_FAILED");
  }
  return responseFile(ready);
}

async function deleteObjectWithLog(storageKey, eventName) {
  try {
    await storage.deleteObject({ storageKey });
  } catch {
    console.error(eventName);
  }
}

function responseFile(file) {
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
module.exports = { receiveUpload, completeUpload };
