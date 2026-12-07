const { notImplemented } = require("../../utils/app-error");
// Vanh: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function createDesign(input) {
  throw notImplemented(
    "kiểm tra đầu vào lưu/mở dữ liệu chỉnh sửa và quyền sở hữu",
  );
}
function getDesign(input) {
  throw notImplemented(
    "kiểm tra đầu vào lưu/mở dữ liệu chỉnh sửa và quyền sở hữu",
  );
}
function updateDesign(input) {
  throw notImplemented(
    "kiểm tra đầu vào lưu/mở dữ liệu chỉnh sửa và quyền sở hữu",
  );
}
module.exports = { createDesign, getDesign, updateDesign };
