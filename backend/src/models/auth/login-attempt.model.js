const database = require('../../config/database');
const { sql, queryAuth, authStorageError } = require('./query');

async function withAttempt(attemptKey, operation) {
  let transaction;
  try {
    transaction = new sql.Transaction(await database.getPool());
    await transaction.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);
    // Giữ khóa theo định danh trong cả lượt xác thực; request song song không vượt ngưỡng.
    const result = await queryAuth(request => request.input('key', sql.Char(64), attemptKey), `
      DECLARE @now DATETIME2 = SYSUTCDATETIME();
      IF NOT EXISTS (SELECT 1 FROM dbo.login_attempts WITH (UPDLOCK, HOLDLOCK) WHERE attempt_key = @key)
        INSERT INTO dbo.login_attempts (attempt_key, failure_count, window_started_at, blocked_until)
        VALUES (@key, 0, @now, NULL);
      SET @now = SYSUTCDATETIME();
      SELECT failure_count, window_started_at, blocked_until, @now AS checked_at
      FROM dbo.login_attempts WITH (UPDLOCK, HOLDLOCK) WHERE attempt_key = @key;
    `, transaction);
    const attempt = result.recordset[0];
    if (result.recordset.length !== 1 || !Number.isInteger(attempt?.failure_count)
      || attempt.failure_count < 0 || attempt.failure_count > 5
      || !(attempt.window_started_at instanceof Date) || !(attempt.checked_at instanceof Date)
      || (attempt.blocked_until !== null && !(attempt.blocked_until instanceof Date))) {
      throw new Error('Invalid login attempt state');
    }
    const outcome = await operation({ transaction, attempt });
    await transaction.commit();
    return outcome;
  } catch (error) {
    if (transaction) await transaction.rollback().catch(() => {});
    throw authStorageError(error);
  }
}

async function recordFailure(attemptKey, transaction) {
  const result = await queryAuth(request => request.input('key', sql.Char(64), attemptKey), `
    DECLARE @now DATETIME2 = SYSUTCDATETIME();
    UPDATE dbo.login_attempts
    SET failure_count = CASE
          WHEN blocked_until <= @now OR DATEADD(MINUTE, 15, window_started_at) <= @now THEN 1
          ELSE failure_count + 1 END,
        window_started_at = CASE
          WHEN blocked_until <= @now OR DATEADD(MINUTE, 15, window_started_at) <= @now THEN @now
          ELSE window_started_at END,
        blocked_until = CASE WHEN (CASE
          WHEN blocked_until <= @now OR DATEADD(MINUTE, 15, window_started_at) <= @now THEN 1
          ELSE failure_count + 1 END) >= 5 THEN DATEADD(MINUTE, 15, @now) ELSE NULL END
    OUTPUT INSERTED.failure_count, INSERTED.window_started_at, INSERTED.blocked_until, @now AS checked_at
    WHERE attempt_key = @key AND (blocked_until IS NULL OR blocked_until <= @now);
  `, transaction);
  return result.recordset[0];
}

async function clearFailures(attemptKey, transaction) {
  await queryAuth(request => request.input('key', sql.Char(64), attemptKey),
    'DELETE FROM dbo.login_attempts WHERE attempt_key = @key;', transaction);
}

module.exports = { withAttempt, recordFailure, clearFailures };
