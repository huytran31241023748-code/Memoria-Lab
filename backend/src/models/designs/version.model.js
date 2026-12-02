const { notImplemented } = require("../../utils/app-error");
// Vanh: truy vấn tham số hóa, dùng cấu trúc SQL Yến bàn; không nhận req/res.
async function insertVersion(data, transaction) {
  throw notImplemented("truy vấn designs/version");
}
async function findVersion(data, transaction) {
  throw notImplemented("truy vấn designs/version");
}
module.exports = { insertVersion, findVersion };
