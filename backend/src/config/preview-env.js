const { AppError } = require('../utils/app-error');
const required = ['SQL_SERVER', 'SQL_DATABASE', 'SQL_USER', 'SQL_PASSWORD'];
const optional = ['SQL_PORT', 'SQL_CONNECTION_TIMEOUT_MS', 'SQL_ENCRYPT', 'SQL_TRUST_SERVER_CERTIFICATE'];
function selectSqlEnvironment(env) {
  if (env.IS_PULL_REQUEST !== 'true') return env;
  const selected = { ...env };
  for (const key of [...required, ...optional]) selected[key] = env[`PREVIEW_${key}`];
  if (required.some(key => typeof selected[key] !== 'string' || !selected[key].trim())) {
    throw new AppError(500, 'INVALID_CONFIG', 'Render Preview thiếu cấu hình PREVIEW_SQL; không dùng kết nối chính.');
  }
  // Các bản thử luôn dùng tên database riêng; không fallback về database chung.
  const database = selected.SQL_DATABASE.trim().toLowerCase();
  if (database === 'memorialab_dev' || (env.SQL_DATABASE && database === env.SQL_DATABASE.trim().toLowerCase())) {
    throw new AppError(500, 'INVALID_CONFIG', 'Render Preview phải dùng tên database thử riêng.');
  }
  if (env.SQL_USER && selected.SQL_USER.trim().toLowerCase() === env.SQL_USER.trim().toLowerCase()) {
    throw new AppError(500, 'INVALID_CONFIG', 'Render Preview phải dùng tài khoản SQL thử riêng.');
  }
  if (selected.SQL_ENCRYPT === 'false' || selected.SQL_TRUST_SERVER_CERTIFICATE === 'true') {
    throw new AppError(500, 'INVALID_CONFIG', 'Render Preview phải bật mã hóa và kiểm tra chứng chỉ SQL.');
  }
  return selected;
}
module.exports = { selectSqlEnvironment };
