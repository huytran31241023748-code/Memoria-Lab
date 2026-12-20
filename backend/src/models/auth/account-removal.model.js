const { sql, queryAuth } = require('./query');
const { authTransaction } = require('./transaction');
const { AppError } = require('../../utils/app-error');

// Kiểm tra lại chủ phiên và khóa hồ sơ trong giao dịch trước khi thay đổi dữ liệu.
async function withOwner(owner, work) {
  return authTransaction(async tx => {
    const bind = r => r.input('id', sql.Int, owner.id);
    const result = await queryAuth(r => bind(r).input('token', sql.Binary(32), owner.tokenHash), `
      SELECT u.email, u.password_hash FROM dbo.users u WITH (UPDLOCK,HOLDLOCK)
      JOIN dbo.auth_sessions s ON s.user_id=u.user_id
      WHERE u.user_id=@id AND u.role='customer' AND u.deleted_at IS NULL AND u.status='active'
        AND s.session_token_hash=@token AND s.revoked_at IS NULL
        AND s.expires_at>SYSUTCDATETIME() AND s.absolute_expires_at>SYSUTCDATETIME();`, tx);
    // Dừng nếu phiên hết hiệu lực hoặc email đã đổi từ lúc xác thực yêu cầu.
    const row = result.recordset[0];
    if (!row || row.email !== owner.email)
      throw new AppError(401, 'AUTH_REQUIRED', 'Vui lòng đăng nhập lại.');
    return work(tx, bind, row);
  });
}

// Nếu mật khẩu đã thay đổi trong lúc đối chiếu, giữ nguyên liên kết.
function unlink(owner, checkedHash) {
  return withOwner(owner, async (tx, bind, row) => {
    if (row.password_hash !== checkedHash)
      throw new AppError(409, 'PASSWORD_CHANGED', 'Mật khẩu đã thay đổi. Vui lòng thử lại.');
    const result = await queryAuth(bind, `
      DELETE FROM dbo.social_identities OUTPUT DELETED.user_id
      WHERE user_id=@id AND provider='google';`, tx);
    return result.recordset.length === 1;
  });
}

// Mỗi tài khoản chỉ có một mã hiện hành, kể cả khi mở nhiều cửa sổ.
function reserve(owner, digest) {
  return withOwner(owner, async (tx, bind) => {
    const result = await queryAuth(r => bind(r).input('digest', sql.Binary(32), digest), `
      DECLARE @now DATETIME2=SYSUTCDATETIME();
      -- Chỉ thay mã và đặt lại số lần thử khi đã qua 60 giây.
      IF EXISTS (SELECT 1 FROM dbo.account_deletion_codes WHERE user_id=@id)
        UPDATE dbo.account_deletion_codes SET sent_at=@now,digest=@digest,attempts=0
        WHERE user_id=@id AND sent_at<=DATEADD(second,-60,@now);
      ELSE INSERT dbo.account_deletion_codes(user_id,digest,sent_at) VALUES(@id,@digest,@now);
      SELECT @@ROWCOUNT AS changed;`, tx);
    return result.recordset[0].changed === 1;
  });
}

// Kiểm tra mã và ẩn danh trong cùng giao dịch để mã đúng chỉ dùng được một lần.
function remove(owner, digest) {
  return withOwner(owner, async (tx, bind) => {
    // Trả false thay vì ném lỗi trong giao dịch để số lần nhập sai vẫn được lưu.
    const match = await queryAuth(r => bind(r).input('digest', sql.Binary(32), digest), `
      UPDATE dbo.account_deletion_codes SET attempts=attempts+1
      OUTPUT CASE WHEN INSERTED.digest=@digest THEN 1 ELSE 0 END AS matched
      WHERE user_id=@id AND attempts<5 AND sent_at>DATEADD(minute,-5,SYSUTCDATETIME());`, tx);
    if (!match.recordset[0]?.matched) return false;

    // Giữ nguyên mã người mua, đơn hàng và phiên bản thiết kế của từng dòng đơn.
    await queryAuth(r => bind(r).input('email', sql.VarChar(254), owner.email), `
      DECLARE @now DATETIME2=SYSUTCDATETIME();
      -- Xóa mã xác minh và liên kết đăng nhập gắn với hồ sơ cũ.
      DELETE FROM dbo.account_deletion_codes WHERE user_id=@id;
      DELETE FROM dbo.registration_codes WHERE email=@email;
      DELETE FROM dbo.social_identities WHERE user_id=@id;
      -- Dọn dữ liệu mua sắm cá nhân, xóa các thành phần trước dòng giỏ cha.
      DELETE FROM dbo.addresses WHERE user_id=@id;
      DELETE FROM dbo.wishlist_items WHERE user_id=@id;
      DELETE FROM dbo.product_views WHERE user_id=@id;
      DELETE c FROM dbo.cart_item_components c JOIN dbo.cart_items i
        ON i.cart_item_id=c.cart_item_id WHERE i.user_id=@id;
      DELETE FROM dbo.cart_items WHERE user_id=@id;
      -- Vô hiệu hóa cả liên kết đặt lại mật khẩu và phiên trên thiết bị khác.
      UPDATE dbo.password_reset_requests SET used_at=@now WHERE user_id=@id AND used_at IS NULL;
      UPDATE dbo.auth_sessions SET revoked_at=@now WHERE user_id=@id AND revoked_at IS NULL;
      -- Thay email bằng định danh riêng để không vi phạm ràng buộc duy nhất.
      UPDATE dbo.users SET status='locked', deleted_at=@now, updated_at=@now,
        email=CONCAT('deleted-',LOWER(CONVERT(VARCHAR(36),NEWID())),'@example.invalid'),
        password_hash='!', display_name=N'Khách hàng đã xóa', phone=NULL,
        gender=NULL,birth_date=NULL,avatar_file_id=NULL WHERE user_id=@id AND role='customer' AND deleted_at IS NULL;
      -- Nếu không cập nhật đúng một hồ sơ, hoàn tác toàn bộ giao dịch.
      IF @@ROWCOUNT<>1 THROW 51932, N'Không thể xóa khách hàng.', 1;`, tx);
    return true;
  });
}

module.exports = { unlink, reserve, remove };
