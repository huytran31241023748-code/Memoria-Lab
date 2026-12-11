const { closePool } = require('../src/config/database');
const notifications = require('../src/models/auth/email-notification.model');
const { deliverRecoveryNotification } = require('../src/services/auth/recovery-email.service');

async function retryNotifications(env = process.env) {
  if (env.NODE_ENV !== 'development' || !env.SQL_DATABASE
    || env.AUTH_NOTIFICATION_DATABASE_CONFIRM !== env.SQL_DATABASE) {
    throw new Error('Chỉ chạy trên DB phát triển đã được phép và xác nhận tên DB.');
  }
  const ids = await notifications.listPendingNotifications();
  let accepted = 0;
  for (const id of ids) if (await deliverRecoveryNotification(id)) accepted += 1;
  return { examined: ids.length, accepted, pending: ids.length - accepted };
}
if (require.main === module) {
  retryNotifications().then(result => console.log(JSON.stringify(result)))
    .catch(() => { console.error('Không gửi lại được thông báo auth; kiểm tra DB và dịch vụ email.'); process.exitCode=1; })
    .finally(closePool);
}
module.exports = { retryNotifications };
