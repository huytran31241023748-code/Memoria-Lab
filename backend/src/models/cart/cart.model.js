const { notImplemented } = require("../../utils/app-error");
// Quyên: truy vấn tham số hóa, dùng cấu trúc SQL Yến bàn; không nhận req/res.
async function findOwnedCart(data, transaction) {
  throw notImplemented("truy vấn cart/cart");
}
async function saveCart(data, transaction) {
  throw notImplemented("truy vấn cart/cart");
}
module.exports = { findOwnedCart, saveCart };
