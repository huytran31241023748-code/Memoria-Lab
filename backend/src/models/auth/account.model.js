const { notImplemented } = require("../../utils/app-error");
// Quang: truy vấn tham số hóa, dùng cấu trúc SQL Yến bàn; không nhận req/res.
async function findAccountByEmail(data, transaction) {
  throw notImplemented("truy vấn auth/account");
}
async function insertAccount(data, transaction) {
  throw notImplemented("truy vấn auth/account");
}
module.exports = { findAccountByEmail, insertAccount };
