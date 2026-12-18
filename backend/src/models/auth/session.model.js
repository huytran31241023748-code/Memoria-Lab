const { sql, queryAuth } = require('./query');

// Chỉ cấp phiên khi tài khoản vẫn hoạt động và mật khẩu chưa đổi từ lúc xác thực.
async function createSession({ tokenHash, userId, passwordHash }, transaction) {
  const result = await queryAuth(request => {
    request.input('token_hash', sql.Binary(32), tokenHash);
    request.input('user_id', sql.Int, userId);
    request.input('password_hash', sql.VarChar(255), passwordHash);
  }, `
    DECLARE @now DATETIME2 = SYSUTCDATETIME();
    INSERT INTO dbo.auth_sessions
      (session_token_hash, user_id, created_at, expires_at, absolute_expires_at, revoked_at)
    OUTPUT INSERTED.created_at, INSERTED.expires_at, INSERTED.absolute_expires_at,
      INSERTED.revoked_at, @now AS checked_at
    SELECT @token_hash, u.user_id, @now, DATEADD(MINUTE, 30, @now), DATEADD(HOUR, 24, @now), NULL
    FROM dbo.users AS u WITH (UPDLOCK, HOLDLOCK)
    WHERE u.user_id = @user_id AND u.status = 'active'
      AND u.password_hash COLLATE Latin1_General_100_BIN2 = @password_hash;
  `, transaction);
  return result.recordset[0] || null;
}

// Gia hạn phiên còn hiệu lực theo thời điểm truy cập, không vượt thời hạn tuyệt đối.
async function resolveAndRenewSession(tokenHash) {
  const result = await queryAuth(request => {
    request.input('token_hash', sql.Binary(32), tokenHash);
  }, `
    DECLARE @now DATETIME2 = SYSUTCDATETIME();
    UPDATE s
    SET expires_at = CASE
      WHEN DATEADD(MINUTE, 30, @now) < s.absolute_expires_at THEN DATEADD(MINUTE, 30, @now)
      ELSE s.absolute_expires_at END
    OUTPUT u.user_id, u.role, u.status, u.email, u.display_name, u.phone,
      CONVERT(CHAR(10), u.birth_date, 23) AS birth_date, u.gender,
      CONVERT(CHAR(10), u.created_at, 23) AS account_created_at,
      INSERTED.created_at, INSERTED.expires_at, INSERTED.absolute_expires_at, INSERTED.revoked_at,
      @now AS checked_at
    FROM dbo.auth_sessions AS s
    INNER JOIN dbo.users AS u ON u.user_id = s.user_id
    WHERE s.session_token_hash = @token_hash AND s.revoked_at IS NULL
      AND s.expires_at > @now AND s.absolute_expires_at > @now AND u.status = 'active';
  `);
  return result.recordset[0] || null;
}

// Thu hồi theo giá trị băm của mã phiên để chỉ kết thúc lần đăng nhập tương ứng.
async function revokeSession(tokenHash, transaction) {
  const result = await queryAuth(request => {
    request.input('token_hash', sql.Binary(32), tokenHash);
  }, `
    UPDATE dbo.auth_sessions SET revoked_at = SYSUTCDATETIME()
    WHERE session_token_hash = @token_hash AND revoked_at IS NULL;
  `, transaction);
  return result.rowsAffected[0] > 0;
}

module.exports = { createSession, resolveAndRenewSession, revokeSession };
