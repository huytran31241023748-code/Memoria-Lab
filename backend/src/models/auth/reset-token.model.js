const { AppError } = require('../../utils/app-error');
const { sql, queryAuth } = require('./query');
const { authTransaction } = require('./transaction');
const invalidLink = () => new AppError(400, 'RESET_LINK_INVALID', 'Liên kết đặt lại mật khẩu không hợp lệ, đã hết hạn hoặc đã được sử dụng.');

async function insertResetToken({ userId, tokenHash, preserveExisting = false }) {
  return authTransaction(async transaction => {
    const account = await queryAuth(request => request.input('id', sql.Int, userId), `
      SELECT user_id FROM dbo.users WITH (UPDLOCK, HOLDLOCK) WHERE user_id=@id AND status='active';
    `, transaction);
    if (!account.recordset.length) throw new AppError(400, 'RESET_UNAVAILABLE', 'Công việc khôi phục chưa thể xử lý.');
    await queryAuth(request => {
      request.input('user_id', sql.Int, userId);
      request.input('hash', sql.Binary(32), tokenHash);
      request.input('preserve', sql.Bit, preserveExisting);
    }, `
      DECLARE @now DATETIME2 = SYSUTCDATETIME();
      UPDATE dbo.password_reset_requests SET used_at=@now WHERE @preserve=0 AND user_id=@user_id AND used_at IS NULL;
      INSERT INTO dbo.password_reset_requests(token_hash,user_id,created_at,expires_at,used_at)
      VALUES(@hash,@user_id,@now,DATEADD(MINUTE,30,@now),NULL);
    `, transaction);
  });
}

async function findUsableResetToken(tokenHash) {
  const result = await queryAuth(request => request.input('hash', sql.Binary(32), tokenHash), `
    SELECT r.user_id FROM dbo.password_reset_requests AS r
    INNER JOIN dbo.users AS u ON u.user_id=r.user_id
    WHERE r.token_hash=@hash AND r.used_at IS NULL AND r.expires_at>SYSUTCDATETIME() AND u.status='active';
  `);
  return result.recordset[0] || null;
}

async function invalidateResetToken(tokenHash) {
  await queryAuth(request => request.input('hash', sql.Binary(32), tokenHash), `
    UPDATE dbo.password_reset_requests SET used_at=SYSUTCDATETIME() WHERE token_hash=@hash AND used_at IS NULL;
  `);
}

async function consumeResetToken({ tokenHash, passwordHash, eventKey }) {
  return authTransaction(async transaction => {
    // Con trỏ không cấp quyền. Đọc không giữ khóa token, rồi khóa user trước token
    // để tránh đảo thứ tự khóa với yêu cầu reset. UPDATE sau đó kiểm tra lại mọi điều kiện.
    const token = await queryAuth(request => request.input('hash', sql.Binary(32), tokenHash),
      'SELECT user_id FROM dbo.password_reset_requests WITH (READUNCOMMITTED) WHERE token_hash=@hash;', transaction);
    const userId = token.recordset[0]?.user_id;
    if (!userId) throw invalidLink();
    const account = await queryAuth(request => request.input('id', sql.Int, userId), `
      SELECT user_id FROM dbo.users WITH (UPDLOCK,HOLDLOCK) WHERE user_id=@id AND status='active';
    `, transaction);
    if (!account.recordset.length) throw invalidLink();
    const consumed = await queryAuth(request => {
      request.input('hash', sql.Binary(32), tokenHash);
      request.input('user_id', sql.Int, userId);
    }, `
      UPDATE dbo.password_reset_requests SET used_at=SYSUTCDATETIME()
      OUTPUT INSERTED.user_id
      WHERE token_hash=@hash AND user_id=@user_id AND used_at IS NULL AND expires_at>SYSUTCDATETIME();
    `, transaction);
    if (consumed.recordset.length !== 1) throw invalidLink();
    await queryAuth(request => {
      request.input('id', sql.Int, userId);
      request.input('password_hash', sql.VarChar(255), passwordHash);
      request.input('event_key', sql.VarChar(128), eventKey);
    }, `
      DECLARE @now DATETIME2=SYSUTCDATETIME();
      UPDATE dbo.users SET password_hash=@password_hash,updated_at=@now WHERE user_id=@id;
      UPDATE dbo.password_reset_requests SET used_at=@now WHERE user_id=@id AND used_at IS NULL;
      UPDATE dbo.auth_sessions SET revoked_at=@now WHERE user_id=@id AND revoked_at IS NULL;
      INSERT INTO dbo.email_outbox(user_id,order_id,event_key,kind,status,attempts,last_error,created_at,sent_at)
      VALUES(@id,NULL,@event_key,'password_changed','pending',0,NULL,@now,NULL);
    `, transaction);
    return { userId, eventKey };
  });
}
module.exports = { insertResetToken, findUsableResetToken, invalidateResetToken, consumeResetToken };
