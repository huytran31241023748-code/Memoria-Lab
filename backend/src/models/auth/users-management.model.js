const db = require('../payments/db-session.model');

async function listUsers({offset, limit}) {
  const request = await db.createRequest();
  request.input('offset', db.sql.Int, offset);
  request.input('limit', db.sql.Int, limit);
  const result = await request.query(`
    SELECT COUNT(*) AS total FROM dbo.users;
    SELECT user_id, display_name, email, phone, role, status, CONVERT(CHAR(10), created_at, 23) AS created_at,
           CONVERT(CHAR(10), birth_date, 23) AS birth_date, gender
    FROM dbo.users ORDER BY created_at DESC, user_id DESC
    OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY;
  `);
  return {total:Number(result.recordsets?.[0]?.[0]?.total || 0), users:result.recordsets?.[1] || []};
}
async function updateStatus({userId, status}) {
  return db.runInTransaction(null, async transaction => {
    const request = await db.createRequest(transaction);
    request.input('userId', db.sql.Int, userId);
    request.input('status', db.sql.VarChar(16), status);
    const result = await request.query(`
      UPDATE dbo.users SET status = @status, updated_at = SYSUTCDATETIME()
      OUTPUT INSERTED.user_id, INSERTED.status WHERE user_id = @userId;
      IF @status = 'locked'
        UPDATE dbo.auth_sessions SET revoked_at = SYSUTCDATETIME()
        WHERE user_id = @userId AND revoked_at IS NULL;
    `);
    return result.recordset?.[0] || null;
  });
}
module.exports = {listUsers, updateStatus};
