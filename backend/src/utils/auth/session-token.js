const { randomBytes, createHash } = require('node:crypto');

// Sinh mã phiên từ 32 byte ngẫu nhiên và mã hóa dưới dạng base64url.
function createSessionToken() {
  return randomBytes(32).toString('base64url');
}

function hashSessionToken(token) {
  // Loại mã sai độ dài hoặc có nhiều cách biểu diễn trước khi băm để tra phiên.
  if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const bytes = Buffer.from(token, 'base64url');
  if (bytes.length !== 32 || bytes.toString('base64url') !== token) return null;
  return createHash('sha256').update(token, 'ascii').digest();
}

module.exports = { createSessionToken, hashSessionToken };
