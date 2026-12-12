const { AppError } = require('../utils/app-error');
const { requireRole } = require('./role.middleware');
const sessions = require('../services/auth/session-manager');
const { readSessionCookieConfig, readSessionCookie, clearSessionCookie } = require('../utils/auth/session-cookie');

// Chỉ đọc cookie và tra phiên/account ở server, không đọc user/role từ body/query/header tự khai.
function requireAuth(req, res, next) {
  res?.set('Cache-Control', 'no-store');
  if (req.user) return next(); // Danh tính do middleware server trước đó đã gắn.
  const denied = () => next(new AppError(401, 'AUTH_REQUIRED', 'Vui lòng đăng nhập để tiếp tục.'));
  if (!req.headers?.cookie) return denied();
  let config, token;
  try {
    config = readSessionCookieConfig();
    token = readSessionCookie(req, config);
  } catch (error) {
    return next(error);
  }
  if (!token) return denied();
  return sessions.resolve(token).then(auth => {
    if (!auth) {
      clearSessionCookie(res, config);
      return denied();
    }
    req.user = auth.user;
    req.auth = auth;
    res.set('Cache-Control', 'no-store');
    return next();
  }).catch(next);
}
const customerRole = requireRole('customer');
function requireCustomer(req, res, next) {
  return requireAuth(req, res, error => {
    if (error) return next(error);
    customerRole(req, res, next);
  });
}

module.exports = { requireAuth, requireCustomer };
