const database = require('../../config/database');
const { AppError } = require('../../utils/app-error');
const { sql } = database;

// Giữ lỗi nghiệp vụ đã xác định và thay chi tiết lỗi cơ sở dữ liệu bằng thông báo chung.
function authStorageError(error) {
  return error instanceof AppError ? error : new AppError(503, 'AUTH_STORAGE_UNAVAILABLE', 'Dữ liệu xác thực chưa sẵn sàng. Vui lòng thử lại.');
}

async function queryAuth(bind, text, transaction, { duplicateEmail = false } = {}) {
  try {
    // Dùng lại giao dịch của bên gọi nếu có để các truy vấn cùng được ghi hoặc hoàn tác.
    const request = transaction ? new sql.Request(transaction) : (await database.getPool()).request();
    bind(request);
    return await request.query(text);
  } catch (error) {
    // Chuyển lỗi trùng khóa thành lỗi email đã dùng chỉ khi bên gọi yêu cầu kiểm tra email.
    if (duplicateEmail && [2601, 2627].includes(error.number)) {
      throw new AppError(409, 'EMAIL_IN_USE', 'Email đã được sử dụng.');
    }
    throw authStorageError(error);
  }
}

module.exports = { sql, queryAuth, authStorageError };
