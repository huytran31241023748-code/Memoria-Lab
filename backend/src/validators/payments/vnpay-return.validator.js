const { notImplemented } = require("../../utils/app-error");
// Vũ Huy: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function readVnpayReturn(input) {
  throw notImplemented(
    "kiểm tra đầu vào hiển thị kết quả trở về, không tự ghi đã thu",
  );
}
module.exports = { readVnpayReturn };
