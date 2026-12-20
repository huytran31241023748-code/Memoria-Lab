const { AppError } = require("../../utils/app-error");
const accounts = require('../../models/auth/account.model');
const validator = require('../../validators/auth/profile.validator');
const { authTransaction } = require('../../models/auth/transaction');
const { verifyPassword, hashPassword } = require('../../utils/auth/password');
// Đối chiếu mã hồ sơ với danh tính đã xác thực trước khi trả thông tin cá nhân.
async function getProfile(command) {
  if (!command.auth || command.auth.profile.id !== command.user?.id) {
    throw new AppError(401, 'AUTH_REQUIRED', 'Vui lòng đăng nhập để tiếp tục.');
  }
  const { id, email, role, display_name, phone, birth_date = null, gender = null, created_at = null } = command.auth.profile;
  return { id, email, role, display_name, phone, birth_date, gender, created_at };
}
// Chỉ ghi các trường đã qua kiểm tra và thuộc tài khoản trong phiên.
async function updateProfile(command) {
  const profile = validator.updateProfile(command.body);
  const user = await accounts.updateOwnProfile(command.user.id, profile);
  if (!user) throw new AppError(401, 'AUTH_REQUIRED', 'Vui lòng đăng nhập để tiếp tục.');
  return user;
}
// Kiểm tra phiên và mật khẩu cũ trước khi băm mật khẩu mới.
async function changePassword(command) {
  const input = validator.changePassword(command.body);
  const tokenHash = command.auth?.session?.tokenHash;
  if (!command.user || !Buffer.isBuffer(tokenHash) || tokenHash.length !== 32) {
    throw new AppError(401, 'AUTH_REQUIRED', 'Vui lòng đăng nhập để tiếp tục.');
  }
  const account = await accounts.findOwnPassword(command.user.id);
  if (!account) throw new AppError(401, 'AUTH_REQUIRED', 'Vui lòng đăng nhập để tiếp tục.');
  if (!await verifyPassword(input.currentPassword, account.password_hash)) {
    throw new AppError(400, 'CURRENT_PASSWORD_INVALID', 'Mật khẩu hiện tại không đúng.');
  }
  const newHash = await hashPassword(input.password);
  return authTransaction(async transaction => {
    // Nếu tài khoản vừa thay đổi ở yêu cầu khác, báo xung đột để người dùng thử lại.
    const changed = await accounts.changeOwnPassword(command.user.id, account.password_hash, newHash, tokenHash, transaction);
    if (!changed) throw new AppError(409, 'PASSWORD_CHANGE_CONFLICT', 'Thông tin đăng nhập đã thay đổi. Vui lòng đăng nhập lại.');
    return { passwordChanged: true };
  });
}

module.exports = { getProfile, updateProfile, changePassword };
