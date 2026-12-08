const { notImplemented } = require("../../utils/app-error");
// Quang: truy vấn tham số hóa, dùng cấu trúc SQL Yến bàn; không nhận req/res.
async function listOwnedAddresses(data, transaction) {
  throw notImplemented("truy vấn auth/address");
}
async function saveOwnedAddress(data, transaction) {
  throw notImplemented("truy vấn auth/address");
}
module.exports = { listOwnedAddresses, saveOwnedAddress };
