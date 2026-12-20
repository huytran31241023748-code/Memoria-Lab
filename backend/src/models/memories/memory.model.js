const { getPool, sql } = require("../../config/database");

// Gắn trang kỷ niệm với chủ sở hữu, thiết kế và phiên bản đã được chuyển từ luồng đơn hàng.
async function insertMemory({ userId, designId, versionId, publicCode }, transaction) {
  const result = await new sql.Request(transaction)
    .input("userId", sql.Int, userId)
    .input("designId", sql.Int, designId)
    .input("versionId", sql.Int, versionId)
    .input("publicCode", sql.VarChar(128), publicCode)
    .query(`
      INSERT INTO dbo.memories (owner_user_id, design_id, public_code, title)
      OUTPUT INSERTED.memory_id
      SELECT d.user_id, d.design_id, @publicCode, N''
      FROM dbo.designs d
      JOIN dbo.design_versions v ON v.design_id = d.design_id AND v.version_id = @versionId
      WHERE d.design_id = @designId AND d.user_id = @userId AND d.product_id = 7`);
  return result.recordset[0]?.memory_id ?? null;
}

// Tra theo dòng đơn hoặc ID trang nhưng vẫn ràng buộc chủ sở hữu và dòng sản phẩm SP7.
async function findOwnedMemory({ userId, orderItemId, memoryId }, transaction) {
  const request = transaction ? new sql.Request(transaction) : (await getPool()).request();
  const lock = transaction ? "WITH (UPDLOCK, HOLDLOCK)" : "";
  const result = await request
    .input("userId", sql.Int, userId)
    .input("orderItemId", sql.Int, orderItemId ?? null)
    .input("memoryId", sql.Int, memoryId ?? null)
    .query(`
      SELECT m.memory_id, m.public_code, m.title, m.message, m.share_status, m.locked_reason,
             m.first_activated_at, m.expires_at,
             CONVERT(bit, CASE WHEN m.expires_at <= SYSUTCDATETIME() THEN 1 ELSE 0 END) AS is_expired,
             i.order_item_id, i.product_name_snapshot, o.order_code, o.order_status, o.payment_status
      FROM dbo.order_items i ${lock}
      JOIN dbo.orders o ${lock} ON o.order_id = i.order_id AND o.user_id = @userId
      JOIN dbo.memories m ${lock} ON m.memory_id = i.memory_id AND m.design_id = i.design_id
      WHERE i.product_id = 7 AND m.owner_user_id = @userId
        AND (@orderItemId IS NOT NULL OR @memoryId IS NOT NULL)
        AND (@orderItemId IS NULL OR i.order_item_id = @orderItemId)
        AND (@memoryId IS NULL OR m.memory_id = @memoryId)
        AND NOT EXISTS (SELECT 1 FROM dbo.order_items duplicate
                        WHERE duplicate.memory_id = m.memory_id AND duplicate.order_item_id <> i.order_item_id)`);
  return result.recordset[0] ?? null;
}

async function findPhotos({ memoryId }, transaction) {
  const request = transaction ? new sql.Request(transaction) : (await getPool()).request();
  const result = await request.input("memoryId", sql.Int, memoryId).query(`
    SELECT p.file_id, p.sort_no, f.storage_key, f.mime_type
    FROM dbo.memory_photos p
    JOIN dbo.memories m ON m.memory_id = p.memory_id
    JOIN dbo.files f ON f.file_id = p.file_id AND f.user_id = m.owner_user_id
    WHERE p.memory_id = @memoryId AND f.purpose = 'share_copy' AND f.status = 'ready'
      AND f.deleted_at IS NULL AND f.mime_type IN ('image/jpeg', 'image/png', 'image/webp')
    ORDER BY p.sort_no`);
  return result.recordset;
}

// Thay danh sách ảnh và cập nhật nội dung trong giao dịch của lời gọi để nội dung và thứ tự ảnh đồng bộ.
async function saveMemory({ memoryId, title, message, photos }, transaction) {
  const request = new sql.Request(transaction)
    .input("memoryId", sql.Int, memoryId)
    .input("title", sql.NVarChar(120), title)
    .input("message", sql.NVarChar(500), message);
  const rows = photos.map(({ file_id, sort_no }, index) => {
    request.input(`file${index}`, sql.Int, file_id).input(`sort${index}`, sql.TinyInt, sort_no);
    return `(@memoryId, @file${index}, @sort${index})`;
  });
  await request.query(`
    UPDATE dbo.memories SET title = @title, message = @message, updated_at = SYSUTCDATETIME()
    WHERE memory_id = @memoryId;
    DELETE FROM dbo.memory_photos WHERE memory_id = @memoryId;
    ${rows.length ? `INSERT INTO dbo.memory_photos (memory_id, file_id, sort_no) VALUES ${rows.join(", ")};` : ""}`);
}

// Chỉ cập nhật trang thuộc đúng chủ và còn hiệu lực. Có thể trả rỗng nếu điều kiện thay đổi khi lưu.
async function setShareStatus({ memoryId, status }, transaction) {
  const result = await new sql.Request(transaction)
    .input("memoryId", sql.Int, memoryId)
    .input("status", sql.VarChar(16), status)
    .query(`
      DECLARE @now datetime2 = SYSUTCDATETIME();
      UPDATE dbo.memories
      SET share_status = @status,
          locked_reason = CASE WHEN @status = 'disabled' THEN 'owner' ELSE NULL END,
          first_activated_at = CASE WHEN @status = 'active' THEN COALESCE(first_activated_at, @now) ELSE first_activated_at END,
          expires_at = CASE WHEN @status = 'active' THEN COALESCE(expires_at, DATEADD(day, 180, COALESCE(first_activated_at, @now))) ELSE expires_at END,
          updated_at = @now
      OUTPUT INSERTED.share_status, INSERTED.locked_reason, INSERTED.first_activated_at, INSERTED.expires_at
      WHERE memory_id = @memoryId AND (locked_reason IS NULL OR locked_reason = 'owner')
        AND (expires_at IS NULL OR expires_at > @now)`);
  return result.recordset[0] ?? null;
}

module.exports = { insertMemory, findOwnedMemory, findPhotos, saveMemory, setShareStatus };
