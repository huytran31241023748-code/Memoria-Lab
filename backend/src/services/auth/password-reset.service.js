const { randomBytes } = require('node:crypto');
const { AppError } = require('../../utils/app-error');
const validator = require('../../validators/auth/password-reset.validator');
const notifications = require('../../models/auth/email-notification.model');
const tokens = require('../../models/auth/reset-token.model');
const mail = require('./recovery-email.service');
const { hashPassword } = require('../../utils/auth/password');

async function requestPasswordReset(command) {
  const { email } = validator.requestPasswordReset(command.body);
  const eventKey = `auth:password_reset:${randomBytes(32).toString('hex')}`;
  // Một câu SQL INSERT SELECT cho mọi email; không chờ SMTP hoặc trả số dòng.
  await notifications.enqueueResetRequest({ email, eventKey });
  return { requested: true };
}
async function completePasswordReset(command) {
  const data = validator.completePasswordReset(command.body);
  if (!await tokens.findUsableResetToken(data.tokenHash)) {
    throw new AppError(400, 'RESET_LINK_INVALID', 'Liên kết đặt lại mật khẩu không hợp lệ, đã hết hạn hoặc đã được sử dụng.');
  }
  const eventKey = `auth:password_changed:${data.tokenHash.toString('hex')}`;
  await tokens.consumeResetToken({ tokenHash: data.tokenHash, passwordHash: await hashPassword(data.password), eventKey });
  const sent = await mail.deliverRecoveryNotification(eventKey);
  return { passwordChanged: true, notification: sent ? 'accepted' : 'pending' };
}
module.exports = { requestPasswordReset, completePasswordReset };
