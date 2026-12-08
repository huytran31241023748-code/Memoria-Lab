const { notImplemented } = require("../../utils/app-error");
// Kim Anh: truy vấn tham số hóa, dùng cấu trúc SQL Yến bàn; không nhận req/res.
async function findProductVariants(data, transaction) {
  throw notImplemented("truy vấn products/variant");
}
async function saveProductVariant(data, transaction) {
  throw notImplemented("truy vấn products/variant");
}
module.exports = { findProductVariants, saveProductVariant };
