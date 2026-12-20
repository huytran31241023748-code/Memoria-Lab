// Vũ Huy: định danh khách vãng lai cho đề xuất.
// Cookie chỉ chứa 32 byte ngẫu nhiên (base64url); DB chỉ lưu SHA-256. Không nhận mã khách từ body/query/header tự khai.
// HTTPS: __Host-memoria_visitor (Secure, Path=/, không Domain). HTTP local: memoria_visitor_dev.
const { randomBytes, createHash } = require('node:crypto');
const { readSessionCookieConfig } = require('../auth/session-cookie');

const VISITOR_MAX_AGE_MS = 90 * 24 * 60 * 60 * 1000;
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

function visitorCookieConfig(req) {
  let secure;
  try {
    secure = readSessionCookieConfig().options.secure;
  } catch {
    secure = Boolean(req?.secure);
  }
  return {
    name: secure ? '__Host-memoria_visitor' : 'memoria_visitor_dev',
    options: { httpOnly: true, secure, sameSite: 'lax', path: '/', maxAge: VISITOR_MAX_AGE_MS },
  };
}

function readVisitorToken(req, name) {
  const header = req.headers?.cookie;
  if (typeof header !== 'string') return null;
  const values = header.split(';').map(part => part.trim())
    .filter(part => part.startsWith(name + '='))
    .map(part => part.slice(name.length + 1));
  // Trùng tên cookie hoặc sai định dạng thì cấp mã mới, không đoán.
  return values.length === 1 && TOKEN_PATTERN.test(values[0]) ? values[0] : null;
}

function hashVisitorToken(token) {
  return createHash('sha256').update(token, 'utf8').digest();
}

// Trả hash của khách; cấp cookie mới khi chưa có. Không ghi DB ở đây.
function ensureVisitor(req, res) {
  const config = visitorCookieConfig(req);
  let token = readVisitorToken(req, config.name);
  const isNew = !token;
  if (isNew) {
    token = randomBytes(32).toString('base64url');
    res.cookie(config.name, token, config.options);
  }
  return { hash: hashVisitorToken(token), isNew };
}

module.exports = { visitorCookieConfig, readVisitorToken, hashVisitorToken, ensureVisitor, VISITOR_MAX_AGE_MS };
