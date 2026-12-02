const { notImplemented } = require("../../utils/app-error");
// Quyên: truy vấn tham số hóa, dùng cấu trúc SQL Yến bàn; không nhận req/res.
async function insertCartItem(data, transaction) {
  throw notImplemented("truy vấn cart/cart-item");
}
async function updateOwnedCartItem(data, transaction) {
  throw notImplemented("truy vấn cart/cart-item");
}
async function deleteOwnedCartItem(data, transaction) {
  throw notImplemented("truy vấn cart/cart-item");
}
module.exports = { insertCartItem, updateOwnedCartItem, deleteOwnedCartItem };
