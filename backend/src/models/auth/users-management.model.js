const db = require('../payments/db-session.model');
const { AppError } = require('../../utils/app-error');

// Hồ sơ đã ẩn danh chỉ còn phục vụ đối chiếu lịch sử đơn hàng.
const searchCondition = `u.deleted_at IS NULL AND (@q = N''
  OR CHARINDEX(@q COLLATE Latin1_General_100_CI_AI,
    CONCAT(N'ND', CASE WHEN u.user_id < 1000 THEN RIGHT(N'000' + CONVERT(NVARCHAR(10),u.user_id),3)
      ELSE CONVERT(NVARCHAR(10),u.user_id) END) COLLATE Latin1_General_100_CI_AI) > 0
  OR CHARINDEX(@q COLLATE Latin1_General_100_CI_AI,u.display_name COLLATE Latin1_General_100_CI_AI) > 0
  OR CHARINDEX(@q COLLATE Latin1_General_100_CI_AI,u.email COLLATE Latin1_General_100_CI_AI) > 0
  OR CHARINDEX(@q COLLATE Latin1_General_100_CI_AI,COALESCE(u.phone,N'') COLLATE Latin1_General_100_CI_AI) > 0)`;
// Lọc tài khoản trước khi phân trang để tổng số kết quả khớp với từ khóa.
async function listUsers({offset, limit, q = ""}) {
  const request = await db.createRequest();
  request.input('q', db.sql.NVarChar(200), q);
  request.input('offset', db.sql.Int, offset);
  request.input('limit', db.sql.Int, limit);
  const result = await request.query(`
    -- Loại hồ sơ đã xóa khỏi cả kết quả tìm kiếm và tổng số toàn hệ thống.
    SELECT COUNT(*) AS total, (SELECT COUNT(*) FROM dbo.users WHERE deleted_at IS NULL) AS total_all FROM dbo.users u WHERE ${searchCondition};
    SELECT user_id, display_name, email, phone, role, status, CONVERT(CHAR(10), created_at, 23) AS created_at,
           CONVERT(CHAR(10), birth_date, 23) AS birth_date, gender
    FROM dbo.users u WHERE ${searchCondition} ORDER BY created_at DESC, user_id DESC
    OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY;
  `);
  return {total_all:Number(result.recordsets?.[0]?.[0]?.total_all || 0), total:Number(result.recordsets?.[0]?.[0]?.total || 0), users:result.recordsets?.[1] || []};
}
// Gói thao tác kiểm tra quyền và đổi trạng thái trong cùng một giao dịch.
async function updateStatus({userId, status, actorId}) {
  return db.runInTransaction(null, async transaction => {
    const request = await db.createRequest(transaction);
    request.input('actorId', db.sql.Int, actorId);
    request.input('userId', db.sql.Int, userId);
    // Tuần tự hóa thay đổi trạng thái tài khoản cho đến khi xác nhận hoặc hoàn tác giao dịch.
    // Kiểm tra lại người thao tác sau khi khóa vì quản trị viên khác có thể đã khóa tài khoản này.
    const guard = await request.query(`
      DECLARE @lockResult INT;
      EXEC @lockResult = sys.sp_getapplock
        @Resource = N'memorialab:admin-user-status', @LockMode = 'Exclusive',
        @LockOwner = 'Transaction', @LockTimeout = 10000;
      IF @lockResult < 0 THROW 52901, N'Admin status lock unavailable.', 1;
      SELECT
        CAST(CASE WHEN EXISTS (SELECT 1 FROM dbo.users
          WHERE user_id=@actorId AND role='admin' AND status='active')
          THEN 1 ELSE 0 END AS BIT) actor_active,
        (SELECT COUNT(*) FROM dbo.users WHERE role='admin' AND status='active') active_admins,
        (SELECT role FROM dbo.users WHERE user_id=@userId AND deleted_at IS NULL) target_role,
        (SELECT status FROM dbo.users WHERE user_id=@userId) target_status;
    `);
    const state = guard.recordset?.[0];
    if (!state?.actor_active) throw new AppError(403, 'FORBIDDEN', 'Phiên quản trị không còn quyền cập nhật tài khoản.');
    if (!state.target_role) return null;
    // Ngăn quản trị viên tự khóa tài khoản đang dùng.
    if (status === 'locked' && userId === actorId)
      throw new AppError(409, 'ADMIN_SELF_LOCK', 'Bạn không thể tự khóa tài khoản đang đăng nhập.');
    // Luôn giữ ít nhất một quản trị viên còn hoạt động để quản lý hệ thống.
    if (status === 'locked' && state.target_role === 'admin' && state.target_status === 'active' && state.active_admins <= 1)
      throw new AppError(409, 'ADMIN_LAST_ACTIVE', 'Cần giữ ít nhất một tài khoản Admin hoạt động.');
    request.input('status', db.sql.VarChar(16), status);
    // Cập nhật trạng thái và xử lý phiên liên quan trong cùng lần ghi.
    const result = await request.query(`
      -- Chặn mở khóa từ danh sách cũ nếu khách vừa tự xóa tài khoản.
      UPDATE dbo.users SET status = @status, updated_at = SYSUTCDATETIME()
      OUTPUT INSERTED.user_id, INSERTED.status WHERE user_id = @userId AND deleted_at IS NULL;
      IF @status = 'locked'
        UPDATE dbo.auth_sessions SET revoked_at = SYSUTCDATETIME()
        WHERE user_id = @userId AND revoked_at IS NULL;
    `);
    return result.recordset?.[0] || null;
  });
}
module.exports = {listUsers, updateStatus};
