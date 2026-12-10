const { AppError } = require("../../utils/app-error");

const SOURCE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_SOURCE_BYTES = 10_000_000;

function invalid(code, message) {
  return new AppError(400, code, message);
}

function receiveUpload(input) {
  const body = input?.body;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw invalid("UPLOAD_INPUT_INVALID", "Thiếu thông tin file cần tải lên.");
  }
  if (body.purpose !== "source") {
    throw invalid("UPLOAD_PURPOSE_INVALID", "Chỉ cho phép khách tải ảnh nguồn lên.");
  }
  if (typeof body.mime_type !== "string" || !SOURCE_TYPES.has(body.mime_type)) {
    throw invalid("UPLOAD_TYPE_UNSUPPORTED", "Chỉ nhận ảnh JPEG, PNG hoặc WebP.");
  }
  if (!Number.isSafeInteger(body.size_bytes) || body.size_bytes < 1 || body.size_bytes > MAX_SOURCE_BYTES) {
    throw invalid("UPLOAD_SIZE_INVALID", "Ảnh nguồn phải lớn hơn 0 và không vượt quá 10 MB.");
  }
  return {
    purpose: body.purpose,
    mimeType: body.mime_type,
    sizeBytes: body.size_bytes,
  };
}

function completeUpload(input) {
  const rawId = input?.params?.fileId;
  const fileId = typeof rawId === "string" && /^\d+$/.test(rawId) ? Number(rawId) : rawId;
  if (!Number.isSafeInteger(fileId) || fileId < 1 || fileId > 2_147_483_647) {
    throw invalid("FILE_ID_INVALID", "Mã file không hợp lệ.");
  }
  return { fileId };
}

module.exports = { receiveUpload, completeUpload, MAX_SOURCE_BYTES, SOURCE_TYPES };
