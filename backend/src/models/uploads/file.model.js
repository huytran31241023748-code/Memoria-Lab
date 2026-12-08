const { notImplemented } = require("../../utils/app-error");
// Yến: truy vấn tham số hóa, dùng cấu trúc SQL Yến bàn; không nhận req/res.
async function insertFileMetadata(data, transaction) {
  throw notImplemented("truy vấn uploads/file");
}
async function findOwnedFile(data, transaction) {
  throw notImplemented("truy vấn uploads/file");
}
module.exports = { insertFileMetadata, findOwnedFile };
