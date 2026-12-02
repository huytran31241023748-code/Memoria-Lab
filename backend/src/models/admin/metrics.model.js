const { notImplemented } = require("../../utils/app-error");
// Cường: truy vấn tham số hóa, dùng cấu trúc SQL Yến bàn; không nhận req/res.
async function readDashboardSourceData(data, transaction) {
  throw notImplemented("truy vấn admin/metrics");
}
module.exports = { readDashboardSourceData };
