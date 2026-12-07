const { notImplemented } = require("../../utils/app-error");
// Vũ Huy: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function registerCod(input) {
  throw notImplemented(
    "kiểm tra đầu vào đăng ký COD và ghi nhận khoản thu theo quyền",
  );
}
function recordCodCollection(input) {
  throw notImplemented(
    "kiểm tra đầu vào đăng ký COD và ghi nhận khoản thu theo quyền",
  );
}
module.exports = { registerCod, recordCodCollection };
