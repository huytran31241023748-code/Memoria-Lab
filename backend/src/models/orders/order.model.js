const { notImplemented } = require("../../utils/app-error");
// Quyên: truy vấn tham số hóa, dùng cấu trúc SQL Yến bàn; không nhận req/res.
async function insertOrder(data, transaction) {
  throw notImplemented("truy vấn orders/order");
}
async function findOwnedOrders(data, transaction) {
  throw notImplemented("truy vấn orders/order");
}
async function findOrderById(data, transaction) {
  throw notImplemented("truy vấn orders/order");
}
module.exports = { insertOrder, findOwnedOrders, findOrderById };
