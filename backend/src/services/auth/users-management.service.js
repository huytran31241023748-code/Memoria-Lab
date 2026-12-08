const { notImplemented } = require("../../utils/app-error");
// Quang: quản lý người dùng cho Admin. Đầu vào/đầu ra theo đặc tả GĐ1; chưa thực hiện nghiệp vụ.
async function listManagedUsers(command) {
  throw notImplemented("quản lý người dùng cho Admin");
}
async function updateManagedUser(command) {
  throw notImplemented("quản lý người dùng cho Admin");
}
module.exports = { listManagedUsers, updateManagedUser };
