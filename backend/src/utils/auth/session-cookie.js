const { AppError } = require('../app-error');
const { hashSessionToken } = require('./session-token');

function readSessionCookieConfig(env = process.env) {
  let url;
  try {
    url = new URL(env.APP_BASE_URL);
  } catch {
    throw new AppError(503, 'AUTH_CONFIG_REQUIRED', 'Cấu hình xác thực chưa sẵn sàng.');
  }
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  const development = ['development', 'test'].includes(env.NODE_ENV);
  if (url.username || url.password || url.search || url.hash || url.pathname !== '/') {
    throw new AppError(503, 'AUTH_CONFIG_REQUIRED', 'Cấu hình xác thực chưa sẵn sàng.');
  }
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && local && development)) {
    throw new AppError(503, 'AUTH_CONFIG_REQUIRED', 'Xác thực yêu cầu môi trường HTTPS hợp lệ.');
  }
  const secure = url.protocol === 'https:';
  return {
    name: secure ? '__Host-memoria_session' : 'memoria_session_dev',
    origin: url.origin,
    options: { httpOnly: true, secure, sameSite: 'lax', path: '/' },
  };
}

function readSessionCookie(req, config) {
  const header = req.headers?.cookie;
  if (typeof header !== 'string') return null;
  const values = header.split(';').map(part => part.trim())
    .filter(part => part.startsWith(config.name + '='))
    .map(part => part.slice(config.name.length + 1));
  // Hai cookie cùng tên có thể gây nhập nhằng; không chọn một giá trị tùy ý.
  if (values.length !== 1) return null;
  return hashSessionToken(values[0]) ? values[0] : null;
}

function setSessionCookie(res, config, session, now = Date.now()) {
  if (!hashSessionToken(session.token)) throw new TypeError('Mã phiên không hợp lệ.');
  const remaining = session.absoluteExpiresAt.getTime() - now;
  if (!Number.isFinite(remaining) || remaining <= 0) {
    throw new TypeError('Thời hạn phiên không hợp lệ.');
  }
  res.cookie(config.name, session.token, { ...config.options, maxAge: Math.min(remaining, 24 * 60 * 60 * 1000) });
}

function clearSessionCookie(res, config) {
  res.clearCookie(config.name, config.options);
}

module.exports = { readSessionCookieConfig, readSessionCookie, setSessionCookie, clearSessionCookie };
