const { notImplemented } = require("../../utils/app-error");
// Quang: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function registerAccount(input) {
  throw notImplemented("kiểm tra đầu vào đăng ký và xử lý email trùng");
}
module.exports = { registerAccount };
