const { notImplemented } = require("../../utils/app-error");
// Vanh: truy vấn tham số hóa, dùng cấu trúc SQL Yến bàn; không nhận req/res.
async function findApprovedPrint(data, transaction) {
  throw notImplemented("truy vấn designs/print-file");
}
async function insertPrintFile(data, transaction) {
  throw notImplemented("truy vấn designs/print-file");
}
module.exports = { findApprovedPrint, insertPrintFile };
