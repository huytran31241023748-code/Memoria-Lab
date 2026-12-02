const { notImplemented } = require("../../utils/app-error");
// Cường: truy vấn tham số hóa, dùng cấu trúc SQL Yến bàn; không nhận req/res.
async function reserveUsage(data, transaction) {
  throw notImplemented("truy vấn vouchers/usage");
}
async function releaseUsage(data, transaction) {
  throw notImplemented("truy vấn vouchers/usage");
}
module.exports = { reserveUsage, releaseUsage };
