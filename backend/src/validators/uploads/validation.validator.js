const { notImplemented } = require("../../utils/app-error");
// Yến: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function validateFileContent(input) {
  throw notImplemented(
    "kiểm tra đầu vào kiểm tra định dạng thực và giới hạn đã chốt",
  );
}
module.exports = { validateFileContent };
