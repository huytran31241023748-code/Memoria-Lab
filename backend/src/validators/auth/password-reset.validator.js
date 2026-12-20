const rules = require('./input-rules');
const { AppError } = require('../../utils/app-error');
const { hashSessionToken } = require('../../utils/auth/session-token');
// Bước yêu cầu liên kết chỉ cần địa chỉ email đã chuẩn hóa.
function requestPasswordReset(input) {
  rules.bodyFields(input, ['email']);
  return { email: rules.normalizeEmail(input.email) };
}
function completePasswordReset(input) {
  rules.bodyFields(input, ['token', 'password', 'confirm_password']);
  // Kiểm tra định dạng mã trước khi dùng giá trị băm để tra liên kết.
  const tokenHash = hashSessionToken(input.token);
  if (!tokenHash) {
    throw new AppError(400, 'RESET_LINK_INVALID', 'Liên kết đặt lại mật khẩu không hợp lệ.');
  }
  // Áp dụng quy tắc mật khẩu mới và đối chiếu chính xác nội dung xác nhận.
  const password = rules.newPassword(input.password);
  if (typeof input.confirm_password !== 'string' || input.confirm_password !== password) rules.invalid('Mật khẩu xác nhận chưa khớp.');
  return { tokenHash, password };
}
module.exports = { requestPasswordReset, completePasswordReset };
