const { notImplemented } = require("../../utils/app-error");
// Cường: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function readApprovedPrint(input) {
  throw notImplemented("kiểm tra đầu vào chỉ cho tải file đúng bản duyệt");
}
module.exports = { readApprovedPrint };
