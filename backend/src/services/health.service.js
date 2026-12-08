const { AppError } = require('../utils/app-error');
const { probeDatabase } = require('../models/health.model');
async function readiness(probe = probeDatabase) {
  try { await probe(); }
  catch { throw new AppError(503, 'DB_UNAVAILABLE', 'SQL Server chưa sẵn sàng. Kiểm tra cấu hình và kết nối.'); }
  return { server: 'ready', database: 'connected', schemaVerified: false, businessModulesImplemented: false };
}
module.exports = { readiness };
