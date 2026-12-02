const { notImplemented } = require("../../utils/app-error");
// Vũ Huy: truy vấn tham số hóa, dùng cấu trúc SQL Yến bàn; không nhận req/res.
async function insertPaymentAttempt(data, transaction) {
  throw notImplemented("truy vấn payments/attempt");
}
async function findPaymentAttempt(data, transaction) {
  throw notImplemented("truy vấn payments/attempt");
}
module.exports = { insertPaymentAttempt, findPaymentAttempt };
