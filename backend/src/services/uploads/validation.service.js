const { fileTypeFromBuffer } = require("file-type");
const { imageSize } = require("image-size");
const { AppError } = require("../../utils/app-error");
const { MAX_SOURCE_BYTES, SOURCE_TYPES } = require("./upload-policy");

async function validateFileContent(command) {
  const input = require("../../validators/uploads/validation.validator").validateFileContent(command);
  if (input.buffer.length < 1 || input.buffer.length > MAX_SOURCE_BYTES) {
    throw new AppError(413, "UPLOAD_SIZE_INVALID", "Ảnh nguồn phải lớn hơn 0 và không vượt quá 10 MB.");
  }
  const detected = await fileTypeFromBuffer(input.buffer);
  if (!detected || !SOURCE_TYPES.has(detected.mime)) {
    throw new AppError(415, "UPLOAD_TYPE_UNSUPPORTED", "Nội dung file không phải ảnh JPEG, PNG hoặc WebP hợp lệ.");
  }
  if (detected.mime !== input.expectedMimeType) {
    throw new AppError(415, "UPLOAD_TYPE_MISMATCH", "Loại ảnh thực tế không khớp với loại đã khai báo.");
  }
  let dimensions;
  try {
    dimensions = imageSize(input.buffer);
  } catch {
    throw new AppError(415, "UPLOAD_IMAGE_INVALID", "Ảnh không hợp lệ hoặc không đọc được kích thước.");
  }
  if (!Number.isSafeInteger(dimensions.width) || dimensions.width < 1 ||
      !Number.isSafeInteger(dimensions.height) || dimensions.height < 1) {
    throw new AppError(415, "UPLOAD_IMAGE_INVALID", "Kích thước ảnh không hợp lệ.");
  }
  return {
    mimeType: detected.mime,
    sizeBytes: input.buffer.length,
    width: dimensions.width,
    height: dimensions.height,
  };
}
module.exports = { validateFileContent };
