const { notImplemented } = require("../../utils/app-error");
// Quang: truy vấn tham số hóa, dùng cấu trúc SQL Yến bàn; không nhận req/res.
async function insertResetToken(data, transaction) {
  throw notImplemented("truy vấn auth/reset-token");
}
async function consumeResetToken(data, transaction) {
  throw notImplemented("truy vấn auth/reset-token");
}
module.exports = { insertResetToken, consumeResetToken };
