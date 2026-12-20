const { getPool, sql } = require("../config/database");
const { AppError } = require("../utils/app-error");

const PAGE_SIZE = 25;

// Mã gửi đồng thời là khóa chống lưu trùng. Chỉ trả biên nhận cũ nếu từng trường nội dung còn khớp.
async function saveContact(data) {
  const pool = await getPool();
  try {
    const result = await pool.request()
      .input("requestId", sql.UniqueIdentifier, data.requestId)
      .input("fullName", sql.NVarChar(100), data.fullName)
      .input("email", sql.VarChar(254), data.email)
      .input("phone", sql.VarChar(16), data.phone)
      .input("topic", sql.VarChar(20), data.topic)
      .input("orderCode", sql.VarChar(64), data.orderCode)
      .input("message", sql.NVarChar(2000), data.message)
      .query(`INSERT INTO dbo.contact_messages (request_id, full_name, email, phone, topic, order_code, message)
        OUTPUT INSERTED.contact_id
        VALUES (@requestId, @fullName, @email, @phone, @topic, @orderCode, @message)`);
    return result.recordset[0].contact_id;
  } catch (error) {
    if (![2601, 2627].includes(error.number)) throw error;
    const result = await pool.request().input("requestId", sql.UniqueIdentifier, data.requestId)
      .query(`SELECT contact_id, full_name, email, phone, topic, order_code, message
              FROM dbo.contact_messages WHERE request_id = @requestId`);
    const row = result.recordset[0];
    if (row && row.full_name === data.fullName && row.email === data.email && row.phone === data.phone
      && row.topic === data.topic && row.order_code === data.orderCode && row.message === data.message) {
      return row.contact_id;
    }
    throw new AppError(409, "CONTACT_REQUEST_CONFLICT", "Mã yêu cầu đã được dùng. Vui lòng gửi lại.");
  }
}

// Đọc dư một dòng để biết còn trang sau. Cursor là mã của dòng cuối đã trả.
async function listContacts({ status, beforeId }) {
  const pool = await getPool();
  const result = await pool.request().input("status", sql.VarChar(12), status).input("beforeId", sql.Int, beforeId)
    .query(`SELECT TOP (${PAGE_SIZE + 1}) contact_id, full_name, email, phone, topic, order_code, message,
                   status, created_at, resolved_at
            FROM dbo.contact_messages
            WHERE (@status IS NULL OR status = @status) AND (@beforeId IS NULL OR contact_id < @beforeId)
            ORDER BY contact_id DESC`);
  const items = result.recordset.slice(0, PAGE_SIZE);
  return { items, next_before: result.recordset.length > PAGE_SIZE ? items.at(-1).contact_id : null };
}

// Giữ mốc xử lý khi đánh dấu đã xử lý lần nữa. Mở lại yêu cầu sẽ xóa mốc này.
async function setContactStatus({ contactId, status }) {
  const pool = await getPool();
  const { recordset } = await pool.request().input("id", sql.Int, contactId).input("status", sql.VarChar(12), status)
    .query(`UPDATE dbo.contact_messages
            SET status = @status,
                resolved_at = CASE WHEN @status = 'resolved' THEN COALESCE(resolved_at, SYSUTCDATETIME()) ELSE NULL END
            OUTPUT INSERTED.contact_id, INSERTED.status, INSERTED.resolved_at
            WHERE contact_id = @id`);
  return recordset[0] ?? null;
}

module.exports = { saveContact, listContacts, setContactStatus };
