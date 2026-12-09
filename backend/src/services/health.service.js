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
  // mssql/tedious có thể bọc lỗi trong cause/originalError/AggregateError.
  const candidates = [];
  const queue = [error];
  const seen = new Set();
  while (queue.length && candidates.length < 24) {
    const item = queue.shift();
    if (!item || typeof item !== 'object' || seen.has(item)) continue;
    seen.add(item);
    candidates.push(item);
    for (const child of [item.originalError, item.info, item.cause]) if (child) queue.push(child);
    for (const list of [item.errors, item.precedingErrors]) {
      if (Array.isArray(list)) queue.push(...list.slice(0, 8));
    }
  }
  // Chỉ nhận diện mẫu cố định; không xuất nội dung message hay tên tài khoản.
  const messages = candidates.map(e => typeof e.message === 'string' ? e.message.slice(0, 4096) : '');
  const firewallMatch = messages.map(m => m.match(/Client with IP address ['"](\d{1,3}(?:\.\d{1,3}){3})['"] is not allowed to access (?:the )?server/i)).find(Boolean);
  const blockedClientIp = firewallMatch?.[1];
  const validBlockedIp = blockedClientIp && blockedClientIp.split('.').every(part => Number(part) <= 255);
  const firewallDenied = Boolean(validBlockedIp) || messages.some(m =>
    /public network (?:access|interface) (?:on this server is |is )?(?:disabled|not enabled)/i.test(m));
  const loginDenied = messages.some(m => /login failed for user/i.test(m));
  const databaseDenied = messages.some(m => /cannot open database .* requested by the login/i.test(m));
  const codes = [...new Set(candidates.map(e => e?.code).filter(c => SAFE_CODES.has(c)))];
  const numbers = [...new Set(candidates.map(e => e?.number)
    .filter(n => Number.isInteger(n) && n > 0 && n <= 2147483647))];
  let category = 'unknown';
  if (firewallDenied || numbers.includes(40615) || numbers.includes(40914)) category = 'azure_network_access';
  else if (databaseDenied || numbers.includes(4060)) category = 'database_access';
  else if (loginDenied || numbers.includes(18456)) category = 'login_rejected';
  else if (numbers.includes(40613)) category = 'database_unavailable';
  else if (codes.includes('ELOGIN')) category = 'login_or_database_access';
  else if (codes.includes('DB_NOT_CONFIGURED')) category = 'missing_environment';
  else if (codes.includes('INVALID_CONFIG')) category = 'invalid_environment';
  else if (codes.includes('ETIMEOUT')) category = 'connection_timeout';
  else if (codes.some(c => /CERT|TLS|SIGNATURE/.test(c))) category = 'tls';
  else if (codes.length) category = 'connection_error';
  const diagnostic = { event: 'SQL_READINESS_FAILED', category, codes, sqlNumbers: numbers };
  if (validBlockedIp) diagnostic.blockedClientIp = blockedClientIp;
  return diagnostic;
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
