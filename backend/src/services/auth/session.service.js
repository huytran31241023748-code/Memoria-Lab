const { AppError } = require("../../utils/app-error");
const sessionStore = require("../../models/auth/session.model");
const accounts = require('../../models/auth/account.model');
const transactions = require('../../models/auth/transaction');
const sessions = require('./session-manager');
const validator = require('../../validators/auth/session.validator');
const { verifyLoginPassword } = require('../../utils/auth/password');
const { hashSessionToken } = require('../../utils/auth/session-token');

async function login(command) {
  const data = validator.login(command.body);
  const account = await accounts.findAccountByEmail({ email: data.email });
  // Dùng cùng thông báo từ chối khi sai mật khẩu, tài khoản bị khóa hoặc vai trò không hợp lệ.
  const matched = await verifyLoginPassword(data.password, account?.password_hash);
  const allowed = account?.status === 'active' && ['customer', 'admin'].includes(account?.role);
  if (!matched || !allowed) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Email hoặc mật khẩu không đúng.');
  }
  // Cấp phiên mới và thu hồi phiên cũ trong cùng giao dịch.
  const oldHash = hashSessionToken(command.previousToken);
  return transactions.authTransaction(async transaction => {
    const issued = await sessions.issueForVerifiedAccount(account, { transaction });
    if (oldHash) await sessionStore.revokeSession(oldHash, transaction);
    return { user: { id: account.user_id, email: account.email, role: account.role,
      display_name: account.display_name, phone: account.phone }, session: issued };
  });
}
// Đăng xuất chỉ thu hồi phiên hiện tại theo giá trị băm đã xác thực.
async function logout(command) {
  validator.logout(command.body);
  const hash = command.auth?.session?.tokenHash;
  if (!command.user || !Buffer.isBuffer(hash) || hash.length !== 32) {
    throw new AppError(401, 'AUTH_REQUIRED', 'Vui lòng đăng nhập để tiếp tục.');
  }
  await sessionStore.revokeSession(hash);
  return null;
}
module.exports = { login, logout };
