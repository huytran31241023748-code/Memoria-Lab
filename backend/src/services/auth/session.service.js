const { AppError } = require("../../utils/app-error");
const sessionStore = require("../../models/auth/session.model");
const accounts = require('../../models/auth/account.model');
const attempts = require('../../models/auth/login-attempt.model');
const sessions = require('./session-manager');
const validator = require('../../validators/auth/session.validator');
const { verifyLoginPassword } = require('../../utils/auth/password');
const { loginAttemptKey } = require('../../utils/auth/login-key');
const { hashSessionToken } = require('../../utils/auth/session-token');

function throttled(attempt) {
  const checked = attempt?.checked_at?.getTime();
  const until = attempt?.blocked_until?.getTime();
  if (!Number.isFinite(checked)) throw new AppError(503, 'AUTH_STORAGE_UNAVAILABLE', 'Dữ liệu xác thực chưa sẵn sàng.');
  if (!Number.isFinite(until) || until <= checked) return null;
  const error = new AppError(429, 'LOGIN_THROTTLED', 'Bạn đã thử đăng nhập quá nhiều lần. Vui lòng thử lại sau.');
  error.retryAfter = Math.max(1, Math.ceil((until - checked) / 1000));
  return error;
}

async function login(command) {
  const data = validator.login(command.body);
  const key = loginAttemptKey(data.email);
  const result = await attempts.withAttempt(key, async ({ transaction, attempt }) => {
    const blocked = throttled(attempt);
    if (blocked) return { error: blocked };
    const account = await accounts.findAccountByEmail({ email: data.email }, transaction);
    const matched = await verifyLoginPassword(data.password, account?.password_hash);
    const allowed = account?.status === 'active' && ['customer', 'admin'].includes(account?.role);
    if (!matched || !allowed) {
      const failure = await attempts.recordFailure(key, transaction);
      return { error: throttled(failure) || new AppError(401, 'INVALID_CREDENTIALS', 'Email hoặc mật khẩu không đúng.') };
    }
    const issued = await sessions.issueForVerifiedAccount(account, { transaction });
    const oldHash = hashSessionToken(command.previousToken);
    if (oldHash) await sessionStore.revokeSession(oldHash, transaction);
    await attempts.clearFailures(key, transaction);
    return { user: { id: account.user_id, email: account.email, role: account.role,
      display_name: account.display_name, phone: account.phone }, session: issued };
  });
  // Lượt sai phải commit bộ đếm trước khi trả lỗi HTTP.
  if (result.error) throw result.error;
  return result;
}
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
