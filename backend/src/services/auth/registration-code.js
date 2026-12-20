// Dùng chung bố cục thư OTP, giữ nội dung đăng ký riêng với xác nhận xóa.
const { registrationMessage } = require('./otp-message');
const { randomInt, createHmac } = require('node:crypto');
const store = require('../../models/auth/identity.model');
const mail = require('../email.service');
const { AppError } = require('../../utils/app-error');

// Dùng HMAC gắn mã với email và mục đích đăng ký để cơ sở dữ liệu không cần lưu mã gốc.
function digest(email, code) {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new AppError(503, 'AUTH_CONFIG_REQUIRED', 'Chưa cấu hình xác thực.');
  return createHmac('sha256', secret).update('register:' + email + ':' + code).digest();
}

// Bù số 0 ở đầu để mọi mã ngẫu nhiên đều có đủ sáu chữ số.
async function send(email) {
  const code = String(randomInt(1000000)).padStart(6, '0');
  // Kiểm tra khoảng chờ gửi lại trước khi gọi dịch vụ email.
  if (!await store.reserve(email, digest(email, code))) {
    throw new AppError(429, 'OTP_COOLDOWN', 'Vui lòng đợi một phút trước khi gửi lại.');
  }
  // Trả thông báo chung nếu không gửi được thư qua Brevo.
  try {
    await mail.sendEmail({ to: email, ...registrationMessage(code) });
  } catch {
    throw new AppError(503, 'EMAIL_SERVICE_UNAVAILABLE', 'Chưa gửi được mã xác nhận.');
  }
}
module.exports = { send, digest, registrationMessage };
