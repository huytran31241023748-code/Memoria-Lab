const { notImplemented } = require("../../utils/app-error");
// Yến: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function receiveUpload(input) {
  throw notImplemented("kiểm tra đầu vào tiếp nhận và ghi thông tin file");
}
module.exports = { receiveUpload };
