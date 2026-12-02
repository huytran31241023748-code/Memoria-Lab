const { notImplemented } = require("../../utils/app-error");
// Cường: truy vấn tham số hóa, dùng cấu trúc SQL Yến bàn; không nhận req/res.
async function findVoucher(data, transaction) {
  throw notImplemented("truy vấn vouchers/voucher");
}
async function saveVoucher(data, transaction) {
  throw notImplemented("truy vấn vouchers/voucher");
}
module.exports = { findVoucher, saveVoucher };
