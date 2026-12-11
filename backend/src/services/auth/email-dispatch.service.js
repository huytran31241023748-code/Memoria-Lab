const notifications = require('../../models/auth/email-notification.model');
const { deliverRecoveryNotification } = require('./recovery-email.service');

let running = null;
let scheduled = false;

function drainNotifications() {
  if (running) return running;
  running = (async () => {
    const keys = await notifications.listPendingNotifications();
    for (const key of keys) await deliverRecoveryNotification(key);
  })().finally(() => { running = null; });
  return running;
}

function wakeNotifications() {
  if (scheduled || process.env.NODE_ENV === 'test'
    || !process.env.BREVO_API_KEY || !process.env.BREVO_SENDER_EMAIL) return;
  scheduled = true;
  setImmediate(() => {
    scheduled = false;
    drainNotifications().catch(() => console.error('AUTH_EMAIL_QUEUE_UNAVAILABLE'));
  });
}

function startNotifications() {
  if (!process.env.BREVO_API_KEY || !process.env.BREVO_SENDER_EMAIL) return () => {};
  wakeNotifications();
  const timer = setInterval(wakeNotifications, 30000);
  timer.unref();
  return () => clearInterval(timer);
}

module.exports = { wakeNotifications, startNotifications, drainNotifications };
