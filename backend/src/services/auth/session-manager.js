const sessionStore = require('../../models/auth/session.model');
const { createSessionToken, hashSessionToken } = require('../../utils/auth/session-token');
const { AppError } = require('../../utils/app-error');

const ROLES = new Set(['customer', 'admin']);
const IDLE_MS = 30 * 60 * 1000;
const ABSOLUTE_MS = 24 * 60 * 60 * 1000;
const time = value => value instanceof Date ? value.getTime() : NaN;

function validAccount(account) {
  return account && Number.isSafeInteger(account.user_id) && account.user_id > 0
    && ROLES.has(account.role) && account.status === 'active';
}

function validLifetime(row, now) {
  const created = time(row.created_at);
  const expires = time(row.expires_at);
  const absolute = time(row.absolute_expires_at);
  return Number.isFinite(now) && Number.isFinite(created) && created <= now
    && expires > now && absolute > now && expires <= absolute
    && absolute - created <= ABSOLUTE_MS && expires - now <= IDLE_MS
    && row.revoked_at === null;
}

function createSessionManager({ store = sessionStore, now = Date.now } = {}) {
  // Chỉ gọi sau khi service đăng nhập đã kiểm tra mật khẩu; không mở route cấp phiên theo ID.
  async function issueForVerifiedAccount(account, { transaction } = {}) {
    if (!validAccount(account) || typeof account.password_hash !== 'string') {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Thông tin đăng nhập không hợp lệ.');
    }
    const token = createSessionToken();
    const saved = await store.createSession({
      tokenHash: hashSessionToken(token), userId: account.user_id, passwordHash: account.password_hash,
    }, transaction);
    if (!saved) throw new AppError(401, 'INVALID_CREDENTIALS', 'Thông tin đăng nhập không hợp lệ.');
    if (!validLifetime(saved, saved.checked_at instanceof Date ? saved.checked_at.getTime() : now())) {
      await store.revokeSession(hashSessionToken(token), transaction);
      throw new AppError(503, 'AUTH_STORAGE_UNAVAILABLE', 'Dữ liệu phiên chưa sẵn sàng.');
    }
    return { token, expiresAt: saved.expires_at, absoluteExpiresAt: saved.absolute_expires_at };
  }

  async function resolve(token) {
    const tokenHash = hashSessionToken(token);
    if (!tokenHash) return null;
    const row = await store.resolveAndRenewSession(tokenHash);
    if (!validAccount(row) || !validLifetime(row, row.checked_at instanceof Date ? row.checked_at.getTime() : now())) return null;
    return {
      user: { id: row.user_id, role: row.role },
      profile: {
        id: row.user_id, email: row.email, role: row.role, display_name: row.display_name, phone: row.phone,
        birth_date: row.birth_date ?? null, gender: row.gender ?? null, created_at: row.account_created_at ?? null,
      },
      session: { tokenHash, expiresAt: row.expires_at, absoluteExpiresAt: row.absolute_expires_at },
    };
  }

  async function revoke(token, transaction) {
    const tokenHash = hashSessionToken(token);
    return tokenHash ? store.revokeSession(tokenHash, transaction) : false;
  }

  return { issueForVerifiedAccount, resolve, revoke };
}

const manager = createSessionManager();
module.exports = { createSessionManager, ...manager };
