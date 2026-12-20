const { createHmac } = require('node:crypto');
const { AppError } = require('../app-error');

function loginAttemptKey(email, env = process.env) {
  const secret = env.SESSION_SECRET;
  // Không tạo khóa đếm lượt thử nếu khóa bí mật của máy chủ chưa đủ độ dài.
  if (typeof secret !== 'string' || Buffer.byteLength(secret, 'utf8') < 32) {
    throw new AppError(503, 'AUTH_CONFIG_REQUIRED', 'Cấu hình xác thực chưa sẵn sàng.');
  }
  return createHmac('sha256', secret).update('memoria:login-attempt:v1\0').update(email, 'ascii').digest('hex');
// Dùng HMAC để các lần thử cùng email có chung khóa mà không lưu email gốc làm khóa đếm.
}

module.exports = { loginAttemptKey };
