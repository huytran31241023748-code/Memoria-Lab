const { notImplemented } = require("../../utils/app-error");
// Quang: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function listManagedUsers(input) {
  throw notImplemented("kiểm tra đầu vào quản lý người dùng cho Admin");
}
function updateManagedUser(input) {
  throw notImplemented("kiểm tra đầu vào quản lý người dùng cho Admin");
}
module.exports = { listManagedUsers, updateManagedUser };
