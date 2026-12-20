const { AppError } = require('../utils/app-error');
// Chỉ dùng giá trị mặc định khi biến chưa được điền. Giá trị sai định dạng hoặc vượt cận phải báo lỗi cấu hình.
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
// R2 có thể chưa cấu hình. Nếu đã điền một phần thì báo lỗi thay vì tạo kết nối với thông số thiếu.
function readStorageConfig(env) {
  const keys = ['R2_ACCOUNT_ID', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_BUCKET'];
  const configured = keys.filter(key => Boolean(env[key]?.trim()));
  if (configured.length === 0) {
    return { configured: false };
  }
  if (configured.length !== keys.length) {
    throw new AppError(500, 'INVALID_CONFIG', 'Cấu hình kho file R2 chưa đầy đủ.');
  }
  if (!/^[a-zA-Z0-9-]{1,64}$/.test(env.R2_ACCOUNT_ID) || !/^[a-zA-Z0-9.-]{3,63}$/.test(env.R2_BUCKET)) {
    throw new AppError(500, 'INVALID_CONFIG', 'Cấu hình định danh kho file R2 không hợp lệ.');
  }
  const uploadUrlTtlSeconds = integer(env.R2_UPLOAD_URL_TTL_SECONDS, 300, 60, 900, 'R2_UPLOAD_URL_TTL_SECONDS');
  return {
    configured: true,
    accountId: env.R2_ACCOUNT_ID,
    accessKeyId: env.R2_ACCESS_KEY_ID,
    secretAccessKey: env.R2_SECRET_ACCESS_KEY,
    bucket: env.R2_BUCKET,
    uploadUrlTtlSeconds,
  };
}
// Cờ databaseConfigured chỉ xác nhận có thông số. Kiểm tra kết nối được thực hiện riêng ở điểm readiness.
function readConfig(env = process.env) {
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
    },
    storage: readStorageConfig(env)
  };
}
module.exports = { readConfig };
