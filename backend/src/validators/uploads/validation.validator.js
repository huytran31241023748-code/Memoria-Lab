const { AppError } = require("../../utils/app-error");

function validateFileContent(input) {
  const { buffer, expectedMimeType, purpose } = input || {};
  if (!Buffer.isBuffer(buffer)) {
    throw new AppError(400, "UPLOAD_CONTENT_INVALID", "Không đọc được nội dung ảnh đã tải lên.");
  }
  if (!["source", "preview", "print", "avatar", "share_copy"].includes(purpose)) {
    throw new AppError(400, "UPLOAD_PURPOSE_INVALID", "Loại file không được phép tải trực tiếp.");
  }
  return { buffer, expectedMimeType, purpose };
}
module.exports = { validateFileContent };
