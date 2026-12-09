const { randomBytes, scrypt, timingSafeEqual } = require('node:crypto');
const { promisify } = require('node:util');
const { AppError } = require('../app-error');

const deriveKey = promisify(scrypt);
const PARAMETERS = Object.freeze({ N: 131072, r: 8, p: 1, maxmem: 256 * 1024 * 1024 });
const PREFIX = 'scrypt$v1$131072$8$1';
// Record giả để email không tồn tại/hash lỗi vẫn chịu cùng chi phí KDF khi login.
const DUMMY_RECORD = `${PREFIX}$${randomBytes(16).toString('base64')}$${randomBytes(64).toString('base64')}`;
let activeHashes = 0;

async function derive(password, salt) {
  if (typeof password !== 'string') throw new TypeError('Mật khẩu phải là chuỗi.');
  // Giới hạn tài nguyên process; không thay giới hạn thử sai theo tài khoản trong SQL.
  if (activeHashes >= 2) throw new AppError(503, 'AUTH_BUSY', 'Hệ thống đang bận. Vui lòng thử lại.');
  activeHashes += 1;
  try {
    return await deriveKey(password, salt, 64, PARAMETERS);
  } finally {
    activeHashes -= 1;
  }
}

function decodeBase64(value, size) {
  const bytes = Buffer.from(value, 'base64');
  return bytes.length === size && bytes.toString('base64') === value ? bytes : null;
}

function parseRecord(record) {
  if (typeof record !== 'string' || record.length > 255) return null;
  const parts = record.split('$');
  if (parts.length !== 7 || parts.slice(0, 5).join('$') !== PREFIX) return null;
  const salt = decodeBase64(parts[5], 16);
  const key = decodeBase64(parts[6], 64);
  return salt && key ? { salt, key } : null;
}

async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await derive(password, salt);
  return `${PREFIX}$${salt.toString('base64')}$${key.toString('base64')}`;
}

async function verifyPassword(password, record) {
  const parsed = parseRecord(record);
  if (!parsed || typeof password !== 'string') return false;
  const candidate = await derive(password, parsed.salt);
  return timingSafeEqual(candidate, parsed.key);
}

async function verifyLoginPassword(password, record) {
  const usable = parseRecord(record);
  const matched = await verifyPassword(password, usable ? record : DUMMY_RECORD);
  return Boolean(usable) && matched;
}

module.exports = { hashPassword, verifyPassword, verifyLoginPassword };
