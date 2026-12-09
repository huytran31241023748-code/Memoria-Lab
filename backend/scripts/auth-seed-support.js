const fs = require('node:fs');
const path = require('node:path');
const database = require('../src/config/database');
const { readConfig } = require('../src/config/env');

function validateSeedEnvironment(env) {
  const config = readConfig(env);
  if (env.NODE_ENV !== 'development' || !config.databaseConfigured
    || !env.AUTH_SEED_DATABASE_CONFIRM || env.AUTH_SEED_DATABASE_CONFIRM !== config.database.database) {
    throw new Error('Chỉ seed trên database phát triển đã được cho phép và xác nhận đúng tên.');
  }
}
async function openConfirmedDatabase(env) {
  validateSeedEnvironment(env);
  const pool = await database.getPool();
  const actual = await pool.request().query('SELECT DB_NAME() AS database_name;');
  if (actual.recordset[0]?.database_name !== env.AUTH_SEED_DATABASE_CONFIRM) {
    throw new Error('Database kết nối thực tế không khớp xác nhận seed; chưa ghi dữ liệu.');
  }
  return pool;
}
function readSeedSql(file) {
  return fs.readFileSync(path.join(__dirname, '../database/migrations', file), 'utf8');
}
module.exports = { validateSeedEnvironment, openConfirmedDatabase, readSeedSql };
