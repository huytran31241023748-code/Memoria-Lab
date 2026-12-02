const { notImplemented } = require("../../utils/app-error");
// Cường: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function approveDesign(input) {
  throw notImplemented(
    "kiểm tra đầu vào duyệt hoặc yêu cầu sửa đúng phiên bản; phối hợp service đơn",
  );
}
function requestDesignRevision(input) {
  throw notImplemented(
    "kiểm tra đầu vào duyệt hoặc yêu cầu sửa đúng phiên bản; phối hợp service đơn",
  );
}
module.exports = { approveDesign, requestDesignRevision };
