const notifications = require('../../models/auth/email-notification.model');
const { deliverRecoveryNotification } = require('./recovery-email.service');

// Theo dõi trạng thái xử lý và lịch đánh thức hàng đợi email.
let running = null;
let scheduled = false;

// Lấy danh sách thông báo đang chờ và gửi lần lượt.
function drainNotifications() {
  if (running) return running;
  running = (async () => {
    const keys = await notifications.listPendingNotifications();
    for (const key of keys) await deliverRecoveryNotification(key);
  })().finally(() => { running = null; });
  return running;
}

// Lên lịch xử lý hàng đợi khi có thông báo cần gửi.
function wakeNotifications() {
  if (scheduled || process.env.NODE_ENV === 'test'
    || !process.env.BREVO_API_KEY || !process.env.BREVO_SENDER_EMAIL) return;
  scheduled = true;
  setImmediate(() => {
    scheduled = false;
    drainNotifications().catch(() => console.error('AUTH_EMAIL_QUEUE_UNAVAILABLE'));
  });
}

// Khởi động tác vụ xử lý định kỳ mỗi 30 giây.
function startNotifications() {
  if (!process.env.BREVO_API_KEY || !process.env.BREVO_SENDER_EMAIL) return () => {};
  wakeNotifications();
  const timer = setInterval(wakeNotifications, 30000);
  timer.unref();
  return () => clearInterval(timer);
}

module.exports = { wakeNotifications, startNotifications, drainNotifications };
