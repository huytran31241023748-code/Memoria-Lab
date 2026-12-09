const { AppError } = require('../utils/app-error');
const { probeDatabase } = require('../models/health.model');

// Chỉ ghi mã cho phép và số lỗi SQL. Không ghi message/stack/config/connection string.
const SAFE_CODES = new Set([
  'DB_NOT_CONFIGURED', 'INVALID_CONFIG', 'ELOGIN', 'ETIMEOUT', 'ESOCKET',
  'ECONNCLOSED', 'ECONNRESET', 'ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN',
  'EREQUEST', 'EINSTLOOKUP', 'CERT_HAS_EXPIRED', 'DEPTH_ZERO_SELF_SIGNED_CERT',
  'UNABLE_TO_VERIFY_LEAF_SIGNATURE', 'ERR_TLS_CERT_ALTNAME_INVALID',
]);
function databaseDiagnostic(error) {
  const candidates = [error, error?.originalError, error?.originalError?.info,
    error?.cause, ...(Array.isArray(error?.precedingErrors) ? error.precedingErrors.slice(0, 4) : [])];
  const codes = [...new Set(candidates.map(e => e?.code).filter(c => SAFE_CODES.has(c)))];
  const numbers = [...new Set(candidates.map(e => e?.number)
    .filter(n => Number.isInteger(n) && n > 0 && n <= 2147483647))];
  let category = 'unknown';
  if (numbers.includes(40615) || numbers.includes(40914)) category = 'azure_network_access';
  else if (numbers.includes(18456) || codes.includes('ELOGIN')) category = 'login_or_database_access';
  else if (numbers.includes(4060)) category = 'database_access';
  else if (numbers.includes(40613)) category = 'database_unavailable';
  else if (codes.includes('DB_NOT_CONFIGURED')) category = 'missing_environment';
  else if (codes.includes('INVALID_CONFIG')) category = 'invalid_environment';
  else if (codes.includes('ETIMEOUT')) category = 'connection_timeout';
  else if (codes.some(c => /CERT|TLS|SIGNATURE/.test(c))) category = 'tls';
  else if (codes.length) category = 'connection_error';
  return { event: 'SQL_READINESS_FAILED', category, codes, sqlNumbers: numbers };
}
async function readiness(probe = probeDatabase, requestId) {
  try { await probe(); }
  catch (error) {
    const diagnostic = databaseDiagnostic(error);
    // requestId do middleware sinh, không lấy từ header người dùng tùy ý.
    if (typeof requestId === 'string' && /^[a-f0-9-]{36}$/i.test(requestId)) diagnostic.requestId = requestId;
    console.error(JSON.stringify(diagnostic));
    throw new AppError(503, 'DB_UNAVAILABLE', 'SQL Server chưa sẵn sàng. Kiểm tra cấu hình và kết nối.');
  }
  return { server: 'ready', database: 'connected', schemaVerified: false, businessModulesImplemented: false };
}
module.exports = { readiness, databaseDiagnostic };
