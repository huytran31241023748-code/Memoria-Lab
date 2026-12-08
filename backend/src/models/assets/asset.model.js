const { notImplemented } = require("../../utils/app-error");
// Cường: truy vấn tham số hóa, dùng cấu trúc SQL Yến bàn; không nhận req/res.
async function findAssets(data, transaction) {
  throw notImplemented("truy vấn assets/asset");
}
async function saveAsset(data, transaction) {
  throw notImplemented("truy vấn assets/asset");
}
module.exports = { findAssets, saveAsset };
