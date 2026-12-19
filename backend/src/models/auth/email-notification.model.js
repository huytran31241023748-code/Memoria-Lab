// Model quản lý hàng đợi email xác thực tài khoản trong SQL Server.
const { sql, queryAuth } = require('./query');
const { authTransaction } = require('./transaction');
// Khóa xử lý theo eventKey để tránh nhiều tiến trình gửi cùng một thông báo.
async function withNotificationLock(eventKey, operation) {
  return authTransaction(async transaction => {
    const lock = await queryAuth(request => request.input('key', sql.NVarChar(255), 'memoria:email:' + eventKey), `
      DECLARE @result INT;
      EXEC @result = sys.sp_getapplock @Resource=@key, @LockMode='Exclusive',
        @LockOwner='Transaction', @LockTimeout=0;
      SELECT @result AS code;
    `, transaction);
    if (lock.recordset[0].code < 0) return false;
    return operation();
  });
}
// Thêm yêu cầu đặt lại mật khẩu vào email_outbox nếu tài khoản đang hoạt động.
async function enqueueResetRequest({ email, eventKey }) {
  await queryAuth(request => {
    request.input('email', sql.VarChar(254), email);
    request.input('event_key', sql.VarChar(128), eventKey);
  }, `
    INSERT INTO dbo.email_outbox(user_id,order_id,event_key,kind,status,attempts,last_error,created_at,sent_at)
    SELECT user_id,NULL,@event_key,'password_reset','pending',0,NULL,SYSUTCDATETIME(),NULL
    FROM dbo.users WHERE email=@email AND status='active';
  `);
}
// Nhận thông báo cần gửi, cập nhật trạng thái và thời điểm thử gửi.
// Chỉ xử lý email xác thực hợp lệ trong khoảng idempotency 14 phút.
async function claimNotification(eventKey) {
  const result = await queryAuth(request => request.input('key', sql.VarChar(128), eventKey), `
    UPDATE n SET status='sending',attempts=attempts+1,
      first_attempt_at=COALESCE(first_attempt_at,SYSUTCDATETIME()),
      last_attempt_at=SYSUTCDATETIME(),last_error=NULL
    OUTPUT INSERTED.email_id,INSERTED.event_key,INSERTED.kind,INSERTED.user_id,INSERTED.created_at,INSERTED.attempts,u.email
    FROM dbo.email_outbox AS n INNER JOIN dbo.users AS u ON u.user_id=n.user_id
    WHERE n.event_key=@key AND n.event_key LIKE 'auth:%' AND n.order_id IS NULL
      AND n.kind IN ('password_reset','password_changed') AND n.status IN ('pending','failed','sending')
      AND (n.first_attempt_at IS NULL OR n.first_attempt_at>=DATEADD(minute,-14,SYSUTCDATETIME()))
      AND u.status='active';
  `);
  return result.recordset[0] || null;
}
// Đánh dấu thông báo đã gửi thành công và ghi nhận thời điểm gửi
async function markSent(eventKey) {
  await queryAuth(request => request.input('key', sql.VarChar(128), eventKey), `
    UPDATE dbo.email_outbox SET status='sent',sent_at=SYSUTCDATETIME(),last_error=NULL
    WHERE event_key=@key AND event_key LIKE 'auth:%' AND order_id IS NULL
      AND kind IN ('password_reset','password_changed') AND status='sending';
  `);
}
// Chuyển thông báo sang trạng thái thất bại khi chưa xác nhận gửi thành công.
async function releaseNotification(eventKey) {
  await queryAuth(request => request.input('key', sql.VarChar(128), eventKey), `
    UPDATE dbo.email_outbox SET status='failed',last_error=N'AUTH_EMAIL_DELIVERY_UNCONFIRMED'
    WHERE event_key=@key AND event_key LIKE 'auth:%' AND order_id IS NULL
      AND kind IN ('password_reset','password_changed') AND status='sending';
  `);
}
// Đánh dấu hết hạn các thông báo quá 14 phút và lấy tối đa 20 thông báo
// còn trong thời hạn để tiếp tục xử lý.
async function listPendingNotifications() {
  const result = await queryAuth(() => {}, `
    UPDATE dbo.email_outbox SET status='failed',last_error=N'EMAIL_IDEMPOTENCY_WINDOW_EXPIRED'
    WHERE event_key LIKE 'auth:%' AND order_id IS NULL
      AND kind IN ('password_reset','password_changed') AND status IN ('pending','failed','sending')
      AND first_attempt_at < DATEADD(minute,-14,SYSUTCDATETIME());
    SELECT TOP (20) event_key FROM dbo.email_outbox
    WHERE event_key LIKE 'auth:%' AND order_id IS NULL
      AND kind IN ('password_reset','password_changed') AND status IN ('pending','failed','sending')
      AND (first_attempt_at IS NULL OR first_attempt_at>=DATEADD(minute,-14,SYSUTCDATETIME()))
    ORDER BY created_at,email_id;
  `);
  return result.recordset.map(row => row.event_key);
}
// Xuất các hàm phục vụ quản lý và xử lý email xác thực.
module.exports = { enqueueResetRequest, claimNotification, markSent, releaseNotification, listPendingNotifications, withNotificationLock };
