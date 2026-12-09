const { AppError } = require('../utils/app-error');
const { selectSqlEnvironment } = require('./preview-env');
function integer(value, fallback, min, max, name) {
  if (value === undefined || value === '') return fallback;
  if (!/^\d+$/.test(String(value))) throw new AppError(500, 'INVALID_CONFIG', `Cấu hình ${name} không hợp lệ.`);
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) {
    throw new AppError(500, 'INVALID_CONFIG', `Cấu hình ${name} không hợp lệ.`);
  }
  return parsed;
}
function boolean(value, fallback, name) {
  if (value === undefined || value === '') return fallback;
  if (value === 'true') return true;
  if (value === 'false') return false;
  throw new AppError(500, 'INVALID_CONFIG', `Cấu hình ${name} phải là true hoặc false.`);
}
function readConfig(env = process.env) {
  env = selectSqlEnvironment(env);
  return {
    port: integer(env.PORT, 3000, 1, 65535, 'PORT'),
    databaseConfigured: ['SQL_SERVER','SQL_DATABASE','SQL_USER','SQL_PASSWORD'].every(key => Boolean(env[key]?.trim())),
    database: {
      server: env.SQL_SERVER || '', database: env.SQL_DATABASE || '',
      user: env.SQL_USER || '', password: env.SQL_PASSWORD || '',
      port: integer(env.SQL_PORT, 1433, 1, 65535, 'SQL_PORT'),
      connectionTimeout: integer(env.SQL_CONNECTION_TIMEOUT_MS, 5000, 1, 60000, 'SQL_CONNECTION_TIMEOUT_MS'),
      options: {
        encrypt: boolean(env.SQL_ENCRYPT, true, 'SQL_ENCRYPT'),
        trustServerCertificate: boolean(env.SQL_TRUST_SERVER_CERTIFICATE, false, 'SQL_TRUST_SERVER_CERTIFICATE')
      }
    }
  };
}
module.exports = { readConfig };
