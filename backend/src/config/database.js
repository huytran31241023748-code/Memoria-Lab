const sql = require('mssql');
const { readConfig } = require('./env');
const { AppError } = require('../utils/app-error');
let connection;
async function getPool() {
  const config = readConfig();
  if (!config.databaseConfigured) throw new AppError(503, 'DB_NOT_CONFIGURED', 'SQL Server chưa được cấu hình.');
  if (!connection) {
    const pool = new sql.ConnectionPool(config.database);
    pool.on('error', () => { console.error('SQL_POOL_ERROR: kiểm tra kết nối SQL Server.'); });
    connection = pool.connect().catch(async error => {
      connection = undefined;
      await pool.close().catch(() => {});
      throw error;
    });
  }
  return connection;
}
async function closePool() {
  const pending = connection;
  connection = undefined;
  if (pending) await pending.then(pool => pool.close()).catch(() => {});
}
module.exports = { getPool, closePool, sql };
