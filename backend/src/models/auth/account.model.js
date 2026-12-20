const { sql, queryAuth } = require('./query');
const { AppError } = require('../../utils/app-error');
// Tra tài khoản theo email để xác thực hoặc kiểm tra trùng khi đăng ký.
async function findAccountByEmail(data, transaction) {
  const result = await queryAuth(request => request.input('email', sql.VarChar(254), data.email), `
    SELECT user_id, email, password_hash, role, display_name, phone, status
    FROM dbo.users WHERE email = @email;
  `, transaction);
  return result.recordset[0] || null;
}
// Ghi giá trị băm của mật khẩu và để máy chủ ấn định vai trò khách hàng.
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
// Cập nhật hồ sơ theo mã chủ phiên, tách riêng thao tác thay mật khẩu.
async function updateOwnProfile(userId, profile) {
  const result = await queryAuth(request => {
    request.input('user_id', sql.Int, userId);
    request.input('display_name', sql.NVarChar(200), profile.displayName ?? null);
    request.input('phone', sql.VarChar(10), profile.phone ?? null);
    request.input('has_phone', sql.Bit, Object.hasOwn(profile, 'phone'));
    request.input('birth_date', sql.VarChar(10), profile.birthDate ?? null);
    request.input('has_birth_date', sql.Bit, Object.hasOwn(profile, 'birthDate'));
    request.input('gender', sql.VarChar(16), profile.gender ?? null);
    request.input('has_gender', sql.Bit, Object.hasOwn(profile, 'gender'));
  }, `
    UPDATE dbo.users
    SET display_name = COALESCE(@display_name, display_name),
        phone = CASE WHEN @has_phone = 1 THEN @phone ELSE phone END,
        birth_date = CASE WHEN @has_birth_date = 1 THEN CONVERT(DATE, @birth_date, 23) ELSE birth_date END,
        gender = CASE WHEN @has_gender = 1 THEN @gender ELSE gender END,
        updated_at = SYSUTCDATETIME()
    OUTPUT INSERTED.user_id AS id, INSERTED.email, INSERTED.role, INSERTED.display_name, INSERTED.phone,
           CONVERT(CHAR(10), INSERTED.birth_date, 23) AS birth_date, INSERTED.gender,
           CONVERT(CHAR(10), INSERTED.created_at, 23) AS created_at
    WHERE user_id = @user_id AND status = 'active';
  `);
  return result.recordset[0] ?? null;
}

// Chỉ đọc giá trị băm để đối chiếu mật khẩu hiện tại ở máy chủ.
async function findOwnPassword(userId) {
  const result = await queryAuth(request => request.input('id', sql.Int, userId), `
    SELECT password_hash FROM dbo.users WHERE user_id = @id AND status = 'active';
  `);
  return result.recordset[0] ?? null;
}

// Kiểm tra lại phiên và giá trị băm cũ lúc ghi để tránh hai yêu cầu đổi mật khẩu ghi đè nhau.
async function changeOwnPassword(userId, oldHash, newHash, tokenHash, transaction) {
  const result = await queryAuth(request => {
    request.input('id', sql.Int, userId);
    request.input('old_hash', sql.VarChar(255), oldHash);
    request.input('new_hash', sql.VarChar(255), newHash);
    request.input('token_hash', sql.Binary(32), tokenHash);
  }, `
    UPDATE dbo.users
    SET password_hash = @new_hash, updated_at = SYSUTCDATETIME()
    OUTPUT INSERTED.user_id
    WHERE user_id = @id AND status = 'active'
      AND password_hash COLLATE Latin1_General_100_BIN2 = @old_hash
      AND EXISTS (
        SELECT 1 FROM dbo.auth_sessions
        WHERE user_id = @id AND session_token_hash = @token_hash
          AND revoked_at IS NULL AND expires_at > SYSUTCDATETIME()
          AND absolute_expires_at > SYSUTCDATETIME()
      );
    IF @@ROWCOUNT = 1
      UPDATE dbo.auth_sessions SET revoked_at = SYSUTCDATETIME()
      WHERE user_id = @id AND revoked_at IS NULL;
  `, transaction);
  return result.recordset.length === 1;
}

// Khóa cùng hồ sơ với giao dịch xóa trước khi tạo đơn hoặc bật lại chia sẻ.
async function lockActiveCustomer(userId, transaction) {
  const result = await queryAuth(request => request.input('id', sql.Int, userId), `
    SELECT user_id FROM dbo.users WITH (UPDLOCK,HOLDLOCK)
    WHERE user_id=@id AND role='customer' AND status='active';`, transaction);
  if (!result.recordset.length) throw new AppError(401, 'AUTH_REQUIRED', 'Vui lòng đăng nhập lại.');
}

module.exports = { lockActiveCustomer, findAccountByEmail, insertAccount, updateOwnProfile, findOwnPassword, changeOwnPassword };
