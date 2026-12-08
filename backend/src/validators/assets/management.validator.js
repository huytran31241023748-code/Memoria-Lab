const { notImplemented } = require("../../utils/app-error");
// Cường: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function saveAsset(input) {
  throw notImplemented(
    "kiểm tra đầu vào quản lý nguồn/manifest/tệp tài nguyên",
  );
}
module.exports = { saveAsset };
