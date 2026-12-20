const fs = require('node:fs');
const path = require('node:path');
const database = require('../src/config/database');
const { readConfig } = require('../src/config/env');

// Chỉ tạo dữ liệu thử khi tên cơ sở dữ liệu phát triển khớp với tên đã xác nhận.
function validateSeedEnvironment(env) {
  const config = readConfig(env);
  if (env.NODE_ENV !== 'development' || !config.databaseConfigured
    || !env.AUTH_SEED_DATABASE_CONFIRM || env.AUTH_SEED_DATABASE_CONFIRM !== config.database.database) {
    throw new Error('Chỉ seed trên database phát triển đã được cho phép và xác nhận đúng tên.');
  }
}
// Đọc lại tên từ kết nối SQL thực tế để phát hiện trường hợp cấu hình trỏ nhầm máy chủ.
async function openConfirmedDatabase(env) {
  validateSeedEnvironment(env);
  const pool = await database.getPool();
  const actual = await pool.request().query('SELECT DB_NAME() AS database_name;');
  if (actual.recordset[0]?.database_name !== env.AUTH_SEED_DATABASE_CONFIRM) {
    throw new Error('Database kết nối thực tế không khớp xác nhận seed; chưa ghi dữ liệu.');
  }
  return pool;
}
// Đọc tập lệnh từ thư mục của dự án để không phụ thuộc vị trí mở Terminal.
function readSeedSql(file) {
  return fs.readFileSync(path.join(__dirname, '../database/migrations', file), 'utf8');
}
module.exports = { validateSeedEnvironment, openConfirmedDatabase, readSeedSql };
