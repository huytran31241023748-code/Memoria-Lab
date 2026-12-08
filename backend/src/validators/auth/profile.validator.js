const { notImplemented } = require("../../utils/app-error");
// Quang: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function getProfile(input) {
  throw notImplemented("kiểm tra đầu vào hồ sơ tài khoản hiện tại");
}
function updateProfile(input) {
  throw notImplemented("kiểm tra đầu vào hồ sơ tài khoản hiện tại");
}
module.exports = { getProfile, updateProfile };
