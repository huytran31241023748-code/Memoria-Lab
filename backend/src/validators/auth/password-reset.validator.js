const { notImplemented } = require("../../utils/app-error");
// Quang: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function requestPasswordReset(input) {
  throw notImplemented(
    "kiểm tra đầu vào yêu cầu/hoàn tất khôi phục bằng token",
  );
}
function completePasswordReset(input) {
  throw notImplemented(
    "kiểm tra đầu vào yêu cầu/hoàn tất khôi phục bằng token",
  );
}
module.exports = { requestPasswordReset, completePasswordReset };
