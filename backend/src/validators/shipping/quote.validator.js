const { notImplemented } = require("../../utils/app-error");
// Vũ Huy: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function quoteShipping(input) {
  throw notImplemented("kiểm tra đầu vào phí từ bảng đã được nhóm duyệt");
}
module.exports = { quoteShipping };
