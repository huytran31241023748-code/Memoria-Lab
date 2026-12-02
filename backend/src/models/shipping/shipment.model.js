const { notImplemented } = require("../../utils/app-error");
// Vũ Huy: truy vấn tham số hóa, dùng cấu trúc SQL Yến bàn; không nhận req/res.
async function findShipment(data, transaction) {
  throw notImplemented("truy vấn shipping/shipment");
}
async function saveShipment(data, transaction) {
  throw notImplemented("truy vấn shipping/shipment");
}
module.exports = { findShipment, saveShipment };
