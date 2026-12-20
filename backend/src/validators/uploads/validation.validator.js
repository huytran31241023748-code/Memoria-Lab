const { AppError } = require("../../utils/app-error");

// Kiểm tra nội dung file và mục đích tải lên trước khi xử lý.
function validateFileContent(input) {
  const { buffer, expectedMimeType, purpose } = input || {};
  // Đảm bảo dữ liệu file được đọc dưới dạng Buffer.
  if (!Buffer.isBuffer(buffer)) {
    throw new AppError(400, "UPLOAD_CONTENT_INVALID", "Không đọc được nội dung ảnh đã tải lên.");
  }
  // Chỉ cho phép các mục đích tải file được hệ thống hỗ trợ.
  if (!["source", "preview", "print", "avatar", "share_copy"].includes(purpose)) {
    throw new AppError(400, "UPLOAD_PURPOSE_INVALID", "Loại file không được phép tải trực tiếp.");
  }
  return { buffer, expectedMimeType, purpose };
}
module.exports = { validateFileContent };
