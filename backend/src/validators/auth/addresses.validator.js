const { notImplemented } = require("../../utils/app-error");
// Quang: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function listAddresses(input) {
  throw notImplemented("kiểm tra đầu vào địa chỉ thuộc tài khoản hiện tại");
}
function createAddress(input) {
  throw notImplemented("kiểm tra đầu vào địa chỉ thuộc tài khoản hiện tại");
}
module.exports = { listAddresses, createAddress };
