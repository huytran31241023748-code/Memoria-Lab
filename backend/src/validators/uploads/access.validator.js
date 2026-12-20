const { AppError } = require("../../utils/app-error");

// Chuẩn hóa định danh tệp trong yêu cầu đọc riêng. Quyền đối với tệp được xác nhận ở tầng xử lý.
function readPrivateFile(input) {
  const rawId = input?.params?.fileId;
  const fileId = typeof rawId === "string" && /^\d+$/.test(rawId) ? Number(rawId) : rawId;
  if (!Number.isSafeInteger(fileId) || fileId < 1 || fileId > 2_147_483_647) {
    throw new AppError(400, "FILE_ID_INVALID", "Mã file không hợp lệ.");
  }
  return { fileId };
}
module.exports = { readPrivateFile };
