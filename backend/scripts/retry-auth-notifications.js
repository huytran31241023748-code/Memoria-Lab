// Công cụ gửi lại các thông báo xác thực tài khoản đang chờ xử lý.
const { closePool } = require('../src/config/database');
const notifications = require('../src/models/auth/email-notification.model');
const { deliverRecoveryNotification } = require('../src/services/auth/recovery-email.service');

async function retryNotifications(env = process.env) {
   // Chỉ cho phép chạy trong môi trường development
  // và khi tên database được xác nhận trùng khớp.
  if (env.NODE_ENV !== 'development' || !env.SQL_DATABASE
    || env.AUTH_NOTIFICATION_DATABASE_CONFIRM !== env.SQL_DATABASE) {
    throw new Error('Chỉ chạy trên DB phát triển đã được phép và xác nhận tên DB.');
  }
  // Lấy danh sách thông báo đang chờ gửi.
  const ids = await notifications.listPendingNotifications();
  let accepted = 0;
   // Thử gửi lại từng thông báo và đếm số lần gửi được chấp nhận.
  for (const id of ids) if (await deliverRecoveryNotification(id)) accepted += 1;
   // Trả về số lượng đã kiểm tra, được chấp nhận và còn chờ xử lý.
  return { examined: ids.length, accepted, pending: ids.length - accepted };
}
// Chỉ thực thi khi chạy trực tiếp tệp này, không thực thi khi được import
if (require.main === module) {
  retryNotifications().then(result => console.log(JSON.stringify(result)))
    .catch(() => { console.error('Không gửi lại được thông báo auth; kiểm tra DB và dịch vụ email.'); process.exitCode=1; })
    .finally(closePool);
}
// Xuất hàm để các module khác có thể sử dụng.
module.exports = { retryNotifications };
