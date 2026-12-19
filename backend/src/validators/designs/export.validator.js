const { AppError } = require("../../utils/app-error");

// Chuyển ID thành số nguyên dương an toàn trong giới hạn kiểu INT của SQL Server.
function positiveInt(value, name) {
  if (!/^[1-9]\d*$/.test(String(value ?? ""))) {
    throw new AppError(400, "INVALID_DESIGN_EXPORT", `${name} phải là số nguyên dương.`);
  }
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed > 2_147_483_647) {
    throw new AppError(400, "INVALID_DESIGN_EXPORT", `${name} vượt phạm vi INT.`);
  }
  return parsed;
}

// Chỉ nhận đúng các ID cần cho xuất và bảo đảm preview khác PNG in.
function exportDesign(input = {}) {
  const body = input.body || {};
  const expected = ["version_id", "preview_file_id", "print_file_id"].sort();
  const actual = Object.keys(body).sort();
  if (actual.length !== expected.length || actual.some((key, index) => key !== expected[index])) {
    throw new AppError(400, "INVALID_DESIGN_EXPORT", "Thông tin file xuất không hợp lệ.");
  }
  const previewFileId = positiveInt(body.preview_file_id, "preview_file_id");
  const printFileId = positiveInt(body.print_file_id, "print_file_id");
  if (previewFileId === printFileId) {
    throw new AppError(400, "INVALID_DESIGN_EXPORT", "Preview và PNG in phải là hai file riêng.");
  }
  return {
    designId: positiveInt(input.params?.designId, "design_id"),
    versionId: positiveInt(body.version_id, "version_id"),
    previewFileId,
    printFileId,
  };
}
module.exports = { exportDesign };
