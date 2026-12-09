const { sql, queryAuth } = require('./query');
async function findAccountByEmail(data, transaction) {
  const result = await queryAuth(request => request.input('email', sql.VarChar(254), data.email), `
    SELECT user_id, email, password_hash, role, display_name, phone, status
    FROM dbo.users WHERE email = @email;
  `, transaction);
  return result.recordset[0] || null;
}
async function insertAccount(data, transaction) {
  const result = await queryAuth(request => {
    request.input('email', sql.VarChar(254), data.email);
    request.input('password_hash', sql.VarChar(255), data.password_hash);
    request.input('display_name', sql.NVarChar(200), data.display_name);
    request.input('phone', sql.VarChar(10), data.phone);
  }, `
    INSERT INTO dbo.users (email, password_hash, role, display_name, phone, status, created_at, updated_at)
    OUTPUT INSERTED.user_id, INSERTED.email, INSERTED.role, INSERTED.display_name, INSERTED.phone
    VALUES (@email, @password_hash, 'customer', @display_name, @phone, 'active', SYSUTCDATETIME(), SYSUTCDATETIME());
  `, transaction, { duplicateEmail: true });
  return result.recordset[0];
}
module.exports = { findAccountByEmail, insertAccount };
