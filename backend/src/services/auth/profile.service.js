const { notImplemented } = require("../../utils/app-error");
const { AppError } = require("../../utils/app-error");
// Đọc danh tính hiện tại từ phiên; chỉnh sửa hồ sơ thuộc bước triển khai tiếp theo.
async function getProfile(command) {
  if (!command.auth || command.auth.profile.id !== command.user?.id) {
    throw new AppError(401, 'AUTH_REQUIRED', 'Vui lòng đăng nhập để tiếp tục.');
  }
  const { id, email, role, display_name, phone } = command.auth.profile;
  return { id, email, role, display_name, phone };
}
async function updateProfile(command) {
  throw notImplemented("hồ sơ tài khoản hiện tại");
}
module.exports = { getProfile, updateProfile };
