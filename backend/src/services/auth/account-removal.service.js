const { deletionMessage } = require('./otp-message');
const { createHmac, randomInt } = require('node:crypto');
const { AppError } = require('../../utils/app-error');
const { bodyFields, newPassword } = require('../../validators/auth/input-rules');
const { verifyPassword } = require('../../utils/auth/password');
const accounts = require('../../models/auth/account.model');
const store = require('../../models/auth/account-removal.model');
const mail = require('../email.service');

// Không nhận mã tài khoản hoặc địa chỉ gửi thư từ biểu mẫu.
function customer({ user, auth }) {
  const tokenHash = auth?.session?.tokenHash;
  if (user?.role !== 'customer' || auth?.profile?.id !== user.id || !auth.profile.email
      || !Buffer.isBuffer(tokenHash) || tokenHash.length !== 32)
    throw new AppError(403, 'FORBIDDEN', 'Bạn không có quyền thực hiện thao tác này.');
  return { id: user.id, email: auth.profile.email, tokenHash };
}

// Chỉ gỡ Google khi khách chứng minh vẫn đăng nhập được bằng mật khẩu.
async function unlink(command) {
  const owner = customer(command);
  bodyFields(command.body, ['current_password']);
  // Mật khẩu phải dùng được ở biểu mẫu đăng nhập sau khi bỏ Google.
  const password = newPassword(command.body.current_password);
  const account = await accounts.findOwnPassword(owner.id);
  if (!account || !await verifyPassword(password, account.password_hash))
    throw new AppError(400, 'CURRENT_PASSWORD_INVALID', 'Mật khẩu Memoria Lab chưa đúng.');
  if (!await store.unlink(owner, account.password_hash))
    throw new AppError(409, 'NOT_LINKED', 'Tài khoản chưa liên kết Google.');
  return { unlinked: true };
}

// Ràng buộc OTP với mục đích, tài khoản, địa chỉ nhận và phiên yêu cầu.
function digest(owner, code) {
  const key = process.env.SESSION_SECRET;
  if (!key || key.length < 32) throw new AppError(503, 'AUTH_CONFIG_REQUIRED', 'Chưa cấu hình xác thực.');
  return createHmac('sha256', key).update(owner.tokenHash)
    .update(JSON.stringify(['delete-account', owner.id, owner.email, code])).digest();
}

// Lưu giá trị băm và kiểm tra thời gian chờ trước khi yêu cầu Brevo gửi mã.
async function requestCode(command) {
  const owner = customer(command);
  bodyFields(command.body, []);
  // Giữ mã dưới dạng chuỗi để không mất chữ số 0 ở đầu.
  const code = String(randomInt(1000000)).padStart(6, '0');
  if (!await store.reserve(owner, digest(owner, code)))
    throw new AppError(429, 'OTP_COOLDOWN', 'Vui lòng chờ một phút kể từ lần gửi trước rồi thử lại.');
  try {
    // Gửi cả hai định dạng thư đến địa chỉ đã xác thực của chủ phiên.
    await mail.sendEmail({ to: owner.email, ...deletionMessage(code) });
  } catch {
    throw new AppError(503, 'EMAIL_SERVICE_UNAVAILABLE', 'Chưa gửi được email. Vui lòng thử lại sau một phút.');
  }
  return { sent: true };
}

// Chỉ chuyển mã đúng định dạng cho giao dịch xác nhận và ẩn danh hồ sơ.
async function remove(command) {
  const owner = customer(command);
  bodyFields(command.body, ['otp']);
  const code = command.body.otp;
  // Loại mã sai định dạng trước khi tính lượt thử trong cơ sở dữ liệu.
  if (typeof code !== 'string' || !/^[0-9]{6}$/.test(code) || !await store.remove(owner, digest(owner, code)))
    throw new AppError(400, 'INVALID_DELETE_OTP', 'Mã không đúng, đã hết hạn hoặc đã hết lượt thử. Vui lòng kiểm tra hoặc gửi lại mã.');
  return { deleted: true };
}

module.exports = { unlink, requestCode, remove };
