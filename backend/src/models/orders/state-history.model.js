const { notImplemented } = require("../../utils/app-error");
// Quyên: truy vấn tham số hóa, dùng cấu trúc SQL Yến bàn; không nhận req/res.
async function insertOrderStateEvent(data, transaction) {
  throw notImplemented("truy vấn orders/state-history");
}
module.exports = { insertOrderStateEvent };
