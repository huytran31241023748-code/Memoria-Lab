const { sql, queryAuth } = require('./query');

// Chỉ lấy tệp sẵn sàng, đúng mục đích ảnh đại diện và thuộc chủ tài khoản.
async function findAvatar(userId) {
  const result = await queryAuth(r => r.input('id', sql.Int, userId), `
    SELECT f.file_id, f.storage_key FROM dbo.users AS u
    INNER JOIN dbo.files AS f ON f.file_id=u.avatar_file_id AND f.user_id=u.user_id
    WHERE u.user_id=@id AND u.status='active' AND f.purpose='avatar' AND f.status='ready';
  `);
  return result.recordset[0] || null;
}

// Kiểm tra lại quyền sở hữu ngay trong câu lệnh gắn ảnh để tránh dùng tệp của người khác.
async function setAvatar(userId, fileId) {
  const result = await queryAuth(r => {
    r.input('id', sql.Int, userId);
    r.input('file', sql.Int, fileId);
  }, `
    UPDATE u SET avatar_file_id=f.file_id, updated_at=SYSUTCDATETIME()
    OUTPUT INSERTED.avatar_file_id
    FROM dbo.users AS u INNER JOIN dbo.files AS f ON f.file_id=@file AND f.user_id=u.user_id
    WHERE u.user_id=@id AND u.status='active' AND f.purpose='avatar' AND f.status='ready';
  `);
  return result.recordset.length === 1;
}
// Gỡ liên kết trên hồ sơ để dùng ảnh mặc định. Tệp gốc vẫn còn trong kho lưu trữ.
async function removeAvatar(userId) {
  const result = await queryAuth(r => r.input('id', sql.Int, userId), `
    UPDATE dbo.users SET avatar_file_id=NULL, updated_at=SYSUTCDATETIME()
    OUTPUT INSERTED.user_id
    WHERE user_id=@id AND status='active';
  `);
  return result.recordset.length === 1;
}
module.exports = { findAvatar, setAvatar, removeAvatar };
