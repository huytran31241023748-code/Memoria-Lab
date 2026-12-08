const { notImplemented } = require("../../utils/app-error");
// Vanh: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function exportDesign(input) {
  throw notImplemented("kiểm tra đầu vào xuất PNG đúng phiên bản được duyệt");
}
module.exports = { exportDesign };
