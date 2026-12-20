const { queryAuth, sql } = require('./query');
const { authTransaction } = require('./transaction');

// Ràng buộc kiểu dữ liệu cho email và giá trị băm OTP dùng chung ở hai bước gửi và kiểm tra.
function codeQuery(email, digest, text, transaction) {
  return queryAuth(r => r.input('email', sql.VarChar(254), email)
    .input('digest', sql.Binary(32), digest), text, transaction);
}

// Khóa bản ghi theo email để hai lần gửi đồng thời cùng chịu giới hạn chờ 60 giây.
async function reserve(email, digest) {
  return authTransaction(async tx => {
    const result = await codeQuery(email, digest, `
      DECLARE @now DATETIME2 = SYSUTCDATETIME();
      IF EXISTS (SELECT 1 FROM dbo.registration_codes WITH (UPDLOCK,HOLDLOCK) WHERE email=@email)
        UPDATE dbo.registration_codes SET sent_at=@now,digest=@digest,attempts=0,consumed=0
        WHERE email=@email AND sent_at<=DATEADD(second,-60,@now);
      ELSE INSERT dbo.registration_codes(email,digest,sent_at) VALUES(@email,@digest,@now);
      SELECT @@ROWCOUNT AS changed;`, tx);
    return result.recordset[0].changed === 1;
  });
}

// Tăng số lần thử trong cùng câu lệnh đối chiếu mã. Mã khớp sẽ được đánh dấu đã dùng.
async function consume(email, digest, tx) {
  const result = await codeQuery(email, digest, `
    UPDATE dbo.registration_codes
    SET attempts=attempts+1, consumed=CASE WHEN digest=@digest THEN 1 ELSE 0 END
    OUTPUT INSERTED.consumed
    WHERE email=@email AND consumed=0 AND attempts<5 AND sent_at>DATEADD(minute,-5,SYSUTCDATETIME());`, tx);
  return Boolean(result.recordset[0]?.consumed);
}

// Tìm chủ tài khoản bằng cặp nhà cung cấp và mã định danh do bên đó cấp.
async function identity(provider, subject, tx) {
  const result = await queryAuth(r => r.input('provider', sql.VarChar(10), provider)
    .input('subject', sql.VarChar(128), subject), `
    SELECT u.user_id,u.email,u.role,u.status FROM dbo.social_identities i
    JOIN dbo.users u ON u.user_id=i.user_id WHERE provider=@provider AND subject=@subject;`, tx);
  return result.recordset[0];
}

// Ghi liên kết trong giao dịch của bên gọi để có thể hoàn tác cùng bước tạo tài khoản.
async function link(provider, subject, userId, tx) {
  await queryAuth(r => r.input('provider', sql.VarChar(10), provider)
    .input('subject', sql.VarChar(128), subject).input('uid', sql.Int, userId), `
    -- Kiểm tra lại khi ghi để tránh gắn Google vào tài khoản vừa bị khóa hoặc xóa.
    INSERT dbo.social_identities(provider,subject,user_id)
    SELECT @provider,@subject,user_id FROM dbo.users
    WHERE user_id=@uid AND role='customer' AND status='active';
    IF @@ROWCOUNT=0 THROW 51932, N'Tài khoản không còn hoạt động.', 1;`, tx);
}

// Chỉ lấy tên nhà cung cấp cho phần quản lý liên kết trong hồ sơ.
async function providers(userId) {
  const result = await queryAuth(r => r.input('uid', sql.Int, userId),
    'SELECT provider FROM dbo.social_identities WHERE user_id=@uid');
  return result.recordset.map(row => row.provider);
}
module.exports = { reserve, consume, identity, link, providers };
