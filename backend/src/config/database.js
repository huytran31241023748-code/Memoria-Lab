// Quản lý kết nối và vòng đời connection pool của SQL Server.
const sql = require('mssql');
const { readConfig } = require('./env');
const { AppError } = require('../utils/app-error');
let connection;
// Khởi tạo hoặc tái sử dụng kết nối SQL Server.
async function getPool() {
  // Đọc cấu hình và kiểm tra database đã được thiết lập
  const config = readConfig();
  if (!config.databaseConfigured) throw new AppError(503, 'DB_NOT_CONFIGURED', 'SQL Server chưa được cấu hình.');
  // Tạo connection pool và ghi nhận lỗi kết nối.
  if (!connection) {
    const pool = new sql.ConnectionPool(config.database);
    pool.on('error', () => { console.error('SQL_POOL_ERROR: kiểm tra kết nối SQL Server.'); });
     // Kết nối đến SQL Server; đóng pool và đặt lại trạng thái nếu thất bại.
    connection = pool.connect().catch(async error => {
      connection = undefined;
      await pool.close().catch(() => {});
      throw error;
    });
  }
  return connection;
}
// Đóng connection pool và giải phóng tài nguyên khi không còn sử dụng.
async function closePool() {
  const pending = connection;
  connection = undefined;
  if (pending) await pending.then(pool => pool.close()).catch(() => {});
}
// Xuất các thành phần phục vụ truy vấn và quản lý kết nối database.
module.exports = { getPool, closePool, sql };
