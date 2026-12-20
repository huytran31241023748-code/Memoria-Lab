const emailService = require('../email.service');
const notifications = require('../../models/auth/email-notification.model');
const { readSessionCookieConfig } = require('../../utils/auth/session-cookie');
const { AppError } = require('../../utils/app-error');
const tokens = require('../../models/auth/reset-token.model');
const { createSessionToken, hashSessionToken } = require('../../utils/auth/session-token');

// Gửi email và kiểm tra trạng thái tiếp nhận từ nhà cung cấp.
async function sendAccepted(message, eventKey) {
  try {
    const email = { ...message };
    if (eventKey) email.eventKey = eventKey;
    const receipt = await emailService.sendEmail(email);
    if (receipt?.accepted !== true && !(Array.isArray(receipt?.accepted) && receipt.accepted.includes(message.to))) {
      throw new Error('Email transport did not accept recipient');
    }
  } catch (cause) {
    const error = new AppError(503, 'EMAIL_SERVICE_UNAVAILABLE', 'Chưa thể gửi email lúc này. Vui lòng thử lại sau.');
    error.deliveryRejected = cause?.code === 'EMAIL_PROVIDER_ERROR' && cause.status >= 400 && cause.status < 500 && ![408, 409, 429].includes(cause.status);
    throw error;
  }
}
// Tạo liên kết đặt lại mật khẩu có hiệu lực trong 30 phút.
async function sendResetLink(email, token, eventKey) {
  const { origin } = readSessionCookieConfig();
  const url = new URL('/password-reset.html', origin);
  url.searchParams.set('token', token);
  await sendAccepted({ to: email, subject: 'Memoria Lab — Khôi phục mật khẩu',
    text: `Bạn đã yêu cầu đặt lại mật khẩu Memoria Lab.\n\nMở liên kết sau để tạo mật khẩu mới:\n${url.href}\n\nLiên kết dùng một lần, có hiệu lực trong 30 phút. Nếu bạn không yêu cầu, hãy bỏ qua email này. Không chia sẻ liên kết với người khác.` }, eventKey);
}
// Khóa sự kiện để tránh xử lý gửi email trùng lặp đồng thời.
async function deliverRecoveryNotification(eventKey) {
  return notifications.withNotificationLock(eventKey, () => deliverLockedNotification(eventKey));
}

// Xử lý gửi email theo loại thông báo và cập nhật trạng thái hàng đợi.
async function deliverLockedNotification(eventKey) {
  let claimed = false;
  let tokenHash = null;

  try {
    const row = await notifications.claimNotification(eventKey);
    if (!row) return false;
    claimed = true;
    if (row.kind === 'password_reset') {
      const token = createSessionToken();
      tokenHash = hashSessionToken(token);
      await tokens.insertResetToken({ userId: row.user_id, tokenHash, ...(row.attempts > 1 ? { preserveExisting: true } : {}) });
      await sendResetLink(row.email, token, eventKey);
    } else if (row.kind === 'password_changed') {
      await sendAccepted({ to: row.email, subject: 'Memoria Lab — Mật khẩu đã được thay đổi',
        text: `Mật khẩu tài khoản Memoria Lab của bạn đã được thay đổi lúc ${row.created_at.toISOString()} (UTC).\n\nCác phiên đăng nhập cũ đã được thu hồi. Bạn có thể đăng nhập lại bằng mật khẩu mới. Nếu không thực hiện thay đổi này, hãy liên hệ bộ phận hỗ trợ Memoria Lab.` }, eventKey);
    } else throw new Error('Unsupported auth email kind');
    await notifications.markSent(eventKey);
    return true;
  } catch (error) {
    if (tokenHash && error.deliveryRejected) await tokens.invalidateResetToken(tokenHash).catch(() => {});
    if (claimed) await notifications.releaseNotification(eventKey).catch(() => {});
    return false; // Công việc vẫn giữ event_key; không rollback mật khẩu đã commit.
  }
}
module.exports = { sendResetLink, deliverRecoveryNotification };
