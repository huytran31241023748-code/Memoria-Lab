const { notImplemented } = require("../../utils/app-error");
// Huy: truy vấn tham số hóa, dùng cấu trúc SQL Yến bàn; không nhận req/res.
async function findOwnedMemory(data, transaction) {
  throw notImplemented("truy vấn memories/memory");
}
async function saveMemory(data, transaction) {
  throw notImplemented("truy vấn memories/memory");
}
module.exports = { findOwnedMemory, saveMemory };
