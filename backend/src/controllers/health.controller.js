const { readiness } = require('../services/health.service');
// Health xác nhận tiến trình HTTP đang chạy. Readiness kiểm tra thêm khả năng nối cơ sở dữ liệu.
function liveness(req, res) {
  res.json({ success: true, data: { server: 'running', database: 'not_checked', businessModulesImplemented: false } });
}
async function ready(req, res) {
  res.json({ success: true, data: await readiness(req.app.locals.probeDatabase, req.requestId) });
}
module.exports = { liveness, ready };
