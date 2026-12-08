const { notImplemented } = require("../../utils/app-error");
// Huy: truy vấn tham số hóa, dùng cấu trúc SQL Yến bàn; không nhận req/res.
async function findSharedContent(data, transaction) {
  throw notImplemented("truy vấn memories/share");
}
module.exports = { findSharedContent };
