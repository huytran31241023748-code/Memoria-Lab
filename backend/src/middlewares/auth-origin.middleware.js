const { AppError } = require('../utils/app-error');
const { readSessionCookieConfig } = require('../utils/auth/session-cookie');

// Áp dụng cho auth đã triển khai; không tự đổi giao tiếp các module còn lại.
function checkOrigin(req, res, next, allowNoCookie) {
  // Không có cookie thì requireAuth phía sau sẽ trả 401; không có phiên để thay đổi.
  if (allowNoCookie && !req.headers?.cookie) return next();
  let config;
  try { config = readSessionCookieConfig(); } catch (error) { return next(error); }
  const origin = req.get('Origin');
  let source = origin;
  if (origin === undefined) {
    try { source = new URL(req.get('Referer')).origin; } catch { source = null; }
  }
  if (!source || source !== config.origin) {
    return next(new AppError(403, 'CSRF_REJECTED', 'Không thể xác nhận yêu cầu. Vui lòng thử lại từ website.'));
  }
  return next();
}

function requireAuthOrigin(req, res, next) {
  return checkOrigin(req, res, next, true);
}

function requirePublicAuthOrigin(req, res, next) {
  return checkOrigin(req, res, next, false);
}

module.exports = { requireAuthOrigin, requirePublicAuthOrigin };
