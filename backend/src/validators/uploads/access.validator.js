const { notImplemented } = require("../../utils/app-error");
// Yến: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function readPrivateFile(input) {
  throw notImplemented("kiểm tra đầu vào đọc file riêng tư đúng quyền");
}
module.exports = { readPrivateFile };
