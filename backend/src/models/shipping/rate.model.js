const { notImplemented } = require("../../utils/app-error");
// Vũ Huy: truy vấn tham số hóa, dùng cấu trúc SQL Yến bàn; không nhận req/res.
async function findApplicableRate(data, transaction) {
  throw notImplemented("truy vấn shipping/rate");
}
module.exports = { findApplicableRate };
