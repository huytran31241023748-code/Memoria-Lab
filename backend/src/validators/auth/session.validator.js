const { notImplemented } = require("../../utils/app-error");
// Quang: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function login(input) {
  throw notImplemented(
    "kiểm tra đầu vào đăng nhập/đăng xuất và danh tính đã xác thực",
  );
}
function logout(input) {
  throw notImplemented(
    "kiểm tra đầu vào đăng nhập/đăng xuất và danh tính đã xác thực",
  );
}
module.exports = { login, logout };
