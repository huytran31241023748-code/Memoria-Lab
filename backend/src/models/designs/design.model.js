const { notImplemented } = require("../../utils/app-error");
// Vanh: truy vấn tham số hóa, dùng cấu trúc SQL Yến bàn; không nhận req/res.
async function findOwnedDesign(data, transaction) {
  throw notImplemented("truy vấn designs/design");
}
async function insertDesign(data, transaction) {
  throw notImplemented("truy vấn designs/design");
}
module.exports = { findOwnedDesign, insertDesign };
