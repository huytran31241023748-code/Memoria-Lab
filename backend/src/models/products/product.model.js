const { notImplemented } = require("../../utils/app-error");
// Kim Anh: truy vấn tham số hóa, dùng cấu trúc SQL Yến bàn; không nhận req/res.
async function findProducts(data, transaction) {
  throw notImplemented("truy vấn products/product");
}
async function findProductById(data, transaction) {
  throw notImplemented("truy vấn products/product");
}
module.exports = { findProducts, findProductById };
